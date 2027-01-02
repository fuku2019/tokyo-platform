import * as T from 'three'
import { lost, roofed, roofHeight, shafts, type Island } from './layout'
import { box, paint, random, rod } from './parts'

// Lost bays of each roof: the side, and from where to where
const gaps = [
  [[1,-49,-41], [1,-36,-27], [1,-23.5,-3], [1,36,47], [1,76,86], [1,95,107], [1,118,127], [1,140,151],
    [-1,-46,-38], [-1,-31,-21], [-1,-16,-4], [-1,38,47], [-1,73,81], [-1,90,99], [-1,110,121], [-1,131,142]],
  [[1,-98,-88], [1,-80,-70], [1,-66,-57], [1,-46,-37], [1,32,41], [1,83,94], [1,99,108],
    [-1,-93,-83], [-1,-75,-64], [-1,-55,-44], [-1,37,46], [-1,78,88], [-1,95,105]],
]
export const roofGaps = ({seed}:Island) => gaps[seed?1:0]

function missing(holes:number[][],x:number,z:number) {
  return holes.some(([side,from,to])=>side*x>0 && z>from && z<to)
}

// Keep the portal frames. Sheets disappear in contiguous bays while the
// surviving edge sheets tear away in strips and the fixtures below them sag.
export function damageRoof(root:T.Group,island:Island) {
  const holes=roofGaps(island)
  const rng=random(823+island.seed)
  const iron=paint(0x594433,.81,.41)
  const cable=paint(0x272420,.82,.07)
  const rust=paint(0x914626,.8,.32)
  // Some of the cable ladders between the roofs are gone, with the lamps below them.
  const luck=random(977+island.seed), ladders=root.children.filter(o=>o.name==='ladder')
  for(const o of ladders)if(lost(island,o.position.z)||luck()<.4)o.visible=false
  const bare=(x:number,z:number)=>ladders.some(o=>!o.visible&&o.position.x*x>0&&Math.abs(o.position.z-z)<3.3)
  for(const mesh of [...root.children]){
    if(!(mesh instanceof T.Mesh))continue
    const {name}=mesh
    if(!name)continue
    const {x,y,z}=mesh.position
    const s=mesh.scale
    if(name==='sheet'){
      if(missing(holes,x,z)||rng()<.19){
        mesh.visible=false
      }else if(rng()<.31){
        mesh.rotation.x=(rng()-.5)*.36
        mesh.position.y+=.045
      }
    }
    const side=Math.sign(x)
    // The purlins survive even where the gutter tore away.
    if(name==='edge' && s.z>10){
      mesh.visible=false
      for(let k=Math.ceil(z-s.z/2)+1;k<z+s.z/2;k+=2){
        if(missing(holes,x,k))continue
        box(root,mesh.material,x,y,k,s.x,s.y,1.998)
      }
    }
    // Fixture rods, sockets and tubes are individual pieces in the source.
    if(name==='lamp'){
      const span=Math.round(z/2.5)*2.5
      if(missing(holes,x,span)||lost(island,z)||!roofed(island,z)&&bare(x,z)||Math.sin(span*19+side*63)>.35)mesh.visible=false
    }
    // Without the plates above nothing holds the caps at their ends.
    if(name==='edge' && s.z<10 && missing(holes,x,z))mesh.visible=false
  }
  for(const [side,from,to] of holes){
    const start=side*3.5
    const span=to-from
    // Nothing hangs into the wells over the stairs.
    const inner=shafts(island).some(([a,b])=>a<to&&b>from) ? 2.55 : .7
    for(let j=0;j<5;j++){
      const z=from+.15+rng()*.8
      const x=side*(inner+j*(3.58-inner)/4)
      const drop=.2+rng()*.62
      const angle=.36+rng()*.89
      const h=drop/Math.sin(angle)
      const edge=z+h*Math.cos(angle)
      const top=roofHeight(island,x,z)-.04
      box(root,j===3?rust:iron,x,top-drop/2,(z+edge)/2,.45+rng()*.23,.031,h,angle,0,side*-.153)
      for(let i=-2;i<=2;i++)
        rod(root,iron,x+i*.102,top+.02,z,x+i*.102,top+.02-drop,edge,.016,5)
    }
    // A tilted tube hangs by different lengths of conduit.
    const mid=from+span*.56
    const angle=side*(.16+rng()*.3)
    const fixture=new T.Group()
    fixture.position.set(side*3.6,2.86,mid)
    fixture.rotation.x=angle
    fixture.rotation.y=side*.22
    root.add(fixture)
    box(fixture,iron,0,0,0,.1,.07,1.24)
    rod(fixture,paint(0xaeab95,.72),0,-.05,-.59,0,-.05,.59,.02)
    for(const s of [-1,1]){
      const p=new T.Vector3(0,.025,s*.5).applyEuler(fixture.rotation).add(fixture.position)
      rod(root,cable,p.x,p.y,p.z,start,roofHeight(island,start,p.z),p.z+.18,.014)
      box(fixture,rust,0,-.03,.61*s,.105,.075,.034)
    }
    for(let k=0;k<4;k++){
      const length=1.53+rng()*(span*.63)
      const z=from+.35+rng()*(span-length-.4)
      const x=(k<2?4.078:Math.max(1.3,inner))*side
      const sag=.46+rng()*(k<2?1.7:.5)
      const points=Array.from({length:8},(_,i)=>{
        const t=i/7
        return new T.Vector3(x+.35*Math.sin(t*3.1+k)*4*t*(1-t), (k<2?3.34:3.14)-sag*t*(1-t)*4,z+length*t)
      })
      root.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),14,.009+.009*rng(),5),cable))
    }
  }
}
