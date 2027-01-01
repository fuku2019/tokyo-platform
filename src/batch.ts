import * as T from 'three'
import { yieldPage } from './startup'
import { curved } from './curve'
import { bend, drift } from './layout'

type StaticMesh=T.Mesh<T.BufferGeometry,T.Material>
type AtlasSlot={atlas:T.CanvasTexture,id:number,x:number,y:number,w:number,h:number,aw:number,ah:number}
type Batch={
  meshes: StaticMesh[]
  material:T.Material
  tint:boolean
  atlasSlots?:Map<T.CanvasTexture,AtlasSlot>
  emissiveAttr?:boolean
}

// Each mipmap halves the gap between two prints. Narrower ones let the colours
// of a neighbour show as dots along the edges of signs seen from a few metres.
const ATLAS_PAD=8
// 4160 allows two 2048px+pad (2064px) signs side-by-side on 8K-capable GPUs;
// automatically clamped to device maxTextureDimension2D (e.g. 4096 on mobile).
let atlasMax=4160
export function setMaxAtlasSize(limit:number) {
  atlasMax=Math.max(1024,Math.min(4160,limit))
}
const slotCache=new WeakMap<T.CanvasTexture,AtlasSlot>()
let nextAtlasId=1

type Rect={x:number,y:number,w:number,h:number}

function maxRectsPack(items:{tex:T.CanvasTexture,w:number,h:number}[]){
  // Best-Short-Side-Fit MaxRects across 4096x4096 pages, trimming each page
  // tightly to its used bounding box to minimize GPU texture memory.
  const sorted=[...items].sort((a,b)=>(b.w*b.h-a.w*a.h)||(Math.max(b.w,b.h)-Math.max(a.w,a.h)))
  type Placement={tex:T.CanvasTexture,x:number,y:number,w:number,h:number}
  type Page={free:Rect[],placements:Placement[],maxX:number,maxY:number}
  const pages:Page[]=[]

  const splitFree=(free:Rect[], placed:Rect)=>{
    const next:Rect[]=[]
    for(const r of free){
      if(placed.x>=r.x+r.w || placed.x+placed.w<=r.x || placed.y>=r.y+r.h || placed.y+placed.h<=r.y){
        next.push(r); continue
      }
      if(placed.x>r.x) next.push({x:r.x,y:r.y,w:placed.x-r.x,h:r.h})
      if(placed.x+placed.w<r.x+r.w) next.push({x:placed.x+placed.w,y:r.y,w:(r.x+r.w)-(placed.x+placed.w),h:r.h})
      if(placed.y>r.y) next.push({x:r.x,y:r.y,w:r.w,h:placed.y-r.y})
      if(placed.y+placed.h<r.y+r.h) next.push({x:r.x,y:placed.y+placed.h,w:r.w,h:(r.y+r.h)-(placed.y+placed.h)})
    }
    // Prune rectangles fully contained inside another free rectangle.
    const pruned:Rect[]=[]
    for(let i=0;i<next.length;i++){
      const a=next[i]
      let contained=false
      for(let j=0;j<next.length;j++){
        if(i===j)continue
        const b=next[j]
        if(a.x>=b.x && a.y>=b.y && a.x+a.w<=b.x+b.w && a.y+a.h<=b.y+b.h){
          contained=true; break
        }
      }
      if(!contained)pruned.push(a)
    }
    return pruned
  }

  for(const item of sorted){
    const pw=item.w+ATLAS_PAD*2, ph=item.h+ATLAS_PAD*2
    let bestPage:Page|null=null, bestRect:Rect|null=null
    let bestY=Infinity, bestX=Infinity
    for(const page of pages){
      for(const r of page.free){
        if(pw<=r.w && ph<=r.h){
          // Bottom-Left (lowest-Y) rule keeps each page's trimmed height minimal.
          const topY=r.y+ph
          if(topY<bestY || (topY===bestY && r.x<bestX)){
            bestY=topY; bestX=r.x; bestPage=page; bestRect=r
          }
        }
      }
    }
    if(!bestPage){
      bestPage={free:[{x:0,y:0,w:atlasMax,h:atlasMax}],placements:[],maxX:0,maxY:0}
      pages.push(bestPage)
      bestRect=bestPage.free[0]
    }
    const placed:Rect={x:bestRect!.x,y:bestRect!.y,w:pw,h:ph}
    bestPage.placements.push({tex:item.tex,x:placed.x+ATLAS_PAD,y:placed.y+ATLAS_PAD,w:item.w,h:item.h})
    if(placed.x+pw>bestPage.maxX)bestPage.maxX=placed.x+pw
    if(placed.y+ph>bestPage.maxY)bestPage.maxY=placed.y+ph
    bestPage.free=splitFree(bestPage.free,placed)
  }

  return pages.map(p=>({
    placements:p.placements,
    width:Math.min(atlasMax,Math.max(16,Math.ceil(p.maxX/16)*16)),
    height:Math.min(atlasMax,Math.max(16,Math.ceil(p.maxY/16)*16))
  }))
}

function packAtlasTextures(textures:T.CanvasTexture[]){
  const fresh=textures.filter(t=>!slotCache.has(t))
  if(!fresh.length)return
  const pages=maxRectsPack(fresh.map(tex=>{
    const img=tex.image as HTMLCanvasElement
    return {tex,w:img.width,h:img.height}
  }))
  for(const page of pages){
    const canvas=document.createElement('canvas')
    canvas.width=page.width
    canvas.height=page.height
    const ctx=canvas.getContext('2d')!
    const atlas=new T.CanvasTexture(canvas)
    atlas.colorSpace=T.SRGBColorSpace
    atlas.anisotropy=8
    const id=nextAtlasId++
    for(const {tex,x,y,w,h} of page.placements){
      const img=tex.image as HTMLCanvasElement
      const p=ATLAS_PAD
      ctx.drawImage(img,0,0,w,h,x,y,w,h)
      // Extrude border pixels into the padding to preserve ClampToEdge across mipmaps.
      ctx.drawImage(img,0,0,w,1,x,y-p,w,p)
      ctx.drawImage(img,0,h-1,w,1,x,y+h,w,p)
      ctx.drawImage(img,0,0,1,h,x-p,y,p,h)
      ctx.drawImage(img,w-1,0,1,h,x+w,y,p,h)
      ctx.drawImage(img,0,0,1,1,x-p,y-p,p,p)
      ctx.drawImage(img,w-1,0,1,1,x+w,y-p,p,p)
      ctx.drawImage(img,0,h-1,1,1,x-p,y+h,p,p)
      ctx.drawImage(img,w-1,h-1,1,1,x+w,y+h,p,p)
      slotCache.set(tex,{atlas,id,x,y,w,h,aw:page.width,ah:page.height})
    }
  }
}

function isAtlasMaterial(m:T.Material):m is T.MeshStandardMaterial{
  if(!(m instanceof T.MeshStandardMaterial))return false
  const map=m.map
  if(!(map instanceof T.CanvasTexture))return false
  if(map.colorSpace!==T.SRGBColorSpace || !map.flipY)return false
  const img=map.image as HTMLCanvasElement|undefined
  if(!img || img.width+ATLAS_PAD*2>atlasMax || img.height+ATLAS_PAD*2>atlasMax)return false
  if(m.normalMap||m.roughnessMap||m.aoMap||m.alphaMap||m.metalnessMap)return false
  if(m.transparent||m.alphaTest||m.vertexColors||m.userData.organic)return false
  if(m.emissiveMap && (m.emissiveMap!==map || m.emissive.getHex()!==0xffffff))return false
  if(!m.emissiveMap && m.emissiveIntensity>0 && m.emissive.getHex()!==0)return false
  return true
}

function hasClampedUVs(g:T.BufferGeometry){
  const uv=g.attributes.uv
  if(!uv)return false
  for(let i=0;i<uv.count;i++){
    const u=uv.getX(i), v=uv.getY(i)
    if(u<-.001||u>1.001||v<-.001||v>1.001)return false
  }
  return true
}

// Untextured paint carries its two surface parameters in the unused UV slot.
// Consolidate materials without quantizing across the original BRDF buckets.
// Bolts, clips and brackets up to this size make up a quarter of the painted
// triangles. Keep them at the end of the indices so distant ones can be skipped.
// The rivets of a whole truss come as one mesh, which says so itself.
export const smallPart=.07
const extent=new T.Box3()
function isSmall({geometry:g,matrixWorld}:StaticMesh){
  if(g.userData.small)return true
  if(!g.boundingBox)g.computeBoundingBox()
  const {min,max}=extent.copy(g.boundingBox!).applyMatrix4(matrixWorld)
  return Math.max(max.x-min.x,max.y-min.y,max.z-min.z)<smallPart
}

type Attribute=T.BufferAttribute|T.InterleavedBufferAttribute
/** An attribute as a tightly packed array, read in place whenever it is one. */
function packed(a:Attribute,size:number):ArrayLike<number>{
  if(a instanceof T.BufferAttribute && a.itemSize===size && !a.normalized)return a.array
  const out=new Float64Array(a.count*size)
  for(let i=0;i<a.count;i++)for(let k=0;k<size;k++)out[i*size+k]=a.getComponent(i,k)
  return out
}

async function combine(batch:Batch) {
  const {material,tint,atlasSlots,emissiveAttr}=batch
  const small=tint?batch.meshes.filter(isSmall):[]
  const meshes=small.length?batch.meshes.filter(o=>!isSmall(o)).concat(small):batch.meshes
  let vertices=0,indices=0
  for(const {geometry:g} of meshes){
    vertices+=g.attributes.position.count
    indices+=g.index?.count??g.attributes.position.count
  }
  const positions=new Float32Array(vertices*3)
  // WebGPU strides are multiples of four bytes: three.js would otherwise pad
  // 16-bit triples vertex by vertex during the upload.
  const normals=new Int16Array(vertices*4)
  const uv=tint?new Uint8Array(vertices*2):new Float32Array(vertices*2)
  const colors=tint?new Uint16Array(vertices*4):material.vertexColors?new Float32Array(vertices*3):null
  const emissiveGain=emissiveAttr?new Float32Array(vertices):null
  const index=vertices>65535?new Uint32Array(indices):new Uint16Array(indices)
  const nm=new T.Matrix3()
  let base=0,offset=0,nextPause=100000
  let smallFrom=Infinity
  for(const mesh of meshes){
    const {geometry:g,matrixWorld:m,material:source}=mesh
    if(mesh===small[0])smallFrom=offset
    // The painted station alone contains over a million vertices. Split
    // CPU work between source meshes, keeping the same final draw call.
    if(base>=nextPause){
      await yieldPage()
      nextPause=base+100000
    }
    if (!g.attributes.normal)g.computeVertexNormals()
    const {position:p,normal:n,uv:st,color:c}=g.attributes
    const srcMat=source as T.MeshStandardMaterial
    const {color,roughness,metalness}=srcMat
    const slot=atlasSlots?.get(srcMat.map as T.CanvasTexture)
    const r=Math.round(roughness*10), metal=Math.round(metalness*10)
    const e=m.elements, q=nm.getNormalMatrix(m).elements
    const from=packed(p,3), facing=packed(n,3)
    const surfaceU=emissiveAttr?Math.round(roughness*255):Math.round(r*25.5)
    const surfaceV=emissiveAttr?Math.round(metalness*255):Math.round(metal*25.5)
    const red=Math.round(color?.r*65535), green=Math.round(color?.g*65535), blue=Math.round(color?.b*65535)
    const shade=colors && !tint && c?packed(c,3):null
    // Floors keep their pattern in place while their outline gives way.
    const bent=!!mesh.userData.bent, tile=bent && srcMat.userData.tile
    // The same arithmetic as Vector3.applyMatrix4 and applyNormalMatrix.
    for(let j=0,i=0;j<p.count;j++,i+=3) {
      const idx=(base+j)*3, four=(base+j)*4, two=(base+j)*2
      let x=from[i], y=from[i+1], z=from[i+2]
      const w=1/(e[3]*x+e[7]*y+e[11]*z+e[15])
      positions[idx]=(e[0]*x+e[4]*y+e[8]*z+e[12])*w
      positions[idx+1]=(e[1]*x+e[5]*y+e[9]*z+e[13])*w
      positions[idx+2]=(e[2]*x+e[6]*y+e[10]*z+e[14])*w
      x=facing[i]; y=facing[i+1]; z=facing[i+2]
      const nx=q[0]*x+q[3]*y+q[6]*z, ny=q[1]*x+q[4]*y+q[7]*z
      let nz=q[2]*x+q[5]*y+q[8]*z
      const across=positions[idx], along=positions[idx+2]
      if(bent){
        nz-=nx*drift(across,along)
        positions[idx]=bend(across,along)
      }
      const unit=1/(Math.sqrt(nx*nx+ny*ny+nz*nz)||1)
      normals[four]=Math.round(nx*unit*32767)
      normals[four+1]=Math.round(ny*unit*32767)
      normals[four+2]=Math.round(nz*unit*32767)
      if(tint) {
        uv[two]=surfaceU
        uv[two+1]=surfaceV
      } else if(st && slot) {
        const u0=Math.max(0,Math.min(1,st.getX(j)))
        const v0=Math.max(0,Math.min(1,st.getY(j)))
        uv[two]=(slot.x+u0*slot.w)/slot.aw
        uv[two+1]=(slot.ah-slot.y-slot.h+v0*slot.h)/slot.ah
      } else if(st) {
        uv[two]=st.getX(j)+(tile?(positions[idx]-across)/tile:0)
        uv[two+1]=st.getY(j)
      }
      if(emissiveGain) emissiveGain[base+j]=srcMat.emissiveIntensity
      if(!colors)continue
      if(tint) {
        colors[four]=red
        colors[four+1]=green
        colors[four+2]=blue
        colors[four+3]=65535
      } else if(shade) {
        colors[idx]=shade[i]
        colors[idx+1]=shade[i+1]
        colors[idx+2]=shade[i+2]
      } else colors.fill(1,idx,idx+3)
    }
    const length=g.index?.count??p.count
    const reversed=m.determinant()<0
    const order=g.index?.array
    for(let j=0;j<length;j+=3) {
      index[offset++]=base+(order?order[j]:j)
      const b=base+(order?order[j+1]:j+1)
      const d=base+(order?order[j+2]:j+2)
      index[offset++]=reversed?d:b
      index[offset++]=reversed?b:d
    }
    base+=p.count
  }
  const geo=new T.BufferGeometry()
  geo.setIndex(new T.BufferAttribute(index,1))
  geo.userData.smallFrom=smallFrom
  geo.setAttribute('position',new T.BufferAttribute(positions,3))
  geo.setAttribute('normal',new T.BufferAttribute(normals,4,true))
  geo.setAttribute('uv',new T.BufferAttribute(uv,2,tint))
  if(colors) geo.setAttribute('color',new T.BufferAttribute(colors,tint?4:3,tint))
  if(emissiveGain) geo.setAttribute('emissiveGain',new T.BufferAttribute(emissiveGain,1))
  return new T.Mesh(geo,material)
}

export async function batchScene(root:T.Group) {
  const batches=new Map<string,Batch>()
  const world=new T.Group()
  let candidates:StaticMesh[]=[]
  const atlasCandidates=new Set<T.CanvasTexture>()
  const disqualified=new Set<T.CanvasTexture>()
  root.updateMatrixWorld(true)
  root.traverseVisible(o=>{
    if(!(o instanceof T.Mesh))return
    const m=o.material
    if(o instanceof T.InstancedMesh || Array.isArray(m)){
      const instance=o.clone(false)
      instance.matrix.copy(o.matrixWorld)
      instance.matrixAutoUpdate=false
      world.add(instance)
      return
    }
    candidates.push(o as StaticMesh)
    if(isAtlasMaterial(m)){
      const tex=m.map as T.CanvasTexture
      if(hasClampedUVs(o.geometry)) atlasCandidates.add(tex)
      else disqualified.add(tex)
    }
  })
  for(const tex of disqualified) atlasCandidates.delete(tex)
  candidates=curved(root,candidates,world)
  packAtlasTextures([...atlasCandidates])

  for(const o of candidates){
    const m=o.material
    const tint=m instanceof T.MeshStandardMaterial && !m.map && !m.emissiveIntensity &&
      !m.transparent && !m.vertexColors && !m.normalMap && !m.alphaMap && !m.userData.finish && !m.userData.organic
    const slot=isAtlasMaterial(m) && atlasCandidates.has(m.map as T.CanvasTexture)
      ? slotCache.get(m.map as T.CanvasTexture) : undefined
    if(slot){
      const sm=m as T.MeshStandardMaterial
      const hasEm=!!(sm.emissiveMap && sm.emissiveIntensity>0)
      const key=[
        'atlas',slot.id,sm.userData.finish||'',sm.side,sm.polygonOffset,sm.polygonOffsetUnits,
        sm.roughness,sm.metalness,sm.color.getHex(),hasEm?1:0
      ].join('/')
      if(!batches.has(key)){
        const material=new T.MeshStandardMaterial({
          map:slot.atlas,
          color:sm.color.clone(),
          roughness:sm.roughness,
          metalness:sm.metalness,
          side:sm.side,
          polygonOffset:sm.polygonOffset,
          polygonOffsetFactor:sm.polygonOffsetFactor,
          polygonOffsetUnits:sm.polygonOffsetUnits,
          emissiveMap:hasEm?slot.atlas:null,
          emissive:hasEm?0xffffff:0x000000,
          emissiveIntensity:hasEm?1:0
        })
        material.userData={...sm.userData,atlasEmissive:hasEm}
        batches.set(key,{meshes:[],material,tint:false,atlasSlots:new Map(),emissiveAttr:hasEm})
      }
      const b=batches.get(key)!
      b.atlasSlots!.set(sm.map as T.CanvasTexture,slot)
      b.meshes.push(o)
      continue
    }
    const paintEm=m instanceof T.MeshStandardMaterial && !m.map && m.emissiveIntensity>0 &&
      m.emissive.getHex()===m.color.getHex() && !m.emissiveMap &&
      !m.transparent && !m.vertexColors && !m.normalMap && !m.alphaMap && !m.userData.finish && !m.userData.organic
    if(paintEm){
      const key='paintEm/'+m.side
      if(!batches.has(key)){
        const material=new T.MeshStandardMaterial({side:m.side,vertexColors:true,emissive:0xffffff,emissiveIntensity:1})
        material.userData={finish:'paint',paintEmissive:true}
        batches.set(key,{meshes:[],material,tint:true,emissiveAttr:true})
      }
      batches.get(key)!.meshes.push(o)
      continue
    }
    const key=tint ? 'paint/'+m.side : m.uuid
    if(!batches.has(key)) {
      const material=tint?new T.MeshStandardMaterial({side:m.side,vertexColors:true}):m
      if(tint)material.userData.finish='paint'
      batches.set(key,{meshes:[],material,tint})
    }
    batches.get(key)!.meshes.push(o)
  }
  await yieldPage()
  let last=performance.now()
  for(const batch of batches.values()){
    world.add(await combine(batch))
    if(performance.now()-last>16){
      await yieldPage()
      last=performance.now()
    }
  }
  world.traverse(o=>{
    if (!(o instanceof T.Mesh))return
    o.castShadow=!o.material.transparent
    o.receiveShadow=true
    o.matrixAutoUpdate=false
  })
  return world
}
