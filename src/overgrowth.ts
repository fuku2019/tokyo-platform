import * as T from 'three'
import { once, random, rod } from './parts'
import { foliageMaterial } from './leafAtlas'
import { detritus } from './rubble'
import { trackLevel, waterMargin } from './waterline'
import { yieldPage } from './startup'
import { columnRows, columnX } from './canopy'
import { across, climb, roofed, sobu, stairs, start, trackX, wreckFront, type Island } from './layout'
import { cooling, hood, rise, roofline } from './carbody'
import { nameBoards } from './stationSigns'

const V=T.Vector3
// Taken up by the stairs to the line overhead.
const inside=(z:number)=>across(z)>sobu.lane-.2&&across(z)<climb.foot+.3
const tau=2*Math.PI
const {sin,cos}=Math

// One indexed mesh for curled ivy, shrubs, ferns and grasses. Use independent
// colour, rake, curvature and roll on each leaf, including the trailing tips.
function leaves(root:T.Group,rng:()=>number){
  const p:number[]=[], colours:number[]=[],uv:number[]=[],ix:number[]=[]
  const palette=[0x89ad2b,0x3b701d,0x86ae26,0xa6c639,0x548e14,0x639d2a,0x287133,0xc4c946,0x4c8f23]
    .map(c=>new T.Color(c))
  const side=new V(),dir=new V()
  const colour=new T.Color()
  function blade(at:T.Vector3,type:number,angle:number,length:number,width:number,
                 elevation:number,bend:number,tint:number,roll=0,straw=false){
    const base=p.length/3
    dir.set(cos(angle)*cos(elevation),sin(elevation),sin(angle)*cos(elevation))
    side.set(-sin(angle),0,cos(angle)).applyAxisAngle(dir,roll)
    if(straw)colour.setHex(0xe8c784)
    else colour.copy(palette[Math.floor(tint*palette.length)%palette.length])
    colour.multiplyScalar(.59+rng()*.72)
    const segments=type===3?1:2
    for(let i=0;i<=segments;i++){
      const t=i/segments
      const arc=length*bend*t*t
      for(const s of [-1,1]){
        const lateral=s*width*.5
        p.push(at.x+dir.x*length*t+side.x*lateral,at.y+dir.y*length*t+side.y*lateral-arc,
          at.z+dir.z*length*t+side.z*lateral)
        const q=.69+t*.45
        colours.push(colour.r*q,colour.g*q,colour.b*q)
        uv.push((type%2+.5+.49*s)*.5,1-(Math.floor(type/2)+.994-t*.988)*.5)
      }
      if(i){
        const a=base+(i-1)*2
        ix.push(a,a+1,a+2,a+1,a+3,a+2)
      }
    }
  }
  return {blade,finish(){
    const geometry=new T.BufferGeometry()
    geometry.setIndex(ix)
    geometry.setAttribute('position',new T.Float32BufferAttribute(p,3))
    geometry.setAttribute('color',new T.Float32BufferAttribute(colours,3))
    geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geometry.computeVertexNormals()
    root.add(new T.Mesh(geometry,foliageMaterial()))
  }}
}

export async function reclaim(root:T.Group,island:Island){
  const rng=random(832177+island.seed)
  const margin=(x:number,z:number)=>waterMargin(x+island.x,z)
  const range=(a:number,b:number)=>a+(b-a)*rng()
  const {blade,finish}=leaves(root,rng)
  const stem=once('stem',()=>{
    const m=new T.MeshStandardMaterial({color:0x494125,roughness:.95})
    m.userData.organic=true
    return m
  })
  const leaf=(at:T.Vector3,s:number,theta:number,c:number)=>{
    const h=s*range(.72,1.38)
    blade(at,0,theta,h,h*range(.79,1.04),range(-1.1,.12),.27,c,range(-.86,.86))
  }
  function strand(x:number,y:number,z:number,len:number,size=.124,spread=.07){
    const n=Math.ceil(len/.066)
    let at=new V(x,y,z)
    const phase=rng()*tau,lean=range(-.19,.19),tint=rng()
    for(let j=1;j<=n;j++){
      const t=j/n
      const next=new V(x+lean*len*t+spread*sin(t*8+phase),y-len*t,z+spread*cos(t*9+phase))
      if(j%3===0||j===n){
        rod(root,stem,at.x,at.y,at.z,next.x,next.y,next.z,.0045*(1.18-t*.81),4)
        at=next
      }
      if(rng()<.08)continue
      const a=phase+j*2.32
      const h=size*(1.25-t*.63)
      leaf(next,h,a,tint+.28*rng())
      if(rng()<.43) leaf(next,h*.86,a+2.7,tint+.33*rng())
    }
  }
  function curtain(x:number,y:number,z:number,w:number,len:number,count:number){
    for(let i=0;i<count;i++){
      strand(x+range(-.12,.12),y+range(-.04,.06),z+range(-w,w),len*range(.22,1.14),range(.088,.18))
    }
  }
  function crown(x:number,y:number,z:number,h:number,fern=false){
    const tint=rng(),n=fern?10:13
    const c=new V(x,y,z)
    for(let k=0;k<n;k++){
      const angle=k*2.399+z
      const l=h*range(.77,1.45)
      blade(c,fern?2:1,angle,l,l*(fern?.47:.34),.59+.94*k/n,range(.18,.38),tint+rng()*.19,range(-.65,.65))
    }
  }
  function spray(x:number,y:number,z:number,h:number){
    const angle=rng()*tau
    const tint=rng(),dry=rng()<.042
    for(let i=0;i<3;i++){
      const at=new V(x+range(-.06,.06),y-.034,z+range(-.06,.06))
      blade(at,3,angle+i*2.08,h*range(.7,1.31),Math.min(.56,h)*range(.74,1.24),range(.94,1.54),.02,tint+i*.04,0,dry)
    }
  }
  // Airborne roots descend through the missing skylights. Keep clear space
  // over the walking line; long curtains cling to the two edges instead.
  for(const side of [-1,1]){
    for(let j=0;j<41;j++){
      const z=range(-48,48)
      if(!roofed(z))continue
      curtain(side*range(4.045,4.1),3.95,z,.79,range(.6,2.96),Math.floor(range(3,9)))
    }
    for(let j=0;j<30;j++){
      const z=range(-48,48)
      if(across(z)>climb.shaft+1.6)curtain(side*1.15,3.35,z,.54,range(.48,1.18),4)
    }
    for(const gate of root.children.filter(g=>g instanceof T.Group&&g.position.x===3.9*side)){
      gate.traverseVisible(part=>{
        if(!(part instanceof T.Mesh)||part.position.y!==1.246||rng()<.2)return
        const p=root.worldToLocal(part.getWorldPosition(new V()))
        if(p.y<.6)return
        curtain(p.x-.09*side,p.y,p.z,.24,range(.45,1.18),5)
        for(let k=0;k<5;k++)crown(p.x,p.y-.03,p.z+range(-.22,.22),range(.12,.38))
      })
    }
    await yieldPage()
    for(let i=0;i<1620;i++){
      const z=range(-54,54),x=side*range(3.51,4.21)
      const pond=margin(x,z)
      if(pond>.23)continue
      const opening=z>start.z-12.3&&z<start.z+2.7
      const h=Math.max(.084,.3+.21*sin(z*1.37)+.17*sin(z*3.6)+.1*sin(z*5.8))*
        (opening?.39:pond>-.1?.52:.84)
      spray(x,0,z,h*range(.55,1.4))
      if(i%4===0)crown(x,0,z,h*range(.6,1.45),i%12===0)
    }
    // Tall sedges occupy the outside bank. Leave the rails visible below.
    // One belt is enough between tracks 2 and 3.
    const between=side===island.inner
    for(let i=0;i<(between&&!island.wreck?0:1300);i++){
      const z=range(-77,77),x=side*(between?range(7.5,8.24):range(7.57,8.31))
      const h=range(.13,.85)+Math.max(0,sin(z*.91))*.48
      spray(x,trackLevel-.1,z,h+.12)
      if(i%6===0)crown(x,trackLevel-.082,z,Math.min(.91,h*.94))
    }
    await yieldPage()
    for(let i=0;i<170;i++){
      const z=range(-52,52)
      const x=side*(rng()<.5?range(.22,.94):range(2.64,3.63))
      if(margin(x,z)>.06)continue
      if(Math.abs(x)<1.5&&(inside(z)||z>stairs.opening-.3&&z<stairs.top+.3))continue
      const h=range(.08,.65)
      for(let j=0;j<7;j++)spray(x+range(-.2,.2),0,z+range(-.56,.56),h*range(.31,1.13))
      if(i%2===0)crown(x,0,z,h*range(.51,1.22),i%4===0)
    }
    for(let i=0;i<66;i++){
      const x=side*range(1.01,2.8),z=range(-52.7,52.7)
      if(margin(x,z)>0)continue
      for(let k=0;k<6;k++)spray(x+.07*k,0,z+range(-.031,.031),range(.06,.21))
    }
  }
  await yieldPage()
  // On the abandoned train, plants root in the roof and on the air conditioners.
  const onRoof=(x:number,z:number,h:number,fern=false)=>{
    const along=wreckFront-9.7-z,car=Math.max(0,Math.round(along/20)),off=x+trackX
    const cooler=car<2&&Math.abs(car*20-along-cooling.u)<cooling.length/2&&Math.abs(off)<hood[0][0]
    crown(x,rise(cooler?hood:roofline,off)-.06*car-.02,z,h,fern)
  }
  if(island.wreck)for(const d of [4.7,9.7,14.7,24.7,29.7,35.4,40.4]){
    const z=wreckFront-d
    curtain(-4.48,2.2,z,1.43,2.06,16)
    for(let j=0;j<17;j++)onRoof(range(-5.9,-4.63),z+range(-1.52,1.52),range(.23,.73))
  }
  if(island.wreck)for(const x of [-4.98,-6.96]) for(let j=0;j<12;j++)strand(x+range(-.37,.37),2.33,wreckFront+.31,range(.46,2.35))
  if(island.wreck)for(let i=0;i<40;i++)onRoof(range(-7.28,-4.71),wreckFront+range(-1.11,.06),range(.23,.62),i%3===0)
  // A low, continuous fringe, with large leaf clusters in the deeper pockets.
  for(let i=0;i<5400;i++){
    const x=range(-4.2,4.2),z=range(-53.9,53.9),d=margin(x,z)
    if(d>.028||d<-.39||(Math.abs(x)<1 && z<stairs.top+.2 && z>stairs.opening)||(Math.abs(x)<1.5&&inside(z)))continue
    const h=range(.088,.226)*(.84+.33*sin(z*4.52))
    spray(x,0,z,h)
    if(i%5===0)crown(x,0,z,h*1.12,i%4===0)
  }
  // Column-climbing stems and roots erupting from the joints of the paving.
  await yieldPage()
  for(const z of columnRows)for(const s of [-1,1]){
    const cx=s*columnX
    for(let j=0;j<3;j++){
      const phase=rng()*tau
      let at=new V(cx,0,z)
      for(let k=0;k<50;k++){
        const t=k/50,theta=phase+t*5.2+.3*sin(10*t+j)
        const r=.242+.074*sin(t*17+j)**2
        const next=new V(cx+r*cos(theta),t*3.55,z+r*sin(theta))
        rod(root,stem,at.x,at.y,at.z,next.x,next.y,next.z,.012*(1.7-t),5)
        if(rng()<.87)leaf(next,range(.07,.186),theta+range(-1.25,1.25),j*.2+.35*rng())
        at=next
      }
      const theta=phase
      const len=range(.48,1.92)
      at.set(cx+.21*cos(theta),.082,z+.21*sin(theta))
      for(let k=1;k<=15;k++){
        const t=k/15,ang=theta+.12*sin(k*.85)
        const next=new V(cx+(.21+len*t)*cos(ang),.012+.06*(1-t)**4,z+(.21+len*t)*sin(ang))
        rod(root,stem,at.x,at.y,at.z,next.x,next.y,next.z,.036*(1-t)+.005,6)
        if(rng()<.58)spray(next.x,0,next.z,range(.12,.32))
        at=next
      }
      crown(cx+range(-.36,.36),0,z+range(-.52,.52),range(.32,.91),j%2===0)
    }
  }
  // Vending machines and the sagging name board.
  if(island.wreck){
    curtain(.48,1.86,10.33,1.44,1.86,12)
    curtain(-.49,1.85,-28.45,.69,1.7,8)
    curtain(.05,3.09,nameBoards[2]+.83,.26,1.1,6)
  }else{
    curtain(-.48,1.86,17.33,1.44,1.86,12)
    curtain(.49,1.85,-36.45,.69,1.7,8)
    curtain(.05,3.09,nameBoards[1]+.83,.26,1.1,6)
  }
  for(const z of [stairs.opening-.08,stairs.head-.18,stairs.head+.04]){
    for(let j=0;j<19;j++)strand(range(-1.05,1.05),1.06,z,range(.9,2.64))
  }
  for(let i=0;i<70;i++)spray(range(-.9,.9),trackLevel-.08,range(stairs.opening+.32,stairs.head-1),range(.21,.77))
  await yieldPage()
  finish()
  await yieldPage()
  detritus(root,island.seed)
}
