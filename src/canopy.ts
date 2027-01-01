import * as T from 'three'
import { block, box, label, once, paint, random, rod, slab, strut } from './parts'
import { concrete } from './surface'
import { along, climb, overhead, pull, roofed, roofHeight, shafts, slim, type Island } from './layout'

const iron=paint(0x77766b,.63,.42)
const galvanized=paint(0x8c9190,.37,.69)
const cream=paint(0xc6c6b9,.6,.24)
const web=paint(0xb3b4aa,.68,.29)
const oxide=paint(0x68503f,.89,.24)
const footings=paint(0x8c8a82,.93,.03)
const rubber=paint(0x282727,.66,.09)
const milk=paint(0xe0e3dd,.53,.02)
const light=paint(0xe6fcff,.29,.07,6.7)
const rust=paint(0x91502a,.81,.18)
const teal=paint(0x7fa39c,.53,.21)
const lampX=2.97

// Two rows of columns stand either side of the benches and stairs, or a single
// one where the platform is narrow.
export const columnX=1.72
export const sidesOf=(island:Island,z:number)=>slim(island,z)?[0]:[-1,1]

// The arch would cut through the headroom over whatever rises through the roof.
const overStairs=(island:Island,z:number)=>shafts(island).some(([from,to])=>z>from-.2&&z<to+.2)

function post(platform:T.Group,side:number,at:number,band:T.Material,number:T.Material,plain:boolean) {
  const x=0,z=0,root=new T.Group()
  root.name='post'
  root.position.set(side*columnX,0,at)
  root.userData.rigid=true
  platform.add(root)
  block(side*columnX,at,.5,.5)
  slab(root,footings,x,.1,z,.52,.22,.52,.03)
  box(root,oxide,x,.222,z,.4,.03,.4)
  // Two rolled channels tied by plates, riveted along every edge.
  for(const s of [-1,1]) {
    box(root,cream,x,2.17,z+s*.128,.3,3.88,.044)
    box(root,iron,x,.31,z+s*.156,.28,.2,.02)
  }
  box(root,web,x,2.17,z,.262,3.88,.22)
  for(const s of [-1,1]) {
    for(let i=0;i<9;i++)box(root,cream,x+s*.137,.44+i*.44,z,.024,.15,.25)
    for(const t of [-1,1])for(let i=0;i<(plain?0:18);i++) {
      const y=.4+i*.2
      rod(root,cream,x+s*.1,y,z+t*.148,x+s*.1,y,z+t*.158,.013,5)
    }
    for(const t of [-1,1]) rod(root,galvanized,x+s*.21,.2,z+t*.21,x+s*.21,.24,z+t*.21,.016,6)
  }
  box(root,band,x,2.56,z,.312,.3,.312)
  box(root,number,x,2.21,z,.14,.184,.32)
  box(root,cream,x,3.98,z,.42,.05,.42)
  if(side<1)return
  // Conduit clipped to the inner face of one row, clear of the signs.
  for(let i=0;i<2;i++) {
    const pz=z-.06+.06*i
    rod(root,i?iron:cream,x-.178,.23,pz,x-.178,3.7,pz,i?.017:.024,8)
    for(const y of [.52,1.32,2.92]) box(root,galvanized,x-.176,y,pz,.06,.025,.066)
  }
  if(at%16===0) {
    slab(root,web,x-.236,.95,z,.13,.42,.29,.02)
    box(root,rubber,x-.303,.95,z,.006,.41,.28)
    slab(root,cream,x-.313,.95,z,.02,.405,.277,.01)
  }
}

function lighting(root:T.Group,island:Island,x:number,z:number,dim:boolean) {
  // Below the line and the halls overhead the tubes hang from those instead.
  const top=(at:number)=>overhead(island,x,at)-(roofed(island,at)?.12:-.02)
  const first=root.children.length
  for(const s of [-1,1]) {
    rod(root,iron,x,3.325,z+s*1.045,x,top(z+s*1.045),z+s*1.045,.013)
    box(root,web,x,3.292,z+s*1.045,.19,.1,.033)
  }
  box(root,iron,x,3.291,z,.131,.098,2.717)
  box(root,milk,x,3.237,z,.206,.032,2.73)
  for(const s of [-1,1]) {
    box(root,cream,x+s*.102,3.213,z,.014,.064,2.734,0,0,.32*s)
    for (const t of [-1,1]) {
      const a=x+t*.045
      rod(root,dim&&t<0?milk:light,a,3.198,z+s*.043,a,3.198,z+s*1.313,.021,10)
      for(const l of [.029,1.327]) box(root,cream,a,3.201,z+s*l,.058,.071,.038)
    }
  }
  for(const part of root.children.slice(first))part.name='lamp'
}

// Height of the curved brackets that reach from the columns to the eaves.
const eave=4.06
const outerOf=(single:boolean)=>single?.15:columnX+.15
export const bracket=(x:number,single=false)=>{
  const outer=outerOf(single)
  return 2.72+.98*Math.sin(Math.acos(Math.max(0,1-(x-outer)/(eave-outer))))
}

// Riveted portal: a shallow arch between the columns and a curved bracket out
// to each eave, both tied to the rafters by short webs.
function frame(root:T.Group,z:number,single:boolean,open:boolean) {
  const inner=columnX-.15,outer=outerOf(single),arch=!single&&!open
  const rafter=(x:number)=>roofHeight(x)-.2
  // Beside the stairs the rafters end at the wall of the well.
  const from=open?climb.half+.14:0
  for(const s of [-1,1]) {
    strut(root,cream,s*from,rafter(from),s*eave,rafter(eave),z,.035,.19)
    strut(root,web,s*from,rafter(from)+.075,s*eave,rafter(eave)+.075,z,.13,.05)
    strut(root,cream,s*from,rafter(from)+.15,s*eave,rafter(eave)+.15,z,.03,.17)

    const curved=(t:number)=>[s*(outer+(eave-outer)*(1-Math.cos(t*Math.PI/2))),2.72+.98*Math.sin(t*Math.PI/2)]
    const steps=7
    for(let i=0;i<steps;i++) {
      const [x1,y1]=curved(i/steps),[x2,y2]=curved((i+1)/steps)
      strut(root,cream,x1,y1,x2,y2,z,.045,.16)
      strut(root,web,x1,y1+.05,x2,y2+.05,z,.08,.035)
    }
    for(let i=2;i<steps;i++) {
      const [x1,y1]=curved(i/steps),[x2]=curved((i+(i%2?.9:-.6))/steps)
      strut(root,web,x1,y1+.02,x2,rafter(x2),z,.055,.06)
    }
    box(root,web,s*(outer+.09),3.76,z,.24,.44,.03)
    box(root,web,s*3.93,3.8,z,.28,.2,.03)
    if(!arch)continue
    const curve=(t:number)=>[s*inner*(1-t),2.98+.86*Math.sqrt(1-(1-t)**2)]
    for(let i=0;i<8;i++) {
      // Even steps in angle, so that the springing stays round.
      const at=(k:number)=>1-Math.cos(k/8*Math.PI/2)
      const [x1,y1]=curve(at(i)),[x2,y2]=curve(at(i+1))
      strut(root,cream,x1,y1,x2,y2,z,.045,.16)
      strut(root,web,x1,y1+.05,x2,y2+.05,z,.08,.035)
    }
    for(let i=1;i<5;i++) {
      const t=i/5,[x1,y1]=curve(t),x2=s*inner*(1-t+(i%2?.16:-.1))
      strut(root,web,x1,y1+.02,x2,rafter(x2),z,.055,.06)
    }
    for(let i=0;i<4;i++) {
      const [x,y]=curve(i/4+.06)
      for(const t of [-1,1])rod(root,cream,x,y+.07,z+t*.017,x,y+.07,z+t*.034,.016,5)
    }
  }
  if(!open)box(root,web,0,4.16,z,.5,.34,.03)
}

// Where the second flights leave through the eastern half of a roof
const landings=({flights}:Island)=>flights.map(f=>[along(f,climb.back)+.12*f.dir,along(f,climb.side)-.12*f.dir].sort((a,b)=>a-b))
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

// Beams along the platform, knee-braced to the columns by curved flats.
function longitudinals(root:T.Group,island:Island,from:number,to:number,rows:number[]) {
  const single=rows.length>0&&slim(island,rows[0])
  for(const s of single?[0]:[-1,1]) {
    const x=s*columnX
    for(const [a,b] of s<0?free(from,to,landings(island)):[[from,to]]) {
      box(root,web,x,4.05,(a+b)/2,.04,.25,b-a)
      for(const y of [3.93,4.17]) box(root,cream,x,y,(a+b)/2,.17,.03,b-a)
    }
    for(const z of rows)for(const d of [-1,1]) {
      const point=(t:number)=>[z+d*(.16+1.5*(1-Math.cos(t*Math.PI/2))),2.86+1.04*Math.sin(t*Math.PI/2)]
      if(point(1)[0]<from || point(1)[0]>to)continue
      for(let i=0;i<5;i++) {
        const [z1,y1]=point(i/5),[z2,y2]=point((i+1)/5)
        box(root,cream,x,(y1+y2)/2,(z1+z2)/2,.13,.05,Math.hypot(z2-z1,y2-y1)+.02,-Math.atan2(y2-y1,z2-z1))
      }
      const [bz,by]=point(.5)
      box(root,web,x,(by+3.93)/2,bz,.05,3.93-by,.05)
    }
  }
}

function cables(root:T.Group,island:Island,from:number,to:number) {
  const rnd=random(46863+island.seed+Math.round(from))
  // Cable trays, cross straps, insulated feeder bundles. They stop
  // where stairs rise through the roof.
  const open=shafts(island).map(([a,b])=>[a-.6,b+.6])
  for(const side of [-1,1])for(const [a,b] of free(from,to,open)) {
    const x=side*1.13,middle=(a+b)/2,length=b-a
    if(length<2.5)continue
    for(const t of [-1,1])box(root,iron,x+.181*t,3.321,middle,.022,.112,length)
    for(let i=0;i<5;i++)rod(root,i===3?oxide:rubber,x+.064*(i-2),3.315,a,x+.064*(i-2),3.315,b,.029)
    for(let z=a+.1;z<b;z+=.36)box(root,web,x,3.277,z,.385,.022,.036)
    rod(root,cream,side*.68,3.331,a,side*.68,3.331,b,.051,12)
    rod(root,iron,side*.55,3.337,a,side*.55,3.337,b,.032)
    for(let z=Math.ceil(a/2)*2+1;z<b;z+=2) {
      box(root,galvanized,side*.93,3.249,z,1.06,.033,.045)
      for(const tx of [.45,1.41]) rod(root,iron,side*tx,3.235,z,side*tx,roofHeight(tx)-.14,z,.011)
      rod(root,iron,side*.68,3.331,z-.044,side*.68,3.331,z+.046,.065)
    }
    for(let i=Math.ceil(a/8);i*8+1.5<b;i++) {
      const z=i*8
      if(z<a || pull(island,z)>3)continue
      const hang=.3+rnd()*.12
      for(let j=0;j<2;j++) {
        const curve=new T.CatmullRomCurve3([
          new T.Vector3(x,3.341,z+.45),
          new T.Vector3(x+side*.366,3.45,z+.52),
          new T.Vector3(side*2.41,3.76-hang,z+.71+j*.09),
          new T.Vector3(side*3.139,3.446,z+.7)
        ])
        root.add(new T.Mesh(new T.TubeGeometry(curve,11,.01+j*.004,5,false),j?rubber:oxide))
      }
    }
  }
  for(const side of [-1,1]) {
    rod(root,rubber,side*3.133,3.416,from,side*3.133,3.416,to,.015,7)
    rod(root,iron,side*lampX,3.391,from,side*lampX,3.391,to,.027)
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

export function buildCanopy(root:T.Group,island:Island) {
  const {tracks,rows,canopies}=island
  const band=hazardBand()
  const sheets=roofing()
  const plate=label(128,168,c=>{
    c.fillStyle='#36444a'
    c.fillRect(0,0,128,168)
    c.fillStyle='#fff'
    c.font='bold 31px sans-serif'
    c.fillText('秋葉原',17,43)
    c.font='bold 72px sans-serif'
    c.fillText(tracks[1].number+''+tracks[-1].number,23,130)
  })
  const pitch=Math.atan(.155)
  for(const z of rows){
    frame(root,z,slim(island,z),overStairs(island,z))
    for(const s of sidesOf(island,z))post(root,s,z,band,plate,Math.abs(z)>56)
  }
  const wells=shafts(island),exits=landings(island)
  // The beams stop short of the walls, whose inner faces end at the same line.
  const clear=wells.map(([a,b])=>[a-.04,b+.04])
  for(const [from,to] of canopies) {
    const length=to-from
    const lines=rows.filter(z=>z>from&&z<to)
    // The beams change from two rows to one between the columns.
    const turn=lines.findIndex((z,i)=>i>0&&slim(island,z)!==slim(island,lines[i-1]))
    if(turn<0)longitudinals(root,island,from,to,lines)
    else {
      const at=(lines[turn-1]+lines[turn])/2
      longitudinals(root,island,from,at,lines.slice(0,turn))
      longitudinals(root,island,at,to,lines.slice(turn))
      box(root,web,0,4.05,at,2*columnX+.17,.25,.05)
    }
    // The ridge and the inner sheets give way to the wells over the stairs.
    for(const [a,b] of free(from,to,clear))box(root,iron,0,4.44,(a+b)/2,.3,.16,b-a).name='ridge'
    for(const s of [-1,1]) {
      for(const w of [.42,1.32,2.24,3.27,4.0]) {
        const y=roofHeight(w)-.1
        const cuts=[...w<climb.half+.1?clear:[],...s<0&&w<2.9?exits:[]]
        for(const [p,q] of free(from,to,cuts)) {
          const beam=box(root,iron,w*s,y,(p+q)/2,.064,.13,q-p)
          const flange=box(root,web,w*s,y-.07,(p+q)/2,.138,.024,q-p)
          if(w===2.24)beam.name=flange.name='purlin'
        }
      }
      // Sheets in steps of about 2 m, cut wherever the opening changes.
      const marks=[from,to,...wells.flat(),...s<0?exits.flat():[]].filter(z=>z>=from&&z<=to).sort((a,b)=>a-b)
      for(let m=1;m<marks.length;m++) {
        const a=marks[m-1],b=marks[m],mid=(a+b)/2
        if(b-a<.05)continue
        const exit=s<0&&exits.some(([p,q])=>mid>p&&mid<q)
        const well=wells.some(([p,q])=>mid>p&&mid<q)
        const count=Math.max(1,Math.round((b-a)/2)),width=(b-a)/count
        for(let i=0;i<count;i++) {
          const z=a+(i+.5)*width
          const gap=count>3&&!exit&&(i+4)%8===0
          // Over the well only the outer part of each sheet remains.
          const x1=exit?3.05:well?climb.half+.14:0,x2=4.2
          const centre=(x1+x2)/2,wide=(x2-x1)/Math.cos(pitch)
          const sheet=box(root,sheets,s*centre,roofHeight(centre)+.03,z,wide,.053,gap?width*.46:width-.005,0,0,-pitch*s)
          sheet.name='sheet'
          if(gap)sheet.position.z+=.54
          const tie=box(root,web,s*centre,roofHeight(centre)-.05,z+width/2,wide,.1,.053,0,0,-pitch*s)
          tie.name='tie'
          box(root,oxide,s*4.124,3.99,z,.156,.055,.054).name='edge'
        }
      }
      // A valance of painted sheet runs along the eaves.
      const edge=(mat:T.Material,x:number,y:number,w:number,h:number)=>{
        box(root,mat,s*x,y,(from+to)/2,w,h,length).name='edge'
      }
      edge(teal,4.19,3.99,.06,.36)
      edge(cream,4.2,3.82,.12,.05)
      edge(rust,4.15,3.85,.018,.012)
      for(let z=Math.ceil(from/8)*8;z+8<=to;z+=8) {
        if(s<0&&exits.some(([p,q])=>q>z&&p<z+8))continue
        for(const t of [-1,1]) {
          const x1=t===1?1.9:3.95,x2=t===1?3.95:1.9
          rod(root,iron,s*x1,roofHeight(x1)-.18,z,s*x2,roofHeight(x2)-.18,z+8,.014)
        }
      }
    }
    // Sheeting closes the gables that face the buildings overhead.
    for(const end of [from,to]) {
      if(end===canopies[0][0]||end===canopies[canopies.length-1][1])continue
      for(const s of [-1,1]) box(root,web,s*2.86,roofHeight(2.86)-.1,end,2.7,.26,.05,0,0,-pitch*s).name='edge'
    }
    cables(root,island,from,to)
  }
  // Tubes along both edges, or in a single line at the narrow end
  const [from]=canopies[0],to=canopies[canopies.length-1][1]
  for(let z=Math.ceil((from+1.4-2)/4)*4+2;z<to-1.4;z+=4) {
    const dim=Math.abs(z*7+island.seed)%11===1
    for(const side of pull(island,z)>3.4?[0]:[-1,1])lighting(root,island,side*lampX,z,dim)
  }
}
