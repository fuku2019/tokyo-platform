import * as T from 'three'
import { smallPart } from './batch'
import { reflectionFloor, trackLevel } from './waterline'
import { yieldPage } from './startup'
import { stationOccluders } from './occluders'
import { along, arrivals, climb, deckEdge, eastEdge, islandSpan, midline, northEnd, sobu, southEnd, westEdge } from './layout'

// Diameter of a stud on the tactile paving
const studWidth=.026

// `away`: how many steps of `reach` only see the back of these faces
type Span={box:T.Box3, start:number, end:number, away:number}
// Detail is drawn up to a distance, or replaced by a coarse version beyond it.
type Stream={mesh:T.Mesh, box:T.Box3, spans:Span[], range?:'near'|'far'}
const frustum=new T.Frustum()
const clip=new T.Matrix4()
const crop=new T.Matrix4()

const zone=(x0:number,y0:number,z0:number,x1:number,y1:number,z1:number)=>
  new T.Box3(new T.Vector3(x0,y0,z0),new T.Vector3(x1,y1,z1))
// Where the eyes can be, each step including the one before: on either platform
// with head motion and both reflected eyes, in a jump, and anywhere at all. In
// 2026 that is upstairs and on the way there, in 2126 in the flooded tracks.
const platforms=(top:number)=>zone(-islandSpan-4,-3,southEnd,4,top,northEnd)
const {west,east,deck,halls,wings,z:line}=sobu
// Along the platforms: everywhere on the flights that are open
const climbs=arrivals.flatMap(({flight})=>[along(flight,climb.back),along(flight,climb.foot+.5)])
const reach=(future:boolean)=>[[platforms(2)],[platforms(3.4)],future?[zone(eastEdge,-3,southEnd,westEdge,3.4,northEnd)]:[
  platforms(3.4),
  zone(east,deck+.8,line-halls[-1].depth,west,deck+3.4,line+halls[1].depth),
  ...wings.map(({side,x,shut})=>{
    const [from,to]=[line+side*halls[side].depth,line+side*shut].sort((a,b)=>a-b)
    return zone(x[0],deck+.8,from,x[1],deck+3.4,to)
  }),
  zone(climb.arrival-islandSpan-.2,.8,Math.min(...climbs),climb.half,deck+3.4,Math.max(...climbs)),
]]
const columnEdges=[eastEdge,-islandSpan-deckEdge,-islandSpan,-islandSpan+deckEdge,midline,-deckEdge,0,deckEdge,westEdge]

// Append a simplified version of all triangles over the same vertices. Call
// this after computing normals, which should only follow the full version.
export function addCoarse(g:T.BufferGeometry,full:number[],coarse:number[]){
  g.userData.coarseFrom=full.length
  g.setIndex(full.concat(coarse))
}

// Test the corner of the eye box furthest along the triangle normal.
// A negative result means even that corner only sees the back of the face.
function facesAway(eyes:T.Box3,p:ArrayLike<number>,a:number,b:number,c:number){
  const x=p[a],y=p[a+1],z=p[a+2]
  const ux=p[b]-x,uy=p[b+1]-y,uz=p[b+2]-z
  const vx=p[c]-x,vy=p[c+1]-y,vz=p[c+2]-z
  const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx
  return nx*((nx>0?eyes.max.x:eyes.min.x)-x)
       + ny*((ny>0?eyes.max.y:eyes.min.y)-y)
       + nz*((nz>0?eyes.max.z:eyes.min.z)-z)<-1e-7
}

// Keep one shared set of vertex buffers. Sort only the indices so the part of
// a long platform visible to a camera is a contiguous range in each strip.
function strips(mesh:T.Mesh,zones:T.Box3[][]):Stream[]{
  const g=mesh.geometry, material=mesh.material as T.MeshStandardMaterial
  const ix=g.index!, p=g.attributes.position.array
  // Small parts and coarse versions repeat the same cells in their own streams.
  const n=ix.count/3, rows=141, sets=columnEdges.length+4, columns=sets*3
  const smallFrom=(g.userData.smallFrom??Infinity)/3
  const coarseFrom=(g.userData.coarseFrom??Infinity)/3
  const solid=material.side===T.FrontSide && material.userData.finish==='paint'
  const source=ix.array
  const counts=new Uint32Array(columns*rows)
  const order=new Uint16Array(n)
  for(let i=0;i<n;i++){
    const a=source[i*3]*3,b=source[i*3+1]*3,c=source[i*3+2]*3
    const x=(p[a]+p[b]+p[c])/3
    const z0=Math.min(p[a+2],p[b+2],p[c+2])
    const z1=Math.max(p[a+2],p[b+2],p[c+2])
    // The last three rows stay in the initial shadow and probe draws.
    let away=0
    while(solid && away<3 && zones[away].every(eyes=>facesAway(eyes,p,a,b,c)))away++
    const row=away?rows-4+away:Math.max(0,Math.min(rows-4,69-Math.floor((z0+z1)/8)))
    const below=Math.max(p[a+1],p[b+1],p[c+1])<trackLevel-.02
    // Separate long beams and cables so they don't enlarge a 4 m cell.
    let col=0
    if(n>=50000){
      while(col<columnEdges.length && x>=columnEdges[col])col++
      if(below && material.userData.finish==='paint')col=columnEdges.length+(x<midline?1:2)
      if(z1-z0>9)col=columnEdges.length+3
    }
    if(i>=coarseFrom)col+=2*sets
    else if(i>=smallFrom)col+=sets
    order[i]=col*rows+row
    counts[order[i]]+=3
  }
  const sorted=source instanceof Uint16Array?new Uint16Array(source.length):new Uint32Array(source.length)
  const offsets=new Uint32Array(counts.length+1)
  for(let i=0;i<counts.length;i++)offsets[i+1]=offsets[i]+counts[i]
  const cursor=offsets.slice()
  for(let i=0;i<n;i++){
    const tag=order[i], pos=cursor[tag]
    sorted[pos]=source[3*i]
    sorted[pos+1]=source[3*i+1]
    sorted[pos+2]=source[3*i+2]
    cursor[tag]+=3
  }
  const index=new T.BufferAttribute(sorted,1)
  const parts:Stream[]=[]
  const v=new T.Vector3()
  for(let column=0;column<columns;column++){
    const first=column*rows
    if(offsets[first]===offsets[first+rows])continue
    const geometry=new T.BufferGeometry()
    geometry.attributes=g.attributes
    geometry.setIndex(index)
    const spans:Span[]=[]
    const bounds=new T.Box3()
    for(let id=first;id<first+rows;id++){
      if(!counts[id])continue
      const box=new T.Box3()
      const start=offsets[id],end=offsets[id+1]
      for(let i=start;i<end;i++)box.expandByPoint(v.fromArray(p,3*sorted[i]))
      // Include maximum displacement of wind-driven leaves and pondweed.
      if(material.userData.organic)box.expandByScalar(.07)
      bounds.union(box)
      spans.push({box,start,end,away:Math.max(0,id-first-rows+4)})
    }
    geometry.boundingBox=bounds
    geometry.boundingSphere=bounds.getBoundingSphere(new T.Sphere())
    geometry.setDrawRange(offsets[first],offsets[first+rows]-offsets[first])
    const part=new T.Mesh(geometry,material)
    part.castShadow=mesh.castShadow
    part.receiveShadow=mesh.receiveShadow
    part.matrixAutoUpdate=false
    const range=column>=2*sets?'far':column>=sets || coarseFrom<Infinity?'near':undefined
    parts.push({mesh:part,box:bounds,spans,range})
  }
  return parts
}

function intersects(box:T.Box3){
  return box.max.y>=reflectionFloor.value && frustum.intersectsBox(box)
}

// Only the two fixed, world-space station models use these bounds. Moving
// trains, fish and falling leaves retain their own transforms and visibility.
export async function sectionStation(root:T.Group,future=false) {
  const zones=reach(future)
  const occluders=stationOccluders(root,(...face)=>zones[2].every(eyes=>facesAway(eyes,...face)))
  const streams:Stream[]=[]
  const paving:{mesh:T.InstancedMesh,box:T.Box3}[]=[]
  const caps=[10,6,4].map(sides=>{
    const g=new T.CylinderGeometry(.0105,.013,.0055,sides)
    // The bottom cap lies inside the tile.
    g.setDrawRange(0,g.groups[2].start)
    return g
  })
  for(const o of [...root.children]){
    if(!(o instanceof T.Mesh))continue
    if(o instanceof T.InstancedMesh){
      if(o.userData.studs){
        // The instances are placed relative to their own platform.
        o.computeBoundingBox()
        paving.push({mesh:o,box:o.boundingBox!.clone().applyMatrix4(o.matrix)})
      }
      continue
    }
    const g=o.geometry
    if(g.index && g.index.count>24000 && !o.material.transparent){
      root.remove(o)
      for(const part of strips(o,zones)){
        root.add(part.mesh)
        streams.push(part)
      }
      if(g.index.count>180000)await yieldPage()
    }else{
      g.computeBoundingBox()
      const box=g.boundingBox!.clone()
      if((o.material as T.Material).userData.organic)box.expandByScalar(.07)
      streams.push({mesh:o,box,spans:[]})
    }
  }
  root.add(occluders.mesh)
  root.updateMatrixWorld(true)
  root.matrixWorldAutoUpdate=false
  root.traverse(o=>{if(o instanceof T.Mesh)o.matrixWorldAutoUpdate=false})
  for(const {mesh,box} of streams){
    const m=mesh.material as T.MeshStandardMaterial
    mesh.frustumCulled=false
    ;(mesh as unknown as {static:boolean}).static=true
    // Put nearby occluders in the depth buffer before distant cutout trees
    // and the many layers of windows and equipment behind the platform.
    if(m.transparent)continue
    if(box.min.x>westEdge-.2 || box.max.x<eastEdge+.2)mesh.renderOrder=3
    else if(['floor','edge','hall'].includes(m.userData.finish))mesh.renderOrder=-3
    else if(m.userData.finish==='paint')mesh.renderOrder=box.max.y<-.5?1:-2
    else if(m.userData.organic)mesh.renderOrder=2
  }
  // Install *after* the static shadow map and the reflection probe have
  // been captured. Each mirror needs its own selection, including off-screen
  // surfaces that only become visible through the water.
  return (camera:T.Camera,target:T.RenderTarget|null)=>{
    clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    // Restrict only the culling frustum to the sampled part of each mirror.
    // Leave the projection, screen coordinates and LOD of reflected objects intact.
    if(target?.scissorTest){
      const {x,y,z:w,w:h}=target.scissor
      const {width,height}=target
      crop.set(width/w,0,0,(width-2*x-w)/w,
        0,height/h,0,(2*y+h-height)/h,
        0,0,1,0, 0,0,0,1)
      clip.premultiply(crop)
    }
    frustum.setFromProjectionMatrix(clip,T.WebGPUCoordinateSystem,camera.reversedDepth)
    const scale=camera.projectionMatrix.elements[5]*Math.max(1,(target?.height??1080)/1080)
    const focal=camera.projectionMatrix.elements[5]*(target?.height??1080)/2
    // The mirror cameras need their own floor clipping. Leave those draws
    // to the reflection materials and prime depth only in the main view.
    const mainView=reflectionFloor.value<-500
    if(mainView)occluders.select(frustum)
    else occluders.mesh.visible=false
    for(const {mesh:tile,box} of paving){
      const distance=box.distanceToPoint(camera.position)
      // Less than a pixel across, a stud no longer changes the tile below it.
      tile.visible=mainView && intersects(box) && distance<focal*studWidth
      if(!tile.visible)continue
      const size=scale/distance
      tile.geometry=caps[size>.23?0:size>.077?1:2]
    }
    // From anywhere else, such as from a mirror in a jump, draw every face.
    const turned=zones.findIndex(step=>step.some(eyes=>eyes.containsPoint(camera.position)))+1||4
    // Leave out the small parts once they cover less than about three pixels,
    // and sooner in the mirrors, where ripples blur them.
    const near=focal*smallPart/(mainView?3:9)
    const shown=(box:T.Box3,range?:Stream['range'])=>intersects(box) &&
      (!range || (box.distanceToPoint(camera.position)<near)===(range==='near'))
    for(const {mesh,box,spans,range} of streams){
      // The bounds of a whole strip only tell that nothing in it is near.
      mesh.visible=range==='far'?intersects(box):shown(box,range)
      if(!mesh.visible || !spans.length)continue
      let lo=0,hi=spans.length-1
      while(hi>=0&&spans[hi].away>=turned)hi--
      while(lo<=hi&&!shown(spans[lo].box,range))lo++
      if(lo>hi){mesh.visible=false;continue}
      while(hi>lo&&!shown(spans[hi].box,range))hi--
      mesh.geometry.setDrawRange(spans[lo].start,spans[hi].end-spans[lo].start)
    }
  }
}
