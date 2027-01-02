import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { block, box, label, once, paint, rod, slab, strut } from './parts'
import { concrete } from './surface'
import { arch, climb, columnX, eaves, inValley, overhead, passesUnder, pitch, pull, roofed, roofHeight, shafts, slim, squeeze, type Island } from './layout'

const cream=paint(0xcbc8bc,.58,.16)
const shade=paint(0xaaa598,.68,.18)
const umber=paint(0x554c42,.78,.2)
const underside=paint(0x989286,.72,.12)
const galvanized=paint(0x8c9190,.37,.69)
const tin=paint(0x8b8e8b,.5,.3)
const mesh=paint(0xa39d8a,.8,.2)
const cabinet=paint(0xa8a294,.55,.15)
const footings=paint(0x8c8a82,.93,.03)
const foot=paint(0x6f6e69,.8,.05)
const rubber=paint(0x282727,.66,.09)
const milk=paint(0xe0e3dd,.53,.02)
const light=paint(0xe6fcff,.29,.07,6.7)
// The roofs are blue-green in the north and nearly white in the south.
const rims={north:paint(0x6da39a,.5,.08),south:paint(0xd2d8d6,.5,.08)}
const lampX=3.66

export const sidesOf=(island:Island,z:number)=>slim(island,z)?[0]:[-1,1]

// The arch would cut through the headroom over whatever rises through the roof.
const overStairs=(island:Island,z:number)=>shafts(island).some(([from,to])=>z>from-.9&&z<to+.9)

// Everything that repeats is put together once from simple parts. All trusses then
// share the same few meshes.
type Stencil=[T.Material,T.BufferGeometry][]
function stencil(key:string,draw:(g:T.Group,rivet:(x:number,y:number,z?:number)=>void)=>void):Stencil {
  return once('stencil/'+key,()=>{
    const g=new T.Group(), studs=new T.Group()
    draw(g,(x,y,z=0)=>{
      for(const s of [-1,1]) {
        const m=new T.Mesh(stud(),cream)
        m.position.set(x,y,z+s*.011)
        m.rotation.y=s<0?Math.PI:0
        studs.add(m)
      }
    })
    const out:Stencil=[]
    for(const part of [g,studs]) {
      part.updateMatrixWorld(true)
      const by=new Map<T.Material,T.BufferGeometry[]>()
      part.traverse(o=>{
        if(!(o instanceof T.Mesh))return
        const piece=o.geometry.clone().applyMatrix4(o.matrixWorld)
        if(!piece.index)piece.setIndex([...Array(piece.attributes.position.count).keys()])
        by.set(o.material,[...by.get(o.material)??[],piece])
      })
      for(const [material,pieces] of by) {
        const geometry=mergeGeometries(pieces)
        if(part===studs)geometry.userData.small=true
        out.push([material,geometry])
      }
    }
    return out
  })
}
function stamp(root:T.Group,parts:Stencil,x:number,z:number,length=1,side=1) {
  for(const [material,geometry] of parts) {
    const m=new T.Mesh(geometry,material)
    m.position.set(x,0,z)
    m.scale.set(side,1,length)
    root.add(m)
  }
}
// Head of a rivet, facing +z
export const stud=()=>once('stud',()=>{
  const n=6, points=Array.from({length:n},(_,i)=>{
    const a=i/n*2*Math.PI
    return [.021*Math.cos(a),.021*Math.sin(a),0]
  }), index=Array.from({length:n},(_,i)=>[i,(i+1)%n,n]).flat()
  points.push([0,0,.014])
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3))
  g.setAttribute('normal',new T.Float32BufferAttribute(points.flatMap(([x,y,z])=>new T.Vector3(x,y,z?.02:.006).normalize().toArray()),3))
  g.setAttribute('uv',new T.Float32BufferAttribute(points.flatMap(()=>[0,0]),2))
  g.setIndex(index)
  return g
})
// A flat plate across the platform with straight edges
function plate(g:T.Group,mat:T.Material,outline:number[][]) {
  const shape=new T.Shape(outline.map(([x,y])=>new T.Vector2(x,y)))
  const m=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:.014,bevelEnabled:false}),mat)
  m.position.z=-.007
  g.add(m)
}

// Two angles back to back: the upright leg, and the flat one below or above it
function bar(g:T.Group,x1:number,y1:number,x2:number,y2:number,high:number,wide:number,flat:-1|1) {
  strut(g,shade,x1,y1,x2,y2,0,high,.022)
  const a=Math.atan2(y2-y1,x2-x1), d=flat*(high/2+.006)
  strut(g,cream,x1-Math.sin(a)*d,y1+Math.cos(a)*d,x2-Math.sin(a)*d,y2+Math.cos(a)*d,0,.014,wide)
}

// Heights of the chords below the roof plates and the purlins
const chord=.19
const ridged=(x:number)=>(x<columnX?3.74-pitch*x:3.318+.08*(x-columnX))-chord
const reach=3.95, girder={low:2.42,high:3.06}
// Underside of the arch between the columns, and of the brackets that run out from
// them or from the girders in between to the eaves
const arched=(x:number,half:number,low:number)=>low+(arch.crown-low)*Math.sqrt(Math.max(0,1-(x/half)**2))
const braced=(x:number,low:number,from:number)=>{
  const t=Math.max(0,Math.min(1,(x-from)/(reach-from)))
  return low+(ridged(reach)-.06-low)*(1-(1-t)**1.5)
}
const outerOf=(single:boolean)=>single?.14:columnX+.14
// Height of the curved brackets that reach from the columns to the eaves
export const bracket=(x:number,single=false)=>braced(x,arch.foot,outerOf(single))

// Where the roof goes on beside the walls of whatever rises through it
const aside=climb.half+.16

// One half of a riveted truss: an arch and a bracket below the chords that carry
// the roof, tied together by a zigzag of angles.
function half(atColumn:boolean,open:boolean) {
  return stencil(['truss',atColumn,open].join('/'),(g,rivet)=>{
    const low=atColumn?arch.foot:girder.low, inner=columnX-(atColumn?.14:.07), outer=columnX+(atColumn?.14:.07)
    const under=(x:number)=>x<columnX?arched(x,inner,low):braced(x,low,outer)
    const tie=(a:number,b:number)=>{
      // From the arch at a to the chord at b
      const y1=under(a)+.06,y2=ridged(b)
      strut(g,cream,a,y1,b,y2,.016,.07,.012)
      const l=Math.hypot(b-a,y2-y1),ux=(b-a)/l,uy=(y2-y1)/l
      for(const d of [.05,.12]) {
        rivet(a+ux*d,y1+uy*d,.012)
        rivet(b-ux*d,y2-uy*d,.012)
      }
    }
    // Plates where the angles meet
    const lower=(x:number)=>{
      const y=under(x)+.03,slope=(under(x+.05)-under(x-.05))/.1,d=.2
      plate(g,shade,[[x-d,y-slope*d],[x+d,y+slope*d],[x+.08,y+.15],[x-.08,y+.15]])
      for(const t of [-.13,0,.13])rivet(x+t,y+.025+slope*t)
    }
    const upper=(x:number)=>{
      const y=ridged(x),slope=x<columnX?-pitch:.08,d=.19
      plate(g,shade,[[x+d,y+slope*d],[x-d,y-slope*d],[x-.07,y-.15],[x+.07,y-.15]])
      for(const t of [-.11,0,.11])rivet(x+t,y+slope*t)
    }
    // Beside a flight or a corridor only the part outside its walls is left.
    const from=open?aside:columnX
    if(!open)bar(g,0,ridged(0),columnX,ridged(columnX),.09,.13,1)
    bar(g,from,ridged(from),reach,ridged(reach),.09,.13,1)
    if(!open) {
      const n=9,at=(i:number)=>inner*Math.sin(i/n*Math.PI/2)
      for(let i=0;i<n;i++)bar(g,at(i),under(at(i))+.052,at(i+1),under(at(i+1))+.052,.08,.145,-1)
      for(const [a,b] of [[.45,.03],[.45,1.02],[1.43,1.08],[1.43,1.86]])tie(a,b)
      for(const x of [.45,1.43])lower(x)
      for(const x of [0,1.05])upper(x)
    }
    const n=6,start=Math.max(outer,open?aside:0),at=(i:number)=>start+(reach-start)*(i/n)**1.3
    for(let i=0;i<n;i++)bar(g,at(i),under(at(i))+.05,at(i+1),under(at(i+1))+.05,.075,.13,-1)
    for(const [a,b] of [[2.79,2.6],[2.79,3],[3.36,3.12],[3.36,3.52]])tie(a,b)
    for(const x of [2.79,3.36])lower(x)
    for(const x of [3.06,3.52])upper(x)
    if(open)return
    // The gusset where all of them come together above the columns
    const top=ridged(columnX)+.02
    plate(g,shade,[[columnX-.3,top+.04],[columnX-.24,top-.2],[columnX-.12,top-.32],[columnX-.1,low+.5],[columnX-.16,low+.24],
      [columnX-.36,under(columnX-.36)+.05],[columnX-.07,low+.02],[columnX+.07,low+.02],[columnX+.36,under(columnX+.36)+.05],
      [columnX+.16,low+.24],[columnX+.1,low+.5],[columnX+.12,top-.32],[columnX+.24,top-.2],[columnX+.3,top]])
    for(const s of [-1,1]) {
      box(g,cream,columnX+s*.045,(low+top)/2,.018,.05,top-low,.024)
      for(const d of [.06,.15,.24])rivet(columnX+s*.14,top-d,.004)
      for(let y=low+.08;y<top;y+=.13)rivet(columnX+s*.045,y,.02)
      for(const d of [.1,.17])rivet(columnX+s*(.07+d),low+d*.9+.03,.004)
    }
  })
}

// A lattice girder along the platform. It is stretched to the distance of the trusses.
const bay=3.9
const lattice=()=>stencil('girder',g=>{
  const {low,high}=girder
  for(const y of [low+.06,high-.05])box(g,shade,0,y,0,.034,.1,bay)
  box(g,cream,0,low+.006,0,.17,.014,bay)
  box(g,cream,0,high+.006,0,.15,.014,bay)
  const n=4
  for(let i=0;i<n;i++) {
    const a=(i/n-.5)*bay,b=((i+1)/n-.5)*bay,down=i%2===0
    const y1=down?high-.06:low+.06,y2=down?low+.06:high-.06
    box(g,down?cream:umber,down?.026:-.026,(y1+y2)/2,(a+b)/2,.014,.09,Math.hypot(b-a,y2-y1),-Math.atan2(y2-y1,b-a))
  }
  for(const [z,y] of [[-.25*bay,low+.09],[.25*bay,low+.09],[0,high-.08]]) {
    box(g,shade,0,y+(y<2.7?.06:-.06),z,.022,.17,.36)
    for(const d of [-.12,0,.12])rod(g,cream,-.037,y,z+d,.037,y,z+d,.02,6)
  }
})

// The flange of the girder bends down into the column.
const knee=()=>stencil('knee',g=>{
  for(const d of [-1,1]) {
    const point=(t:number)=>[d*(.15+.42*(1-Math.cos(t*Math.PI/2))),2+(girder.low-2)*Math.sin(t*Math.PI/2)]
    for(let i=0;i<4;i++) {
      const [z1,y1]=point(i/4),[z2,y2]=point((i+1)/4)
      box(g,cream,0,(y1+y2)/2,(z1+z2)/2,.17,.016,Math.hypot(z2-z1,y2-y1)+.01,-Math.atan2(y2-y1,z2-z1))
    }
    for(const [z,y,w,h] of [[.2,2.28,.1,.3],[.32,2.37,.16,.12]])box(g,shade,0,y,d*z,.02,h,w)
  }
})

// A rolled beam across the platform, lowest in the middle
const dip=(x:number)=>3.16+.1*Math.max(.3,x)
const rolled=()=>stencil('beam',g=>{
  const deep=.27
  for(const s of [-1,1])for(const [a,b] of [[0,.3],[.3,2.2],[2.2,reach]]) {
    const end=b===reach?.08:0
    strut(g,shade,s*a,dip(a)-deep/2,s*b,dip(b)-deep/2+end,0,deep-.02-end,.016)
    strut(g,cream,s*a,dip(a)-deep,s*b,dip(b)-deep+2*end,0,.016,.13)
    strut(g,cream,s*a,dip(a)-.008,s*b,dip(b)-.008,0,.014,.13)
  }
  box(g,tin,.04,dip(0)-deep-.02,0,.16,.03,.2)
})
// Two heavy beams carry these. They lead from the last pair of columns to the first
// single one and meet there. Further on they run along both edges, on the arms of
// the single columns.
const rail={low:2.62,high:3.08}, edgeRail={x:3.1,low:2.9,high:3.2}
function beam(root:T.Group,[x1,z1]:number[],[x2,z2]:number[],low:number,high:number,wide:number) {
  const x=(x1+x2)/2,z=(z1+z2)/2,long=Math.hypot(x2-x1,z2-z1),turn=Math.atan2(x2-x1,z2-z1)
  box(root,shade,x,(low+high)/2,z,.018,high-low-.03,long,0,turn)
  for(const y of [low,high])box(root,cream,x,y+(y===low?.009:-.009),z,wide,.018,long,0,turn)
}
// Where one of them lies in the straight layout, a part t of the way
function meeting(island:Island,from:number,to:number,t:number) {
  const z=from+(to-from)*t, apart=(columnX-pull(island,from)/2)*(1-t)
  return [Math.min(apart/squeeze(island,z),apart+pull(island,z)/2),z]
}
const arms=()=>stencil('arms',(g,rivet)=>{
  const n=7,from=.14,to=edgeRail.x+.1
  const x=(t:number)=>from+(to-from)*t,y=(t:number)=>arch.foot+(edgeRail.low-.1-arch.foot)*(1-(1-t)**1.9)
  for(const s of [-1,1]) {
    for(let i=0;i<n;i++)bar(g,s*x(i/n),y(i/n)+.04,s*x((i+1)/n),y((i+1)/n)+.04,.075,.13,-1)
    for(let i=1;i<n;i++)rivet(s*x(i/n),y(i/n)+.06)
    for(const [t,up] of [[.34,.5],[.62,.5],[.62,.78]])strut(g,cream,s*x(t),y(t)+.06,s*x(up),dip(x(up))-.27,.016,.07,.012)
  }
})

const warned=()=>once('post/base',()=>label(256,64,c=>{
  c.fillStyle='#2b2a26'
  c.fillRect(0,0,256,64)
  c.fillStyle='#e39a1c'
  c.transform(1,0,-.7,1,0,0)
  for(let x=-20;x<320;x+=74)c.fillRect(x,0,38,64)
}))

function post(platform:T.Group,island:Island,side:number,z:number,index:number) {
  const root=new T.Group(), first=!side&&island.rows.some(at=>at!==z&&Math.abs(at-z)<12&&!slim(island,at))
  const top=side?girder.low:first?rail.low:dip(0)-.27
  root.name='post'
  root.position.set(side*columnX,0,z)
  root.userData.rigid=true
  platform.add(root)
  block(side*columnX,z,.5,.5)
  slab(root,footings,0,.085,0,.5,.19,.5,.025)
  // One base is painted in stripes.
  if(island.seed && side>0 && z===95.6)box(root,warned(),0,.09,0,.512,.16,.512)
  stamp(root,stencil('post/'+top,(g,rivet)=>{
    // Two channels back to back behind riveted plates. The foot is painted darker.
    for(const [mat,a,b] of [[foot,.17,.44],[cream,.44,top]] as [T.Material,number,number][]) {
      box(g,mat,0,(a+b)/2,0,.2,b-a,.22)
      for(const s of [-1,1]) {
        box(g,mat,s*.132,(a+b)/2,0,.016,b-a,.27)
        box(g,mat,s*.078,(a+b)/2,0,.092,b-a,.25)
      }
    }
    for(const s of [-1,1])for(let y=.24;y<top-.05;y+=.1)for(const t of [-1,1])rivet(s*.08,y,t*.125)
  }),0,0)
  // Above the emergency buttons and below the girders
  box(root,hazardBand(),0,2.31,0,.292,.19,.292)
  // Switches and junction boxes here and there, and a drain from the gutter
  if(side>0 && index%2===1) {
    slab(root,cabinet,0,1.49,-.18,.21,.37,.11,.02)
    box(root,rubber,0,1.17,-.142,.19,.27,.02)
    rod(root,rubber,.05,1.67,-.16,.05,2.06,-.16,.012,6)
  }
  if(side && index%3===0) {
    const x=side*.2
    rod(root,milk,x,.02,.06,x,girder.low+.3,.06,.045,10)
    for(const y of [.5,1.7])box(root,galvanized,x-side*.02,y,.06,.1,.03,.1)
  }
}

function lighting(root:T.Group,island:Island,x:number,z:number,dim:boolean) {
  const first=root.children.length, y=2.94
  // Between the roofs the tubes are fixed to the cable ladder.
  const top=(at:number)=>roofed(island,at)?overhead(island,x,at)-.1:ladder.y
  for(const s of [-1,1]) {
    rod(root,umber,x,y+.03,z+s*.46,x,top(z+s*.46),z+s*.46,.01,5)
    if(!roofed(island,z+s*.46))box(root,galvanized,x-Math.sign(x)*.14,ladder.y-.02,z+s*.46,.34,.025,.04)
  }
  box(root,milk,x,y,z,.1,.07,1.24)
  box(root,dim?milk:light,x,y-.045,z,.055,.026,1.2)
  for(const s of [-1,1])box(root,milk,x,y-.03,z+s*.612,.105,.075,.03)
  for(const part of root.children.slice(first))part.name='lamp'
}

// What is left of a stretch between the gaps in it
function free(from:number,to:number,cuts:number[][]) {
  const left:[number,number][]=[]
  let at=from
  for(const [a,b] of [...cuts].sort((p,q)=>p[0]-q[0])) {
    if(b<=at||a>=to)continue
    if(a>at+.05)left.push([at,a])
    at=b
  }
  if(at<to-.05)left.push([at,to])
  return left
}

// Where the trusses stand: at every column and in even steps between them and
// out to the ends of the roof
export type Truss={z:number,column:boolean}
export function trusses(island:Island):Truss[] {
  return island.canopies.flatMap(([from,to])=>{
    const rows=island.rows.filter(z=>z>from&&z<to)
    const out:Truss[]=rows.map(z=>({z,column:true}))
    rows.forEach((a,i)=>{
      const b=rows[i+1]
      if(b===undefined)return
      const n=Math.round((b-a)/(inValley(island,(a+b)/2)?2.9:3.8))
      for(let k=1;k<n;k++)out.push({z:a+(b-a)*k/n,column:false})
    })
    for(const [end,row,d] of [[from,rows[0],-1],[to,rows[rows.length-1],1]]) {
      const step=inValley(island,row+d)?2.925:3.85
      for(let z=row+d*step;(end-z)*d>.5;z+=d*step)out.push({z,column:false})
      if(Math.abs(end-row)>1.2)out.push({z:end-d*.12,column:false})
    }
    return out.sort((a,b)=>a.z-b.z)
  })
}

// Cable trays and pipes beside the girders, and one dark duct along the ridge
function services(root:T.Group,island:Island,from:number,to:number) {
  const wells=shafts(island).map(([a,b])=>[a-.3,b+.3]), mid=(from+to)/2, length=to-from
  const top=(x:number,z:number)=>roofHeight(island,x,z)-.1, low=inValley(island,mid)
  // Above platform 4 a thick drain and the tray run inside the girder in the north.
  const inside=island.seed&&mid>0?-island.inner:0
  for(const s of [-1,1]) {
    const x=s===inside?s*1.72:s*2.62,y=s===inside?2.97:2.95
    box(root,mesh,x,y-.02,mid,.27,.006,length)
    for(const t of [-1,1])box(root,galvanized,x+t*.145,y+.01,mid,.02,.08,length)
    for(let z=from+.2;z<to;z+=.42)box(root,galvanized,x,y-.036,z,.27,.022,.03)
    for(let z=from+.9;z<to;z+=1.95) {
      box(root,galvanized,x,y-.066,z,.42,.036,.04)
      for(const t of [-.18,.18])rod(root,umber,x+t,y-.07,z,x+t,top(x+t,z),z,.008,5)
    }
    rod(root,rubber,s*3.3,3.14,from,s*3.3,3.14,to,.013,6)
  }
  if(low)return
  if(inside) {
    const x=inside*1.98
    rod(root,milk,x,2.72,from,x,2.72,to,.085,12)
    for(let z=from+2.4;z<to;z+=5.2)rod(root,galvanized,x,2.72,z-.05,x,2.72,z+.05,.1,12)
  }
  for(const [a,b] of free(from,to,wells)) {
    if(b-a<2.5)continue
    const c=(a+b)/2,l=b-a
    box(root,rubber,0,3.33,c,.1,.12,l)
    for(let z=a+1;z<b;z+=3.9)rod(root,umber,0,3.38,z,0,top(0,z)+.06,z,.01,5)
    for(const x of [1.2,1.26])rod(root,milk,x,top(x,c)-.03,a,x,top(x,c)-.03,b,.014,6)
    if(inside) {
      const x=inside*1.18
      rod(root,milk,x,3.2,a,x,3.2,b,.05,10)
      for(let z=a+1;z<b;z+=3.9)rod(root,umber,x,3.24,z,x,top(x,z),z,.008,5)
    }else {
      // Rungs on two rails, laid flat under the ridge
      for(const x of [-.5,-.22])box(root,shade,x,3.42,c,.03,.07,l)
      for(let z=a+.2;z<b;z+=.34)box(root,shade,-.36,3.41,z,.28,.03,.04)
      for(let z=a+1.2;z<b;z+=3.9)for(const x of [-.5,-.22])rod(root,umber,x,3.45,z,x,top(x,z)+.05,z,.008,5)
    }
  }
}

// Two cabinets with their cables hang below the ridge, one bay from the last arch.
const hubs=[{z:108.3,x:-.19},{z:100.9,x:-.55}]
function hub(root:T.Group,island:Island,{x,z}:{x:number,z:number}) {
  const g=new T.Group()
  g.userData.rigid=true
  g.position.set(0,0,z)
  root.add(g)
  const high=(at:number)=>roofHeight(island,at,z)-.1
  for(const [at,w,h,y] of [[x,.5,.6,2.84],[x+.68,.36,.5,2.88]]) {
    for(const s of [-1,1]) {
      box(g,galvanized,at+s*(w/2+.02),(y-h/2-.04+high(at+s*w/2))/2,-.02,.035,high(at+s*w/2)-y+h/2+.04,.04)
    }
  }
  slab(g,cabinet,x,2.84,0,.5,.6,.22,.012)
  box(g,rubber,x+.005,2.84,.112,.005,.56,.004)
  box(g,rubber,x+.035,2.85,.116,.022,.1,.012)
  slab(g,cabinet,x+.68,2.88,0,.36,.5,.16,.01)
  for(let i=0;i<13;i++)box(g,cabinet,x+.53+i*.025,2.88,.095,.008,.46,.03)
  slab(g,rubber,x+.37,3.07,.1,.34,.24,.16,.02)
  const loop=(mat:T.Material,r:number,points:number[][])=>{
    g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(([a,b,c])=>new T.Vector3(a,b,c))),14,r,6),mat))
  }
  for(let i=0;i<3;i++) {
    const a=x-.16+i*.07
    loop(milk,.014,[[a,2.56,0],[a+.02,2.46-.02*i,.02],[x+.12+i*.02,2.44-.01*i,.02],[x+.3,2.64,0],[x+.31,high(x+.31),-.02]])
    const b=x+.58+i*.08
    loop(rubber,.011,[[b,2.65,0],[b,2.52-.02*i,.03],[b+.16,2.5,.02],[x+.98,2.76+i*.05,0],[x+1.02+i*.03,high(x+1.02),0]])
  }
}

// Cameras and loudspeakers along the outer edges
function fittings(root:T.Group,island:Island,z:number,index:number) {
  const s=index%2?1:-1
  const g=new T.Group()
  g.userData.rigid=true
  g.position.set(s*3.3,0,z)
  root.add(g)
  const top=roofHeight(island,3.3,z)-.1
  if(index%3===0) {
    rod(g,galvanized,0,2.93,0,0,top,0,.02,8)
    rod(g,milk,0,2.84,0,0,2.97,0,.08,14)
    const dome=new T.Mesh(once('dome',()=>new T.SphereGeometry(.07,12,6,0,2*Math.PI,Math.PI/2,Math.PI/2)),rubber)
    dome.position.y=2.84
    g.add(dome)
  }else {
    rod(g,galvanized,0,2.9,0,0,top,0,.014,8)
    slab(g,cabinet,0,2.82,0,.17,.19,.28,.03,.12*s)
    box(g,rubber,0,2.81,.143,.13,.14,.006)
  }
}

export const hazardBand=()=>once('post/band',()=>label(512,256,c=>{
  c.fillStyle='#e6e8e2'
  c.fillRect(0,0,512,256)
  c.fillStyle='#c02f26'
  c.transform(1,0,-.84,1,0,0)
  for(let x=0;x<740;x+=155)c.fillRect(x,0,73,256)
}))

export const roofing=()=>once('roofing',()=>{
  const m=concrete('corrugated_iron',0x929589,1,.72)
  m.metalness=.24
  return m
})

// Folded plates span across the platform. One piece has four folds and is 1 m wide
// before it is stretched.
const folds=4, pieceLength=1.84, depth=.12
const profile=()=>Array.from({length:folds},(_,i)=>[[.04,0],[.2,0],[.27,depth],[.43,depth]].map(([t,y])=>[(i-folds/2)*.46+t,y])).flat()
const folded=()=>once('folded',()=>{
  const line=[[-pieceLength/2,depth*.43],...profile(),[pieceLength/2,depth*.43]]
  const position:number[]=[],normal:number[]=[]
  for(let i=1;i<line.length;i++) {
    const [z1,y1]=line[i-1],[z2,y2]=line[i],l=Math.hypot(z2-z1,y2-y1)
    for(const face of [-1,1]) {
      const n=[0,face*(z2-z1)/l,-face*(y2-y1)/l],up=face>0?.012:0
      const a=[-.5,y1+up,z1],b=[.5,y1+up,z1],c=[.5,y2+up,z2],d=[-.5,y2+up,z2]
      for(const p of face<0?[a,b,c,a,c,d]:[a,c,b,a,d,c]) {
        position.push(...p)
        normal.push(...n)
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(position,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(position.flatMap((_,i)=>i%3?[]:[0,0]),2))
  return g
})
// Painted caps close their ends above the eaves and look like the teeth of a saw.
const teeth=()=>once('teeth',()=>{
  const points:number[]=[], index:number[]=[]
  // Seen from both sides
  for(const side of [1,-1])for(let i=0;i<folds;i++) {
    const z=(folds/2-i)*.46, n=points.length/3
    for(const [at,y] of [[0,-.02],[.04,0],[.23,.2],[.42,0],[.46,-.02]])points.push(side*.01,y,z-at)
    for(const [a,b,c] of [[0,1,4],[1,3,4],[1,2,3]])index.push(n+a,...side>0?[n+c,n+b]:[n+b,n+c])
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(points.map((_,i)=>i%3?0:Math.sign(points[i])),3))
  g.setAttribute('uv',new T.Float32BufferAttribute(points.flatMap((_,i)=>i%3?[]:[0,0]),2))
  g.setIndex(index)
  return g
})

function plates(root:T.Group,island:Island,from:number,to:number,wells:number[][]) {
  const marks=[from,to,...island.valley,...wells.flat()].filter(z=>z>=from&&z<=to).sort((a,b)=>a-b)
  for(let m=1;m<marks.length;m++) {
    const a=marks[m-1],b=marks[m],mid=(a+b)/2
    if(b-a<.05)continue
    const well=wells.some(([p,q])=>mid>p&&mid<q)
    const count=Math.max(1,Math.round((b-a)/pieceLength)),width=(b-a)/count
    for(let i=0;i<count;i++)for(const s of [-1,1]) {
      const z=a+(i+.5)*width
      // Over a well only the outer part remains.
      for(const [x1,x2] of well?[[aside-.02,eaves]]:[[0,columnX],[columnX,eaves]]) {
        const y1=roofHeight(island,x1,mid),y2=roofHeight(island,x2-.001,mid),pitch=Math.atan2(y2-y1,x2-x1)
        const sheet=new T.Mesh(folded(),underside)
        sheet.position.set(s*(x1+x2)/2,(y1+y2)/2,z)
        sheet.scale.set(Math.hypot(x2-x1,y2-y1),1,width/pieceLength)
        sheet.rotation.z=pitch*s
        sheet.name='sheet'
        root.add(sheet)
      }
      const tooth=new T.Mesh(teeth(),mid>0?rims.north:rims.south)
      tooth.position.set(s*(eaves+.015)-.01,roofHeight(island,eaves,mid)+.005,z)
      tooth.scale.z=width/pieceLength
      tooth.name='edge'
      root.add(tooth)
    }
  }
}

// Where there are buildings overhead instead of a roof, a ladder with cables runs along
// both edges. It is held by the case around the corridor or hangs from above.
const ladder={x:3.36,y:3.3}
function ladders(root:T.Group,island:Island) {
  const {canopies}=island
  for(let i=1;i<canopies.length;i++)for(const s of [-1,1]) {
    const [a,b]=[canopies[i-1][1]+.06,canopies[i][0]-.06], n=Math.round((b-a)/5), long=(b-a)/n, x=s*ladder.x
    for(let k=0;k<n;k++) {
      const from=a+k*long, mid=from+long/2, part=new T.Group()
      part.name='ladder'
      part.position.set(x,ladder.y,mid)
      root.add(part)
      for(const t of [-.17,.17])box(part,galvanized,t,.03,0,.022,.085,long)
      for(let z=-long/2+.25;z<long/2;z+=.5)box(part,galvanized,0,0,z,.34,.022,.04)
      for(const [t,r] of [[-.09,.034],[-.01,.026],[.07,.03]])rod(part,rubber,t,.03+r,-long/2,t,.03+r,long/2,r,6)
      for(const z of [from+.7,mid+.7]) {
        if(passesUnder(island,z)) {
          const reach=ladder.x-climb.flat-.06
          box(part,cream,-s*(reach-.17)/2,-.035,z-mid,reach+.17,.045,.05)
        }else for(const t of [-.19,.19])rod(part,galvanized,t,0,z-mid,t,overhead(island,x+t,z)-ladder.y+.02,z-mid,.011,5)
      }
    }
  }
}

export function buildCanopy(root:T.Group,island:Island) {
  const {rows,canopies,valley}=island
  rows.forEach((z,i)=>{
    for(const s of sidesOf(island,z))post(root,island,s,z,i)
  })
  const wells=shafts(island)
  // The beams stop short of the walls, whose inner faces end at the same line.
  const clear=wells.map(([a,b])=>[a-.04,b+.04])
  const lines=trusses(island)
  for(const {z,column} of lines) {
    const beam=inValley(island,z)
    if(beam || z===valley[0] || z===valley[1])stamp(root,rolled(),0,beam?z:z+(z===valley[0]?.24:-.24))
    if(beam) {
      // The first of the single columns only carries the two beams that meet on it.
      if(column&&!rows.some(at=>!slim(island,at)&&Math.abs(at-z)<12))stamp(root,arms(),0,z)
      continue
    }
    const open=overStairs(island,z)
    for(const s of [-1,1]) {
      stamp(root,half(column,open),0,z,1,s)
      if(!column)continue
      if(open)continue
      stamp(root,knee(),s*columnX,z)
      // The ends of the arch at head height are striped like the columns.
      const inner=columnX-.14
      for(const [a,b] of [[.998,.975],[.975,.93]]) {
        const y=(t:number)=>arched(inner*t,inner,arch.foot)-.006
        strut(root,hazardBand(),s*inner*a,y(a),s*inner*b,y(b),z,.006,.15)
      }
    }
  }
  for(const [from,to] of canopies) {
    plates(root,island,from,to,wells)
    // Stretches with one kind of roof
    const cuts=[from,...valley.filter(z=>z>from&&z<to),to]
    for(let i=1;i<cuts.length;i++) {
      const a=cuts[i-1],b=cuts[i],mid=(a+b)/2,long=b-a,low=inValley(island,mid)
      const height=(x:number)=>roofHeight(island,x,mid)
      for(const s of [-1,1]) {
        for(const w of low?[.42,1.5,2.77,3.23,3.9]:[.3,.98,1.68,2.77,3.23,3.9]) {
          for(const [p,q] of free(a,b,w<climb.half+.2?clear:[])) {
            box(root,umber,s*w,height(w)-.05,(p+q)/2,.05,.1,q-p)
            box(root,cream,s*w,height(w)-.1,(p+q)/2,.1,.012,q-p)
          }
        }
        const edge=(mat:T.Material,x:number,y:number,w:number,h:number)=>{
          box(root,mat,s*x,y,mid,w,h,long).name='edge'
        }
        edge(cream,eaves-.01,height(eaves)-.06,.03,.2)
        edge(cream,eaves-.07,height(eaves)-.15,.12,.014)
        if(!low) {
          // A gutter lies in the fold above the girder.
          for(const [p,q] of free(a,b,clear))box(root,tin,s*(columnX-.02),height(columnX)-.05,(p+q)/2,.24,.1,q-p)
          for(const [p,q] of free(a,b,clear)) {
            const stops=[p,...lines.map(o=>o.z).filter(z=>z>p&&z<q),q]
            for(let k=1;k<stops.length;k++)if(stops[k]-stops[k-1]>.2)stamp(root,lattice(),s*columnX,(stops[k]+stops[k-1])/2,(stops[k]-stops[k-1])/bay)
          }
        }
      }
      if(low) {
        // The beams begin at the pair of columns where this roof starts.
        const d=a===from?-1:1, start=d>0?a:b, end=d>0?b:a
        const meet=rows.filter(z=>slim(island,z)).sort((p,q)=>Math.abs(p-start)-Math.abs(q-start))[0]
        const points=(s:number)=>Array.from({length:9},(_,i)=>{
          const [x,z]=meeting(island,start,meet,i/8)
          return [s*x,z]
        })
        for(const s of [-1,1]) {
          const line=points(s)
          for(let i=1;i<line.length;i++)beam(root,line[i-1],line[i],rail.low,rail.high,.24)
          // Their lower flange comes down to the column.
          const [x1]=line[0],[x2]=line[1],lean=(x2-x1)/Math.abs(line[1][1]-start)
          for(const [p,q,y1,y2] of [[.5,.95,girder.low,2.54],[.95,1.5,2.54,rail.low]]) {
            box(root,cream,s*Math.abs(x1+lean*(p+q)/2),(y1+y2)/2,start+d*(p+q)/2,.2,.016,Math.hypot(q-p,y2-y1)+.01,-d*Math.atan2(y2-y1,q-p))
          }
          beam(root,[s*edgeRail.x,meet],[s*edgeRail.x,end],edgeRail.low,edgeRail.high,.2)
        }
        // Between them the gutter is a wide trough with hoops around it.
        const c=(start+meet)/2
        box(root,tin,0,3.185,c,.5,.14,Math.abs(meet-start))
        for(let t=.5;t<Math.abs(meet-start);t+=.95)box(root,galvanized,0,3.182,start+d*t,.52,.15,.02)
      }else for(const [p,q] of free(a,b,clear))box(root,umber,0,3.7,(p+q)/2,.2,.1,q-p).name='ridge'
      services(root,island,a,b)
    }
    // Sheeting closes the gables that face the buildings overhead.
    for(const end of [from,to]) {
      if(end===canopies[0][0]||end===canopies[canopies.length-1][1])continue
      // It is cut out where a corridor or a flight passes through.
      const inner=passesUnder(island,end)||overStairs(island,end)?climb.half+.34:0
      for(const s of [-1,1])for(const [x1,x2] of inner?[[inner,eaves]]:[[0,columnX],[columnX,eaves]]) {
        const y1=roofHeight(island,x1,end),y2=roofHeight(island,x2-.001,end)
        strut(root,cream,s*x1,y1-.02,s*x2,y2-.02,end,.34,.04).name='edge'
      }
    }
  }
  // Every third bay is braced in the plane of the roof by two crossed rods.
  const arches=lines.filter(({z})=>!inValley(island,z))
  arches.forEach(({z},i)=>{
    const next=arches[i+1]?.z
    if(i%3!==1||!next||next-z>5||overStairs(island,z)||overStairs(island,next))return
    for(const s of [-1,1]) {
      const y=(x:number)=>ridged(x)-.06
      for(const [a,b] of [[.1,1.7],[1.7,.1]])rod(root,cream,s*a,y(a),z,s*b,y(b),next,.011,6)
      rod(root,cream,s*.9,y(.9)-.012,(z+next)/2,s*.9,y(.9)+.012,(z+next)/2,.1,12)
    }
  })
  lines.filter(({column})=>!column).forEach(({z},i)=>{if(i%3===0)fittings(root,island,z+.9,i/3)})
  hub(root,island,hubs[island.seed?1:0])
  ladders(root,island)
  // Short tubes along both edges
  const [from]=canopies[0],to=canopies[canopies.length-1][1]
  for(let z=Math.ceil((from+.8)/2.5)*2.5;z<to-.8;z+=2.5) {
    const dim=Math.abs(Math.round(z*7)+island.seed)%23===1
    for(const side of [-1,1])lighting(root,island,side*lampX,z,dim)
  }
}
