import * as T from 'three'
import { bend, drift, islandAt, islands, knots, pull } from './layout'

type StaticMesh=T.Mesh<T.BufferGeometry,T.Material>
const box=new T.Box3()
const turn=new T.Matrix4(), shift=new T.Matrix4()

// Everything is placed along straight platforms first. Groups marked `curved`
// then follow the real outline: what stands at an edge moves with it and long
// parts are cut at the knots. Whatever is marked `rigid`, such as a sign
// or a column in the middle, moves as a whole with its origin.
export function curved(root:T.Object3D,meshes:StaticMesh[],world:T.Group){
  const moves=new Map<T.Object3D,T.Matrix4|null>()
  // How a part is carried along: by a rigid group, by its own points, or not at all
  function carrier(o:T.Object3D):T.Object3D|boolean{
    let rigid:T.Object3D|undefined
    for(let u:T.Object3D|null=o;u&&u!==root;u=u.parent){
      if(u.userData.rigid)rigid=u
      if(u.userData.curved)return rigid??true
    }
    return false
  }
  function move(o:T.Object3D){
    if(!moves.has(o)){
      const e=o.matrixWorld.elements, x=e[12], z=e[14], to=bend(x,z)
      moves.set(o,to===x?null:new T.Matrix4().makeTranslation(to,0,z)
        .multiply(turn.makeRotationY(Math.atan(drift(x,z)))).multiply(shift.makeTranslation(-x,0,-z)))
    }
    return moves.get(o)!
  }
  for(const o of world.children)if(o instanceof T.InstancedMesh && o.userData.curved)scatter(o)
  const out:StaticMesh[]=[]
  for(const mesh of meshes){
    const by=carrier(mesh)
    if(by===false){out.push(mesh);continue}
    if(by!==true){
      const m=move(by)
      out.push(m?copy(mesh,m.clone().multiply(mesh.matrixWorld)):mesh)
      continue
    }
    const {geometry:g,matrixWorld}=mesh
    if(!g.boundingBox)g.computeBoundingBox()
    const {min,max}=box.copy(g.boundingBox!).applyMatrix4(matrixWorld)
    // A portal spans both platforms.
    const near=islands.filter((_,i)=>i===islands.indexOf(islandAt(min.x))||i===islands.indexOf(islandAt(max.x)))
    const cuts=near.flatMap(i=>knots[islands.indexOf(i)]).filter(z=>z>min.z+.5&&z<max.z-.5)
    if(!cuts.length && near.every(i=>!pull(i,min.z)&&!pull(i,max.z))){out.push(mesh);continue}
    const part=copy(mesh,matrixWorld,max.z-min.z>3&&cuts.length&&!mesh.material.userData.organic?split(g,matrixWorld,cuts):g)
    part.userData.bent=true
    out.push(part)
  }
  return out
}

function copy(mesh:StaticMesh,matrix:T.Matrix4,geometry=mesh.geometry){
  const m=new T.Mesh(geometry,mesh.material)
  m.matrixAutoUpdate=false
  m.matrix.copy(matrix)
  m.matrixWorld.copy(matrix)
  return m
}

// The studs of the tactile paving are placed relative to their platform.
function scatter(o:T.InstancedMesh){
  const a=o.instanceMatrix.array, {12:x,14:z}=o.matrix.elements
  for(let i=0;i<o.count;i++)a[i*16+12]=bend(a[i*16+12]+x,a[i*16+14]+z)-x
}

// Cut every triangle at the planes z = cuts, given in the world. The pieces keep
// the attributes of the surface they come from.
function split(g:T.BufferGeometry,matrix:T.Matrix4,cuts:number[]){
  const names=Object.keys(g.attributes), sizes=names.map(n=>g.attributes[n].itemSize)
  const width=sizes.reduce((a,b)=>a+b,0)
  const e=matrix.elements
  // Each corner: its distance along the line, then all its attributes
  const corner=(i:number)=>{
    const p=g.attributes.position
    const out=[e[2]*p.getX(i)+e[6]*p.getY(i)+e[10]*p.getZ(i)+e[14]]
    names.forEach((n,k)=>{for(let c=0;c<sizes[k];c++)out.push(g.attributes[n].getComponent(i,c))})
    return out
  }
  const data:number[]=[]
  const count=g.index?.count??g.attributes.position.count
  for(let i=0;i<count;i+=3){
    let rest=[0,1,2].map(k=>corner(g.index?.getX(i+k)??i+k))
    const low=Math.min(...rest.map(c=>c[0])), high=Math.max(...rest.map(c=>c[0]))
    const pieces:number[][][]=[]
    for(const z of cuts){
      if(z<=low||z>=high)continue
      const below:number[][]=[], above:number[][]=[]
      rest.forEach((a,k)=>{
        const b=rest[(k+1)%rest.length]
        if(a[0]<=z)below.push(a)
        if(a[0]>=z)above.push(a)
        if((a[0]-z)*(b[0]-z)<0){
          const t=(z-a[0])/(b[0]-a[0]), c=a.map((v,j)=>v+(b[j]-v)*t)
          below.push(c)
          above.push(c)
        }
      })
      pieces.push(below)
      rest=above
    }
    pieces.push(rest)
    for(const p of pieces)for(let k=2;k<p.length;k++)for(const c of [p[0],p[k-1],p[k]])for(let j=1;j<=width;j++)data.push(c[j])
  }
  const out=new T.BufferGeometry()
  const vertices=data.length/width
  let from=0
  names.forEach((n,k)=>{
    const size=sizes[k], array=new Float32Array(vertices*size)
    for(let i=0;i<vertices;i++)for(let c=0;c<size;c++)array[i*size+c]=data[i*width+from+c]
    out.setAttribute(n,new T.BufferAttribute(array,size))
    from+=size
  })
  return out
}
