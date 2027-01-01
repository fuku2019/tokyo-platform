import * as T from 'three'
import { along, climb, doorsAt, hole, isTaken, limits, pull, riser, roofed, stairs, type Island, type Pit, type Side } from './layout'
import { ball, block, box, label, once, paint, random, rod } from './parts'
import { arrow } from './sobuArt'
import { badge, lines, rect, txt } from './stationArt'
import { concrete, paving } from './surface'

const steel=paint(0x999997,.3,.78)
const offwhite=paint(0xdddacb)
const black=paint(0x242728)
const oxide=paint(0x4e463c,.84,.21)
const caution=paint(0xe9b229,.61,.08)
const tau=Math.PI*2

function tactile(root:T.Group,island:Island) {
  const rnd=random(121+island.seed)
  const tileMats=[0xe0ab26,0xd19a1b,0xdaa418,0xe6af25,0xeab334].map(c=>paint(c,.5,.08))
  const stud=new T.CylinderGeometry(.0105,.013,.0055,10)
  const surface=paint(0xf7be36,.41,.12)
  // A single bounding sphere would keep every stud on both edges in view.
  // Short independent rows allow regular frustum culling in all three views.
  const row=()=>new T.InstancedMesh(stud,surface,40*25)
  let studs=row()
  let count=0
  const flush=()=>{
    studs.count=count
    studs.userData={studs:true,curved:true}
    root.add(studs)
    studs=row()
    count=0
  }
  const matrix=new T.Matrix4()
  const plate=(x:number,z:number) => {
    if(count===studs.instanceMatrix.count)flush()
    box(root,tileMats[Math.floor(rnd()*5)],x,.002,z,.298,.01,.298)
    for(let a=-2;a<=2;a++) for(let b=-2;b<=2;b++)
      studs.setMatrixAt(count++,matrix.makeTranslation(x+a*.054,.0097,z+b*.054))
  }
  const [south,north]=limits(island)
  for(const sign of [-1,1]) {
    const tiles=Math.floor((north-south-.4)/.3)
    for(let i=0;i<tiles;i++) {
      const z=south+.35+i*.3
      plate(3.18*sign,z)
      box(root,tileMats[i%4],2.997*sign,.002,z,.062,.01,.298)
      box(root,tileMats[i%4],2.992*sign,.009,z,.028,.005,.278)
    }
    flush()
    // Guidance branches off to the foot of each flight, up and down.
    const heads=[...island.flights.map(f=>[along(f,climb.foot+.6),f.dir,5]),
      ...island.pits.map(({head,dir})=>[head-dir*.75,dir,3]),
      ...island.risers.map(({foot,dir})=>[foot-dir*.9,dir,3])]
    for(const [head,towards,half] of heads) {
      for(let i=0;i<7;i++) {
        const x=sign*(1.047+.295*i)
        box(root,tileMats[0],x,.002,head,.293,.01,.298)
        for(let j=-2;j<2;j++) box(root,tileMats[4],x,.0075,head+.033+j*.069,.271,.003,.044)
      }
      for(const z of [head,head+towards*.3]) for(let i=0;i<half;i++) {
        // The strip already crosses the outermost of the wider rows.
        const x=.15+.3*i
        if(z===head && x>.9)continue
        plate(sign*x,z)
      }
      flush()
    }
  }
}

function boarding() {
  const rand=random(3978)
  function stamp(text:string) {
    return label(768,224,c=>{
      c.fillStyle='#ddd8be'
      c.fillRect(0,0,768,224)
      c.fillStyle='#c05018'
      c.fillRect(7,7,754,210)
      c.fillStyle='#f1e7d5'
      c.textAlign='center'
      c.font='900 87px "Yu Gothic", sans-serif'
      c.fillText(text,384,111)
      c.font='bold 54px Arial'
      c.fillText('Boarding Point',384,183)
      c.globalCompositeOperation='destination-out'
      for(let i=0;i<12500;i++) c.fillRect(rand()*768,rand()*224,rand()**4*5,rand()*3)
      for(let i=0;i<140;i++) c.fillRect(rand()*768,rand()*224,rand()*47,rand()*2)
    })
  }
  const arrow=label(128,128,c=>{
    c.fillStyle='#fff5da'
    c.beginPath()
    c.moveTo(64,6)
    c.lineTo(125,67)
    c.lineTo(91,67)
    c.lineTo(91,120)
    c.lineTo(37,120)
    c.lineTo(37,67)
    c.lineTo(3,67)
    c.closePath()
    c.fill()
    c.globalCompositeOperation='destination-out'
    for(let i=0;i<2400;i++)c.fillRect(rand()*128,rand()*128,rand()*3,rand()*2)
  })
  const mark=stamp('乗 車 口')
  for(const m of [mark,arrow]) {
    m.transparent=true
    m.depthWrite=false
    m.opacity=.8
    m.roughness=.82
  }
  return {mark,arrow}
}

function markings(root:T.Group,island:Island) {
  const {mark,arrow}=once('boarding',boarding)
  for(const s of [-1,1] as Side[]) {
    for(const {z} of doorsAt(island,s)) {
      for(const [mat,d,w,h] of [[mark,0,.62,.18],[arrow,-.54,.17,.17],[arrow,.54,.17,.17]] as const) {
        const p=new T.Mesh(new T.PlaneGeometry(w,h),mat)
        p.position.set(s*2.766,.002,z+d)
        p.rotation.set(-Math.PI/2,0,-s*Math.PI/2)
        root.add(p)
      }
      for (const d of [-.74,.74]) {
        box(root,offwhite,s*2.49,.001,z+d,.72,.001,.035)
        box(root,offwhite,s*2.05,.001,z+d,.078,.001,.035)
      }
    }
  }
}

// The way down, shared by the exits and the other platform. Whoever comes from
// the south passes the stairs and has to turn back.
function wayfinding({tracks,inner}:Island,way:'down'|'back') {
  const other=tracks[inner].number===2?[3,4]:[1,2]
  return once('stairs/'+other[0]+way,()=>label(1024,256,c=>{
    c.fillStyle='#fbbd00'
    c.fillRect(0,0,470,256)
    c.fillStyle='#181815'
    c.font='bold 118px "Yu Gothic",sans-serif'
    c.fillText(way==='down'?'↓ 出口':'　 出口',28,122)
    if(way==='back')arrow(c,92,84,112,way)
    c.fillStyle='#181815'
    c.textAlign='left'
    c.textBaseline='alphabetic'
    c.font='bold 38px "Yu Gothic",sans-serif'
    c.fillText('電気街口・昭和通り口',36,182)
    c.font='bold 32px Arial'
    c.fillText('Exit / Electric Town',36,228)
    c.fillStyle='#f6f6ee'
    c.fillRect(470,0,554,256)
    const order=other[0]===3?['yamanote','keihin'] as const:['keihin','yamanote'] as const
    order.forEach((line,i)=>{
      const y=66+i*124
      c.fillStyle='#181815'
      c.fillRect(490,y-52,82,104)
      c.fillStyle=lines[line].color
      c.fillRect(572,y-52,14,104)
      c.fillStyle='#f6f6ee'
      c.font='bold 98px Arial'
      c.textAlign='center'
      c.textBaseline='alphabetic'
      c.fillText(String(other[i]),531,y+35)
      badge(c,line,lines[line].no,646,y,84)
      c.textAlign='left'
      c.textBaseline='alphabetic'
      c.fillStyle='#181815'
      c.font='bold 53px "Yu Gothic",sans-serif'
      c.fillText(lines[line].ja,704,y+5)
      c.font='bold 25px Arial'
      c.fillText(lines[line].en,706,y+39)
    })
  },.38))
}

// An exit sign for one of the escalators down
function exitSign(exit:Pit['exit'],way:'down'|'back') {
  const [ja,en]=exit==='showa'?['昭和通り口','Shōwa-dōri Gate']:['電気街口','Electric Town Gate']
  return once('exit/'+exit+way,()=>label(1024,256,c=>{
    c.fillStyle='#fbbd00'
    c.fillRect(0,0,1024,256)
    c.fillStyle='#181815'
    c.font='bold 118px "Yu Gothic",sans-serif'
    c.fillText(way==='down'?'↓ 出口':'　 出口',28,122)
    if(way==='back')arrow(c,92,84,112,way)
    c.textAlign='left'
    c.textBaseline='alphabetic'
    c.fillStyle='#181815'
    c.font='bold 96px "Yu Gothic",sans-serif'
    c.fillText(ja,452,118)
    c.font='bold 52px Arial'
    c.fillText('Exit',36,214)
    c.fillText(en,452,214)
  },.38))
}

// A hole in the floor with stairs or an escalator leading down. Depths d are
// measured from the head.
function stairwell(root:T.Group,island:Island,pit:Pit) {
  const {head,dir,kind,exit}=pit, moving=kind==='escalator'
  const at=(d:number)=>head+dir*d
  const ledge=paint(0x9fa4a3,.45,.38)
  // The water of 2126 stands just below the platform. The wall only seals
  // the flooded stairs, which hides everything below the slab. The fence of
  // 2026 is gone by then as well.
  const sealed=new T.Group()
  sealed.name='sealed'
  sealed.visible=false
  const below=new T.Group()
  below.name='subway'
  root.add(sealed,below)
  const fall=moving?riser.slope:stairs.rise/stairs.tread
  // Height of the handrail over a depth
  const line=(d:number)=>.91-Math.max(0,d+.2-(moving?riser.flat:0))*fall
  if(moving)escalator(root,below,at)
  else for(let i=0;i<stairs.steps;i++) {
    const g=i<24?root:below
    const y=-stairs.rise*(i+1), d=stairs.tread*(i+.5)
    box(g,paint(0x79766c),0,y-.097,at(d),2,.194,.304)
    box(g,steel,0,y,at(d+.125),1.994,.009,.048)
    box(g,caution,0,y+.004,at(d+.08),1.994,.008,.033)
    box(g,black,0,y+.003,at(d+.044),1.994,.006,.031)
  }
  const wall=once('stairs/tiles',()=>label(512,1024,c=>{
    c.fillStyle='#827c71'
    c.fillRect(0,0,512,1024)
    for(let y=0;y<16;y++)for(let x=0;x<4;x++){
      c.fillStyle=[6,7].includes(y)?'#58803a':'#d3cfc1'
      c.fillRect(x*128+1,y*64+1,126,62)
    }
  },.25))
  box(sealed,wall,0,-1.94,at(7.5),2,3.8,.25)
  box(sealed,oxide,0,-.676,at(7.274),1.99,.148,.245)
  for(let i=0;i<5;i++) {
    box(sealed,steel,0,-3.448+i*.068,at(7.299),1.91,.027,.16)
  }
  // Lintel where the stairs pass below the slab.
  box(root,oxide,0,-1.7,at(7.59),1.9,.148,.2)
  box(root,paint(0xf3edc6,.5,0,3),0,-1.79,at(7.56),1.7,.05,.115)
  const depth=stairs.floor-.08
  if(moving) {
    // An escalator ends at a tiled wall. Nobody gets far enough down to see more.
    const end=stairs.foot+1.9
    box(below,wall,0,-3.4,at(end),2,3.6,.1)
    box(below,paint(0x79766c),0,depth,at((8.6+end)/2),2,.1,end-8.6)
    box(below,ledge,0,-1.78,at((7.68+end)/2),2,.1,end-7.68)
    box(below,paint(0xf3edc6,.5,0,3),0,-1.86,at(9.7),.12,.05,1.3)
  }
  const foot=moving?stairs.foot+1.9:stairs.foot
  for(const s of [-1,1]) {
    box(root,ledge,s*1,(.88+depth)/2,at(3.82),.1,.88-depth,7.72)
    box(below,ledge,s*1,(-1.7+depth)/2,at((foot+7.68)/2),.1,-1.7-depth,foot-7.68)
    for(let i=0;i<13;i++) {
      const z=at(.25+.596*i)
      box(root,offwhite,s*1.052,.501,z,.026,.815,.586)
      box(root,steel,s*1.05,.075,z,.05,.15,.596)
    }
    for(const y of [.87,1.04]) rod(root,steel,s*1.02,y,at(-.03),s*1.02,y,at(7.69),.044,12)
    for(let i=0;i<6;i++)rod(root,steel,s*1.02,.04,at(.03+i*1.52),s*1.02,1.04,at(.03+i*1.52),.031)
    if(!moving) {
      rod(root,steel,s*.852,.91,at(-.2),s*.852,-2.95,at(7.3),.035,14)
      rod(below,steel,s*.852,-2.95,at(7.3),s*.852,line(stairs.foot),at(stairs.foot),.035,14)
      rod(root,steel,s*.852,.91,at(-.2),s*1.022,.91,at(-.004),.035,14)
      for(let i=0;i<7;i++) {
        const d=.03+i*1.52, y=line(d), g=i<5?root:below
        rod(g,steel,s*.852,y,at(d),s*.852,y-.104,at(d),.018)
        rod(g,steel,s*.852,y-.104,at(d),s*.977,y-.104,at(d),.018)
      }
    }
    block(s*1.03,at(3.85),.12,7.95,1.1)
  }
  block(0,at(7.72),2.12,.16,1.1)
  box(root,ledge,0,.49,at(7.72),2.12,1,.12)
  box(root,steel,0,1,at(7.72),2.19,.068,.157)
  barrier(below,at(-.11),dir,moving?once('closed/escalator',()=>outOfUse('エスカレーター点検中','Escalator under inspection')):closure(island))
  const down=exit==='both'?wayfinding(island,'down'):exitSign(exit,'down')
  const back=exit==='both'?wayfinding(island,'back'):exitSign(exit,'back')
  // Whoever comes from the head reads the front. At the other end one has to turn back.
  const front=dir<0?0:Math.PI
  const plate=(print:T.Material,y:number,d:number,w:number,h:number,turn:number)=>{
    const m=new T.Mesh(new T.PlaneGeometry(w,h),print)
    m.position.set(0,y,at(d))
    m.rotation.y=turn
    root.add(m)
  }
  box(root,black,0,2.68,at(-.21),2.1,.55,.16)
  plate(down,2.68,-.296,2.05,.515,front)
  plate(back,2.68,-.124,2.05,.515,front+Math.PI)
  box(root,black,0,-.95,at(7.64),1.84,.48,.06)
  plate(down,-.95,7.604,1.821,.466,front)
  const z=at(-.21)
  if(roofed(island,z))for(const s of [-1,1]) rod(root,steel,.42*s,2.9,z,.42*s,4.36,z,.021)
  else {
    // Below the halls the roof is missing. There it stands on a frame of its own.
    for(const s of [-1,1]) {
      box(root,steel,s*1.16,1.5,z,.07,3,.07)
      box(root,steel,s*1.16,.01,z,.16,.02,.16)
    }
    box(root,steel,0,2.985,z,2.39,.05,.07)
  }
}

// Steps of 1 m between two balustrades, with level stretches at the head
function escalator(root:T.Group,below:T.Group,at:(d:number)=>number) {
  const {slope,flat}=riser, sheetMetal=paint(0x8f9494,.34,.74), rail=paint(0x1b1c1d,.6,.06), groove=paint(0x4a4e50,.5,.6)
  const drop=(d:number)=>-Math.max(0,d-flat)*slope
  box(root,sheetMetal,0,-.01,at(.28),1.04,.02,.56)
  for(let k=0;k<14;k++) box(root,groove,-.46+k*.0707,.0015,at(.4),.018,.004,.3)
  for(let i=0;i<21;i++) {
    const d=.56+.4*(i+.5), y=drop(d-.2), g=d<7.6?root:below
    box(g,groove,0,y-.06,at(d),1,.12,.4)
    for(let k=0;k<9;k++) box(g,sheetMetal,-.44+k*.11,y+.003,at(d),.05,.006,.39)
    for(const s of [-1,1]) box(g,caution,s*.478,y+.004,at(d),.03,.008,.39)
    box(g,caution,0,y+.004,at(d+.18),.94,.008,.026)
  }
  const ends:[T.Group,number,number][]=[[root,-.3,flat],[root,flat,7.6],[below,7.6,9.9]]
  for(const s of [-1,1]) for(const [g,a,b] of ends) {
    const y1=drop(a), y2=drop(b), long=Math.hypot(b-a,y2-y1), pitch=Math.atan2(y2-y1,b-a)*-Math.sign(at(1)-at(0))
    const beam=(mat:T.Material,x:number,y:number,w:number,h:number)=>box(g,mat,s*x,(y1+y2)/2+y,at((a+b)/2),w,h,long+.02,pitch)
    beam(sheetMetal,.56,.16,.05,.3)
    beam(paint(0xb9c0bf,.3,.5),.555,.56,.02,.56)
    beam(sheetMetal,.56,.86,.06,.05)
    beam(rail,.56,.91,.08,.05)
    beam(sheetMetal,.79,-.04,.42,.03)
  }
}

// Tells whoever wants to change platforms to walk on to the other stairs.
function closure({tracks,inner}:Island) {
  const upstairs=tracks[inner].number===2?'3・4':'1・2'
  return label(1024,512,c=>{
    rect(c,'#f6f6ee',0,0,1024,512)
    rect(c,'#fbbd00',0,0,1024,176)
    txt(c,'階段閉鎖中',512,76,104,'#181815',800)
    txt(c,'Stairs closed',512,148,38,'#181815')
    txt(c,upstairs+'番線へは この先の階段から',512,250,62,'#181815',800)
    txt(c,'5・6番線ホームをお通りください',512,334,58,'#181815',800)
    txt(c,'For tracks '+upstairs.replace('・',' & ')+', take the stairs ahead',512,410,38,'#3c3c38')
    txt(c,'and walk across platforms 5 & 6.',512,458,38,'#3c3c38')
  })
}
// Notice on everything else that is shut
export const outOfUse=(ja:string,en:string)=>label(1024,512,c=>{
  rect(c,'#f6f6ee',0,0,1024,512)
  rect(c,'#fbbd00',0,0,1024,176)
  txt(c,ja,512,80,ja.length>8?76:104,'#181815',800)
  txt(c,en,512,148,38,'#181815')
  txt(c,'ご利用いただけません',512,262,74,'#181815',800)
  txt(c,'開いている階段をご利用ください',512,360,54,'#181815',800)
  txt(c,'Please use the stairs that are open.',512,444,40,'#3c3c38')
})

// Stands on the platform between two handrails and keeps clear of both. The
// notice faces whoever comes up to it, looking in the direction `dir`.
export function barrier(root:T.Group,z:number,dir:number,print:T.Material,half=.74) {
  for(const x of [-half,0,half]) {
    rod(root,steel,x,0,z,x,1.25,z,.043,12)
    box(root,oxide,x,.04,z,x?.18:.21,.08,.19)
  }
  for(let j=0;j<=3;j++) rod(root,steel,-half,.163+j*.36,z,half,.163+j*.36,z,.036,12)
  const n=Math.round(half/.125)
  for(let j=1-n;j<n;j++) if(j)rod(root,steel,j*half/n,.14,z,j*half/n,1.22,z,.012,6)
  box(root,black,0,.84,z,1.14,.58,.12)
  const m=new T.Mesh(new T.PlaneGeometry(1.1,.55),print)
  m.position.set(0,.84,z-dir*.064)
  m.rotation.y=dir<0?0:Math.PI
  root.add(m)
}

function ends(root:T.Group,island:Island) {
  const stop=once('no entry',()=>label(512,256,c=>{
    c.fillStyle='#e8e6d9'
    c.fillRect(0,0,512,256)
    c.fillStyle='#b42e17'
    c.fillRect(6,6,500,156)
    c.fillStyle='white'
    c.font='bold 100px "Yu Gothic",sans-serif'
    c.fillText('立入禁止',52,124)
    c.fillStyle='#252525'
    c.font='bold 49px Arial'
    c.fillText('NO ENTRY',123,225)
  }))
  for(const z of limits(island)) {
    // The bars close up where the platform has become narrow.
    const wide=8-pull(island,z), posts=Math.round(wide), bars=Math.round(wide/.125)
    for(let i=0;i<=posts;i++) {
      const x=(i/posts-.5)*8
      rod(root,steel,x,0,z,x,1.25,z,.043,12)
      box(root,oxide,x,.04,z,.21,.08,.19)
    }
    for(let j=0;j<=3;j++) rod(root,steel,-4,.163+j*.36,z,4,.163+j*.36,z,.036,12)
    for(let j=1;j<bars;j++) rod(root,steel,(j/bars-.5)*8,.14,z,(j/bars-.5)*8,1.22,z,.012,6)
    for(const x of wide>7?[-2.5,.5,2.5]:wide>4?[-1.6,1.6]:[0]) {
      const sign=new T.Group()
      sign.position.set(x,0,z)
      sign.userData.rigid=true
      root.add(sign)
      box(sign,stop,0,.858,0,.68,.34,.12)
    }
  }
}

// Debris collects at posts and drainage channels, more rarely on the footway.
function traces(root:T.Group,island:Island) {
  const {seed}=island, [south,north]=limits(island)
  const rnd=random(7530+seed)
  const colors=[0x946336,0xad7e35,0x6d5832,0x978448].map(c=>paint(c,.78,0))
  const leaf=new T.Shape()
  leaf.moveTo(-.03,0)
  leaf.lineTo(-.011,.012)
  leaf.lineTo(.014,.01)
  leaf.lineTo(.045,-.001)
  leaf.lineTo(0,-.013)
  leaf.closePath()
  const geo=new T.ShapeGeometry(leaf)
  for(let i=0;i<(north-south)*2.6;i++) {
    const x=(rnd()<.5?-1:1)*(rnd()<.75?3.47+rnd()*.16:.32+rnd()*2.5)
    const z=south+1+rnd()*(north-south-2)
    if(Math.abs(x)<1.6&&isTaken(island,z,.2))continue
    const m=new T.Mesh(geo,colors[i%4])
    m.rotation.set(-1.54,0,rnd()*tau)
    m.position.set(x,.003,z)
    m.scale.setScalar(.32+rnd()*.95)
    root.add(m)
  }
  const ticket=once('ticket',()=>label(320,170,c=>{
    c.fillStyle='#e2c3a7'
    c.fillRect(0,0,320,170)
    c.fillStyle='#484039'
    c.font='bold 34px sans-serif'
    c.fillText('秋葉原 → 180円',26,71)
    c.font='20px sans-serif'
    c.fillText('当日限り有効   下車前途無効',17,119)
  }))
  for(const [x,z] of seed?[[-.62,-12.34],[1.31,-33.2]]:[[.51,-9.4],[-1.196,-32.4],[2.81,7.8]]) {
    box(root,ticket,x,.002,z,.086,.046,.001,-Math.PI/2,0,-.57)
    ball(root,black,x+.019,.003,z+.002,.0016,.0007,.0016)
  }
}

export function buildDeck(root:T.Group,island:Island) {
  const base=once('deck/base',()=>concrete('concrete_floor',0x747b84,.92,.8))
  const deck=once('deck/floor',()=>concrete('concrete_floor',0xbcd8ff,.68,.6,'floor'))
  deck.userData.tile=3.54
  const edge=once('deck/edge',()=>{
    const m=concrete('concrete_floor_worn_001',0xffffff,1.18,.74,'edge')
    m.color.multiplyScalar(2.35)
    return m
  })
  const [south,north]=island.range
  // Full slabs between the holes, and a strip on either side of each
  const holes=island.pits.map(hole).sort((a,b)=>a[0]-b[0])
  const slab=(x:number,w:number,from:number,to:number)=>{
    const z=(from+to)/2,d=to-from
    box(root,base,x,-.892,z,w,1.754,d)
    paving(root,deck,x?Math.sign(x)*1.985:0,z,x?1.97:5.94,d,3.54)
  }
  holes.forEach(([from,to],i)=>{
    slab(0,8.5,i?holes[i-1][1]:south,from)
    for(const s of [-1,1])slab(s*2.625,3.25,from,to)
  })
  slab(0,8.5,holes[holes.length-1][1],north)
  // The slots of the drain, a metre at a time
  const slots=once('deck/slots',()=>{
    const p:number[]=[],ix:number[]=[]
    for(let j=0;j<16;j++){
      const z=-.5+j/16
      p.push(-.023,0,z-.005,.023,0,z-.005,.023,0,z+.005,-.023,0,z+.005)
      ix.push(j*4,j*4+2,j*4+1,j*4,j*4+3,j*4+2)
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(p,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(p.length/3*2),2))
    g.setIndex(ix)
    g.computeVertexNormals()
    return g
  })
  const middle=(south+north)/2,long=north-south
  for(const s of [-1,1]) {
    paving(root,edge,s*3.61,middle,1.28,long,2.32)
    for(let z=south+12.7;z<north-4;z+=14.6) {
      box(root,oxide,s*2.01,.0008,z,1.91,.001,.013)
    }
    box(root,black,s*3.58,.001,middle,.052,.002,long)
    box(root,paint(0xc47134),s*4.127,.003,middle,.077,.005,long)
    box(root,steel,s*4.22,.002,middle,.047,.005,long)
    for(let z=Math.ceil(south)+.5;z<north-.5;z++) {
      for(const d of [-.017,.017]) box(root,steel,s*3.58+d,.003,z,.009,.007,.998)
      const m=new T.Mesh(slots,oxide)
      m.position.set(s*3.58,.007,z)
      root.add(m)
    }
  }
  tactile(root,island)
  markings(root,island)
  for(const pit of island.pits)stairwell(root,island,pit)
  ends(root,island)
  traces(root,island)
}
