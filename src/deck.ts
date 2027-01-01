import * as T from 'three'
import { across, climb, sobu, stairs, type Island } from './layout'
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

function tactile(root:T.Group,seed:number) {
  const rnd=random(121+seed)
  const tileMats=[0xe0ab26,0xd19a1b,0xdaa418,0xe6af25,0xeab334].map(c=>paint(c,.5,.08))
  const stud=new T.CylinderGeometry(.0105,.013,.0055,10)
  const surface=paint(0xf7be36,.41,.12)
  // A single 108 m bounding sphere kept every stud on both edges in view.
  // Short independent rows allow regular frustum culling in all three views.
  const row=()=>new T.InstancedMesh(stud,surface,40*25)
  let studs=row()
  let count=0
  const flush=()=>{
    studs.count=count
    studs.userData.studs=true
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
  for(const sign of [-1,1]) {
    for(let i=0;i<360;i++) {
      const z=-53.85+i*.3
      plate(3.18*sign,z)
      box(root,tileMats[i%4],2.997*sign,.002,z,.062,.01,.298)
      box(root,tileMats[i%4],2.992*sign,.009,z,.028,.005,.278)
    }
    // Guidance branches off to the foot of each flight, up and down.
    const foot=climb.foot+.6
    for(const [head,towards,half] of [[stairs.head+.75,-1,3],[sobu.z-foot,1,5],[sobu.z+foot,-1,5]]) {
      for(let i=0;i<7;i++) {
        const x=sign*(1.047+.295*i)
        box(root,tileMats[0],x,.002,head,.293,.01,.298)
        for(let j=-2;j<2;j++) box(root,tileMats[4],x,.009,head+.033+j*.069,.271,.005,.034)
      }
      for(const z of [head,head+towards*.3]) for(let i=0;i<half;i++) {
        // The strip already crosses the outermost of the wider rows.
        const x=.15+.3*i
        if(z===head && x>.9)continue
        plate(sign*x,z)
      }
    }
    flush()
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

function markings(root:T.Group) {
  const {mark,arrow}=once('boarding',boarding)
  for(const s of [-1,1]) {
    for(let z=-50;z<=50;z+=5) {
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

function stairwell(root:T.Group,island:Island) {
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
  const {head}=stairs
  for(let i=0;i<stairs.steps;i++) {
    const g=i<24?root:below
    const y=-stairs.rise*(i+1), z=stairs.head-stairs.tread*(i+.5)
    box(g,paint(0x79766c),0,y-.097,z,2,.194,.304)
    box(g,steel,0,y,z-.125,1.994,.009,.048)
    box(g,caution,0,y+.004,z-.08,1.994,.008,.033)
    box(g,black,0,y+.003,z-.044,1.994,.006,.031)
  }
  const wall=once('stairs/tiles',()=>label(512,1024,c=>{
    c.fillStyle='#827c71'
    c.fillRect(0,0,512,1024)
    for(let y=0;y<16;y++)for(let x=0;x<4;x++){
      c.fillStyle=[6,7].includes(y)?'#58803a':'#d3cfc1'
      c.fillRect(x*128+1,y*64+1,126,62)
    }
  },.25))
  box(sealed,wall,0,-1.94,head-7.5,2,3.8,.25)
  box(sealed,oxide,0,-.676,head-7.274,1.99,.148,.245)
  for(let i=0;i<5;i++) {
    box(sealed,steel,0,-3.448+i*.068,head-7.299,1.91,.027,.16)
  }
  // Lintel where the stairs pass below the slab.
  box(root,oxide,0,-1.7,head-7.59,1.9,.148,.2)
  box(root,paint(0xf3edc6,.5,0,3),0,-1.79,head-7.56,1.7,.05,.115)
  const depth=stairs.floor-.08
  for(const s of [-1,1]) {
    box(root,ledge,s*1,(.88+depth)/2,head-3.82,.1,.88-depth,7.72)
    box(below,ledge,s*1,(-1.7+depth)/2,(stairs.foot+head-7.68)/2,.1,-1.7-depth,head-7.68-stairs.foot)
    for(let i=0;i<13;i++) {
      const z=head-.25-.596*i
      box(root,offwhite,s*1.052,.501,z,.026,.815,.586)
      box(root,steel,s*1.05,.075,z,.05,.15,.596)
    }
    for(const y of [.87,1.04]) rod(root,steel,s*1.02,y,head+.03,s*1.02,y,head-7.69,.044,12)
    rod(root,steel,s*.852,.91,head+.2,s*.852,-2.95,head-7.3,.035,14)
    rod(below,steel,s*.852,-2.95,head-7.3,s*.852,.91+(stairs.foot-head-.2)*.5147,stairs.foot,.035,14)
    rod(root,steel,s*.852,.91,head+.2,s*1.022,.91,head+.004,.035,14)
    for(let i=0;i<7;i++) {
      const z=head-.03-i*1.52
      if(i<6)rod(root,steel,s*1.02,.04,z,s*1.02,1.04,z,.031)
      const y=.91+(z-head-.2)*.5147
      rod(i<5?root:below,steel,s*.852,y,z,s*.852,y-.104,z,.018)
      rod(i<5?root:below,steel,s*.852,y-.104,z,s*.977,y-.104,z,.018)
    }
    block(s*1.03,head-3.85,.12,7.95,1.1)
  }
  block(0,head-7.72,2.12,.16,1.1)
  box(root,ledge,0,.49,head-7.72,2.12,1,.12)
  box(root,steel,0,1,head-7.72,2.19,.068,.157)
  barrier(below,island)
  const exit=wayfinding(island,'down')
  box(root,black,0,2.68,head+.21,2.1,.55,.16)
  box(root,exit,0,2.68,head+.299,2.05,.515,.012)
  box(root,wayfinding(island,'back'),0,2.68,head+.121,2.05,.515,.012,0,Math.PI)
  box(root,exit,0,-.95,head-7.64,1.821,.466,.067)
  for(const s of [-1,1]) rod(root,steel,.42*s,2.9,head+.21,.42*s,4.36,head+.21,.021)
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

// Stands on the platform between the two handrails and keeps clear of both.
function barrier(root:T.Group,island:Island) {
  const z=stairs.head+.11
  for(const x of [-.74,0,.74]) {
    rod(root,steel,x,0,z,x,1.25,z,.043,12)
    box(root,oxide,x,.04,z,x?.18:.21,.08,.19)
  }
  for(let j=0;j<=3;j++) rod(root,steel,-.74,.163+j*.36,z,.74,.163+j*.36,z,.036,12)
  for(let j=-5;j<=5;j++) if(j)rod(root,steel,j*.125,.14,z,j*.125,1.22,z,.012,6)
  box(root,black,0,.84,z,1.14,.58,.12)
  box(root,closure(island),0,.84,z+.069,1.1,.55,.012)
}

function ends(root:T.Group) {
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
  for(const s of [-1,1]) {
    const z=s*53.72
    for(let i=-4;i<=4;i++) {
      rod(root,steel,i,0,z,i,1.25,z,.043,12)
      box(root,oxide,i,.04,z,.21,.08,.19)
    }
    for(let j=0;j<=3;j++) rod(root,steel,-4,.163+j*.36,z,4,.163+j*.36,z,.036,12)
    for(let j=-31;j<=31;j++) rod(root,steel,j*.125,.14,z,j*.125,1.22,z,.012,6)
    for(const x of [-2.5,.5,2.5]) box(root,stop,x,.858,z,.68,.34,.12)
  }
}

// The middle of the platform taken up by stairs, up or down.
const covered=(z:number)=>(across(z)>sobu.lane-.2 && across(z)<climb.foot+.2) ||
  (z>stairs.opening-.2 && z<stairs.top)

// Debris collects at posts and drainage channels, more rarely on the footway.
function traces(root:T.Group,seed:number) {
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
  for(let i=0;i<285;i++) {
    const x=(rnd()<.5?-1:1)*(rnd()<.75?3.47+rnd()*.16:.32+rnd()*2.5)
    const z=rnd()*105-52
    if(Math.abs(x)<1.6&&covered(z))continue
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
  const edge=once('deck/edge',()=>{
    const m=concrete('concrete_floor_worn_001',0xffffff,1.18,.74,'edge')
    m.color.multiplyScalar(2.35)
    return m
  })
  const {head}=stairs
  const slabs=[[0,8.5,(head-61.68)/2,head+46.32],[0,8.5,(head+54)/2,54-head],
    [2.625,3.25,head-3.84,7.68],[-2.625,3.25,head-3.84,7.68]]
  for(const [x,w,z,d] of slabs) {
    box(root,base,x,-.892,z,w,1.754,d)
    const side=Math.sign(x)
    paving(root,deck,x?side*1.985:0,z,x?1.97:5.94,d,3.54)
  }
  for(const s of [-1,1]) {
    paving(root,edge,s*3.61,0,1.28,108,2.32)
    for(const z of [-41.25,-28,-11.97,3.8,18.01,33.4,49]) {
      box(root,oxide,s*2.01,.0008,z,1.91,.001,.013)
    }
    box(root,black,s*3.58,.001,0,.052,.002,108)
    box(root,paint(0xc47134),s*4.127,.003,0,.077,.005,108)
    box(root,steel,s*4.22,.002,0,.047,.005,108)
    for(let i=-53;i<54;i++) {
      for(const d of [-.017,.017]) box(root,steel,s*3.58+d,.003,i+.5,.009,.007,.998)
      for(let j=0;j<16;j++) box(root,oxide,s*3.58,.004,i+j/16,.046,.006,.01)
    }
  }
  tactile(root,island.seed)
  markings(root)
  stairwell(root,island)
  ends(root)
  traces(root,island.seed)
}
