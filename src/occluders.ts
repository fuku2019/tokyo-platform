import * as T from 'three'
import { MeshBasicNodeMaterial } from 'three/webgpu'
import { midline, northEnd, southEnd } from './layout'

// Number each distinct point, so that the corners of a box are shared by its
// faces. The coordinates stay exactly those of the surfaces drawn afterwards.
function weld(points:Float32Array){
  const bits=new Uint32Array(points.buffer), count=points.length/3
  const size=2**Math.ceil(Math.log2(count*2+1)), table=new Int32Array(size).fill(-1)
  const index=new Uint32Array(count)
  let used=0
  for(let i=0;i<count;i++){
    const x=bits[i*3],y=bits[i*3+1],z=bits[i*3+2]
    let h=Math.imul(Math.imul(Math.imul(x,73856093)^y,19349663)^z,83492791)
    h=(h^h>>>15)&size-1
    for(;;h=h+1&size-1){
      const j=table[h]
      if(j<0){
        table[h]=used
        bits.copyWithin(used*3,i*3,i*3+3)
        index[i]=used++
        break
      }
      if(bits[j*3]===x&&bits[j*3+1]===y&&bits[j*3+2]===z){index[i]=j;break}
    }
  }
  return {index,points:points.slice(0,used*3)}
}

// Prime early Z in the existing scene pass with one position-only draw.
// Copy actual triangles, never boxes: gaps in the roof, rails and gates matter.
export function stationOccluders(root:T.Group,hidden:(p:ArrayLike<number>,a:number,b:number,c:number)=>boolean){
  // Rows of 4 m along the platforms, so that the visible part is one range
  const from=Math.floor(southEnd/4)-7, to=Math.ceil(northEnd/4)+7
  const rows=Array.from({length:to-from+1},():number[]=>[])
  const a=new T.Vector3(), b=new T.Vector3(), c=new T.Vector3()
  for(const mesh of root.children){
    if(!(mesh instanceof T.Mesh) || mesh instanceof T.InstancedMesh || !mesh.visible)continue
    const m=mesh.material
    if(m.side!==T.FrontSide || m.transparent || !m.depthWrite || m.alphaTest ||
       m.polygonOffset || m.positionNode || m.userData.organic)continue
    const g=mesh.geometry as T.BufferGeometry
    if(!g.index)continue
    const p=g.attributes.position.array, ix=g.index.array
    for(let i=0;i<ix.length;i+=3){
      const j=ix[i]*3, k=ix[i+1]*3, l=ix[i+2]*3
      a.fromArray(p,j)
      // Small details and distant buildings cost more to submit than they save.
      if(Math.abs(a.x-midline)>17.5 || a.z<from*4 || a.z>to*4)continue
      b.fromArray(p,k).sub(a)
      c.fromArray(p,l).sub(a)
      if(b.cross(c).lengthSq()<.01)continue // area < 0.05 m²
      if(hidden(p,j,k,l))continue
      const middle=(Math.min(p[j+2],p[k+2],p[l+2])+Math.max(p[j+2],p[k+2],p[l+2]))/2
      rows[Math.max(0,Math.min(to-from,Math.round(middle/4)-from))]
        .push(a.x,a.y,a.z,p[k],p[k+1],p[k+2],p[l],p[l+1],p[l+2])
    }
  }
  const spans:{box:T.Box3,end:number}[]=[]
  let end=0
  for(const row of rows){
    end+=row.length/3
    spans.push({box:new T.Box3().setFromArray(row),end})
  }
  const {index,points}=weld(Float32Array.from(rows.flat()))
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.BufferAttribute(points,3))
  geometry.setIndex(new T.BufferAttribute(index,1))
  const mesh=new T.Mesh(geometry,new MeshBasicNodeMaterial({fog:false,colorWrite:false}))
  mesh.renderOrder=-10
  mesh.matrixAutoUpdate=false
  mesh.visible=false
  return {
    mesh,
    select(frustum:T.Frustum){
      let first=0,last=spans.length-1
      while(first<=last&&!frustum.intersectsBox(spans[first].box))first++
      while(last>first&&!frustum.intersectsBox(spans[last].box))last--
      mesh.visible=first<=last
      if(first>last)return
      const start=first?spans[first-1].end:0
      geometry.setDrawRange(start,spans[last].end-start)
    }
  }
}
