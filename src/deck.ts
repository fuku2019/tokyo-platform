import * as T from 'three'
import { along, climb, bend, doorsAt, hole, isTaken, limits, pull, riser, roofed, roofHeight, stairs, twin, type Island, type Pit, type Side } from './layout'
import { ball, block, box, label, once, paint, panel, random, rod } from './parts'
import { arrow } from './sobuArt'
import { badge, lines, rect, txt } from './stationArt'
import { concrete, paving } from './surface'

const steel=paint(0x999997,.3,.78)
const offwhite=paint(0xdddacb)
const black=paint(0x242728)
const oxide=paint(0x4e463c,.84,.21)
const caution=paint(0xe9b229,.61,.08)
const tau=Math.PI*2

// The openings of one edge and the runs of casings between them
function runs(island:Island,s:Side) {
  const openings=doorsAt(island,s), [south,north]=limits(island)
  const between=[south+.2,...openings.flatMap(({z,half})=>[z-half,z+half]),north-.2]
  return {openings,casings:openings.concat(openings[0]).map((_,i)=>[between[2*i],between[2*i+1]])}
}

// Long bars lead along the platform. In front of each opening they give way to
// two rows of studded blocks.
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
  for(const sign of [-1,1] as Side[]) {
    const {openings,casings}=runs(island,sign)
    for(const [from,to] of casings) {
      if(to-from<.05)continue
      const z=(from+to)/2, long=to-from
      box(root,tileMats[0],3.18*sign,.002,z,.298,.01,long)
      for(let i=0;i<4;i++) box(root,tileMats[4],sign*(3.075+i*.07),.0085,z,.032,.004,long-.02)
    }
    for(const [k,{z,half}] of openings.entries()) {
      const n=Math.round(2*half/.3), step=2*half/n
      for(let i=0;i<n;i++) for(const x of [3.18,3.48]) plate(x*sign,z-half+(i+.5)*step)
      if(k%2)flush()
    }
    if(count)flush()
    // Guidance branches off to the foot of each flight, up and down.
    const heads=[...island.flights.map(f=>[along(f,climb.foot+.6),f.dir]),
      ...island.pits.map(({head,dir})=>[head-dir*.75,dir])]
    // Only a single row crosses the front of the escalators that lead up between walls.
    for(const {foot,dir} of island.risers)for(let i=0;i<4;i++)plate(sign*(.15+.3*i),foot-dir*.9)
    for(const [head,towards] of heads) {
      for(let i=0;i<7;i++) {
        const x=sign*(1.047+.295*i)
        box(root,tileMats[0],x,.002,head,.293,.01,.298)
        for(let j=-2;j<2;j++) box(root,tileMats[4],x,.0075,head+.033+j*.069,.271,.003,.044)
      }
      for(const z of [head,head+towards*.3]) for(let i=0;i<5;i++) {
        // The strip already crosses the outermost of the wider rows.
        const x=.15+.3*i
        if(z===head && x>.9)continue
        plate(sign*x,z)
      }
      flush()
    }
  }
}

// Dark anti-slip mats lie in front of the casings.
function mats(root:T.Group,island:Island) {
  const mat=once('deck/mat',()=>{
    const m=label(64,64,c=>{
      c.fillStyle='#4d5152'
      c.fillRect(0,0,64,64)
      c.fillStyle='#1c1f20'
      c.fillRect(5,20,54,24)
    })
    m.map!.wrapS=m.map!.wrapT=T.RepeatWrapping
    m.roughness=.7
    return m
  })
  // Slots run across the mat, one every 8 cm along it.
  for(const s of [-1,1] as Side[]) for(const [from,to] of runs(island,s).casings) {
    if(to-from<.05)continue
    const plane=new T.PlaneGeometry(.36,to-from), uv=plane.attributes.uv
    for(let i=0;i<uv.count;i++) uv.setY(i,uv.getY(i)*(to-from)/.08)
    const m=new T.Mesh(plane,mat)
    m.rotation.x=-Math.PI/2
    m.position.set(s*3.535,.004,(from+to)/2)
    root.add(m)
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

// A hole in the floor with escalators or stairs leading down. Depths d are
// measured from the head.
function stairwell(root:T.Group,island:Island,pit:Pit) {
  const {head,dir,kind,exit}=pit, mixed=kind==='stairs'
  const at=(d:number)=>head+dir*d
  const ledge=paint(0x9fa4a3,.45,.38)
  const {half}=stairs, {lanes,wide}=twin, side=half+.05
  // The water of 2126 stands just below the platform. The wall only seals
  // the flooded stairs, which hides everything below the slab. The fence of
  // 2026 is gone by then as well.
  const sealed=new T.Group()
  sealed.name='sealed'
  sealed.visible=false
  const below=new T.Group()
  below.name='subway'
  root.add(sealed,below)
  const depth=stairs.floor-.08
  for(const lane of mixed?[lanes[1]]:lanes)escalator(root,below,at,lane)
  // Sheets close the gaps beside and between the balustrades.
  const inner=lanes[1]-wide/2-.05, outer=lanes[1]+wide/2+.05
  for(const [x,w] of mixed?[[(outer+half)/2,half-outer],[inner/2+.03,inner-.06]]:[[-(outer+half)/2,half-outer],[0,2*inner],[(outer+half)/2,half-outer]])
    for(const [group,a,b] of falling(root,below))incline(group,at,sheetMetal,x,.845,a,b,w+.02,.03)
  if(mixed)flight(root,below,at)
  const wall=once('stairs/tiles',()=>label(768,1024,c=>{
    c.fillStyle='#827c71'
    c.fillRect(0,0,768,1024)
    for(let y=0;y<16;y++)for(let x=0;x<6;x++){
      c.fillStyle=[6,7].includes(y)?'#58803a':'#d3cfc1'
      c.fillRect(x*128+1,y*64+1,126,62)
    }
  },.25))
  box(sealed,wall,0,-1.94,at(7.5),2*side,3.8,.25)
  box(sealed,oxide,0,-.676,at(7.274),2*half+.06,.148,.245)
  for(let i=0;i<5;i++) {
    box(sealed,steel,0,-3.448+i*.068,at(7.299),2*half-.04,.027,.16)
  }
  // Lintel where the stairs pass below the slab.
  box(root,oxide,0,-1.7,at(7.59),2*half,.148,.2)
  box(root,paint(0xf3edc6,.5,0,3),0,-1.79,at(7.56),2*half-.2,.05,.115)
  const foot=stairs.foot+(mixed?0:1.9)
  if(!mixed) {
    // Nobody gets far enough down to see more than a tiled wall behind the escalators.
    box(below,wall,0,-3.4,at(foot),2*side,3.6,.1)
    box(below,paint(0x79766c),0,depth,at((8.6+foot)/2),2*side,.1,foot-8.6)
    box(below,ledge,0,-1.78,at((7.68+foot)/2),2*side,.1,foot-7.68)
    box(below,paint(0xf3edc6,.5,0,3),0,-1.86,at(9.7),.12,.05,1.3)
  }
  for(const s of [-1,1]) {
    box(root,ledge,s*side,(.88+depth)/2,at(3.82),.1,.88-depth,7.72)
    box(below,ledge,s*side,(-1.7+depth)/2,at((foot+7.68)/2),.1,-1.7-depth,foot-7.68)
    for(let i=0;i<13;i++) {
      const z=at(.25+.596*i)
      box(root,offwhite,s*(side+.052),.501,z,.026,.815,.586)
      box(root,steel,s*(side+.05),.075,z,.05,.15,.596)
    }
    for(const y of [.87,1.04]) rod(root,steel,s*(side+.02),y,at(-.03),s*(side+.02),y,at(7.69),.044,12)
    for(let i=0;i<6;i++)rod(root,steel,s*(side+.02),.04,at(.03+i*1.52),s*(side+.02),1.04,at(.03+i*1.52),.031)
    block(s*(side+.03),at(3.85),.12,7.95,1.1)
  }
  block(0,at(7.72),2*side+.12,.16,1.1)
  box(root,ledge,0,.49,at(7.72),2*side+.12,1,.12)
  box(root,steel,0,1,at(7.72),2*side+.19,.068,.157)
  barrier(below,at(-.11),dir,mixed?closure(island):once('closed/escalator',()=>outOfUse('エスカレーター点検中','Escalator under inspection')),half-.1)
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
  if(roofed(island,z))for(const s of [-1,1]) rod(root,steel,.42*s,2.9,z,.42*s,roofHeight(island,.42,z),z,.021)
  else {
    // Below the halls the roof is missing. There it stands on a frame of its own.
    for(const s of [-1,1]) {
      box(root,steel,s*(side+.16),1.5,z,.07,3,.07)
      box(root,steel,s*(side+.16),.01,z,.16,.02,.16)
    }
    box(root,steel,0,2.985,z,2*side+.39,.05,.07)
  }
}

// Level at the head, then down at the slope of an escalator. The last part lies
// below the slab.
const falling=(root:T.Group,below:T.Group):[T.Group,number,number][]=>
  [[root,-.03,riser.flat],[root,riser.flat,7.6],[below,7.6,9.9]]
const sunk=(d:number)=>-Math.max(0,d-riser.flat)*riser.slope
function incline(g:T.Group,at:(d:number)=>number,mat:T.Material,x:number,y:number,a:number,b:number,w:number,h:number) {
  const y1=sunk(a), y2=sunk(b)
  box(g,mat,x,(y1+y2)/2+y,at((a+b)/2),w,h,Math.hypot(b-a,y2-y1)+.02,Math.atan2(y2-y1,b-a)*-Math.sign(at(1)-at(0)))
}
const sheetMetal=paint(0x8f9494,.34,.74)

// Steps between two balustrades around x
function escalator(root:T.Group,below:T.Group,at:(d:number)=>number,x:number) {
  const rail=paint(0x1b1c1d,.6,.06), groove=paint(0x4a4e50,.5,.6), {wide}=twin
  const ribs=Math.round(wide/.0707), slats=Math.round(wide/.11)
  box(root,sheetMetal,x,-.01,at(.28),wide+.04,.02,.56)
  for(let k=0;k<ribs;k++) box(root,groove,x+(k-(ribs-1)/2)*.0707,.0015,at(.4),.018,.004,.3)
  for(let i=0;i<23;i++) {
    const d=.56+.4*(i+.5), y=sunk(d-.2), g=d<7.6?root:below
    box(g,groove,x,y-.06,at(d),wide,.12,.4)
    for(let k=0;k<slats;k++) box(g,sheetMetal,x+(k-(slats-1)/2)*.11,y+.003,at(d),.05,.006,.39)
    for(const s of [-1,1]) box(g,caution,x+s*(wide/2-.022),y+.004,at(d),.03,.008,.39)
    box(g,caution,x,y+.004,at(d+.18),wide-.06,.008,.026)
  }
  for(const s of [-1,1]) for(const [g,a,b] of falling(root,below)) {
    const edge=x+s*(wide/2+.06)
    incline(g,at,sheetMetal,edge,.16,a,b,.05,.3)
    incline(g,at,paint(0xb9c0bf,.3,.5),edge,.56,a,b,.02,.56)
    incline(g,at,rail,edge,.91,a,b,.08,.05)
  }
}

// The stairs beside the escalator, with a wall between them that falls with the steps
function flight(root:T.Group,below:T.Group,at:(d:number)=>number) {
  const {half,rise,tread,steps,foot,floor}=stairs, x=-half/2
  for(let i=0;i<steps;i++) {
    const g=i<24?root:below
    const y=-rise*(i+1), d=tread*(i+.5)
    box(g,paint(0x79766c),x,y-.097,at(d),half,.194,.304)
    box(g,steel,x,y,at(d+.125),half-.01,.009,.048)
    box(g,caution,x,y+.004,at(d+.08),half-.01,.008,.033)
    box(g,black,x,y+.003,at(d+.044),half-.01,.006,.031)
  }
  // Height of the handrail over a depth
  const line=(d:number)=>.91-Math.max(0,d+.2)*rise/tread
  const wall=paint(0x9fa4a3,.45,.38), cap=.1
  for(const [g,a,b] of [[root,-.03,7.4],[below,7.4,foot]] as [T.Group,number,number][]) {
    const low=Math.max(floor,-Math.max(0,b)*rise/tread-.3)
    panel(g,wall,[[at(a),line(a)+cap],[at(b),line(b)+cap],[at(b),low],[at(a),Math.min(-.02,low+(b-a)*rise/tread)]],.03,.06,'x')
    for(const s of [-half+.12,-.12])rod(g,steel,s,line(a),at(a),s,line(b),at(b),.035,14)
  }
  for(let i=0;i<7;i++) {
    const d=.03+i*1.52, y=line(d), g=i<5?root:below
    for(const [s,to] of [[-half+.12,-half+.01],[-.12,.01]]) {
      rod(g,steel,s,y,at(d),s,y-.104,at(d),.018)
      rod(g,steel,s,y-.104,at(d),to,y-.104,at(d),.018)
    }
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
  rect(c,'#deded6',0,0,1024,512)
  rect(c,'#e9ad00',0,0,1024,176)
  txt(c,ja,512,80,ja.length>8?76:104,'#181815',800)
  txt(c,en,512,148,38,'#181815')
  txt(c,'ご利用いただけません',512,262,74,'#181815',800)
  txt(c,'開いている階段をご利用ください',512,360,54,'#181815',800)
  txt(c,'Please use the stairs that are open.',512,444,40,'#3c3c38')
})

// Stands on the platform between two handrails and keeps clear of both. The
// notice faces whoever comes up to it, looking in the direction `dir`.
export function barrier(root:T.Group,z:number,dir:number,print:T.Material,half=.74,y=.84) {
  for(const x of [-half,0,half]) {
    rod(root,steel,x,0,z,x,1.25,z,.043,12)
    box(root,oxide,x,.04,z,x?.18:.21,.08,.19)
  }
  for(let j=0;j<=3;j++) rod(root,steel,-half,.163+j*.36,z,half,.163+j*.36,z,.036,12)
  const n=Math.round(half/.125)
  for(let j=1-n;j<n;j++) if(j)rod(root,steel,j*half/n,.14,z,j*half/n,1.22,z,.012,6)
  box(root,black,0,y,z,1.14,.58,.12)
  const m=new T.Mesh(new T.PlaneGeometry(1.1,.55),print)
  m.position.set(0,y,z-dir*.064)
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
    // None of them stand in the room at the end.
    const room=island.rooms.find(({from,to})=>z>from&&z<to), middle=bend(island.x,z)
    const inside=(x:number)=>room&&Math.abs(bend(island.x+x,z)-middle)<room.half+.05
    for(let i=0;i<=posts;i++) {
      const x=(i/posts-.5)*8
      if(inside(x))continue
      rod(root,steel,x,0,z,x,1.25,z,.043,12)
      box(root,oxide,x,.04,z,.21,.08,.19)
    }
    for(let j=0;j<=3;j++) rod(root,steel,-4,.163+j*.36,z,4,.163+j*.36,z,.036,12)
    for(let j=1;j<bars;j++) if(!inside((j/bars-.5)*8)) rod(root,steel,(j/bars-.5)*8,.14,z,(j/bars-.5)*8,1.22,z,.012,6)
    // The signs hang beside the room.
    const clear=room?(room.half+.42)*8/wide:0
    for(const x of room?[-clear,clear]:wide>7?[-2.5,.5,2.5]:wide>4?[-1.6,1.6]:[0]) {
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
    if(Math.abs(x)<1.7&&isTaken(island,z,.2))continue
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

// Glazed tiles: the joints, their gloss and their tones come from the material.
export const deckTiles=(kind:'floor'|'edge')=>once('deck/tiles/'+kind,()=>{
  const m=new T.MeshStandardMaterial({color:0xb4b7b6,roughness:.2})
  m.userData.finish=kind
  return m
})

export function buildDeck(root:T.Group,island:Island) {
  const base=once('deck/base',()=>concrete('concrete_floor',0x747b84,.92,.8))
  // Glazed tiles: the joints, their gloss and their tones come from the material.
  const deck=deckTiles('floor'), edge=deckTiles('edge')
  const [south,north]=island.range
  // Full slabs between the holes, and a strip on either side of each
  const holes=island.pits.map(hole).sort((a,b)=>a[0]-b[0])
  const rim=stairs.half+.05
  const slab=(x:number,w:number,from:number,to:number)=>{
    const z=(from+to)/2,d=to-from
    box(root,base,x,-.892,z,w,1.754,d)
    paving(root,deck,x?Math.sign(x)*(rim+2.97)/2:0,z,x?2.97-rim:5.94,d,3.54)
  }
  holes.forEach(([from,to],i)=>{
    slab(0,8.5,i?holes[i-1][1]:south,from)
    for(const s of [-1,1])slab(s*(rim+4.25)/2,4.25-rim,from,to)
  })
  slab(0,8.5,holes[holes.length-1][1],north)
  const middle=(south+north)/2,long=north-south
  for(const s of [-1,1]) {
    paving(root,edge,s*3.61,middle,1.28,long,3.54)
    for(let z=south+12.7;z<north-4;z+=14.6) {
      box(root,oxide,s*2.01,.0008,z,1.91,.001,.013)
    }
    box(root,paint(0xc47134),s*4.127,.003,middle,.077,.005,long)
    box(root,steel,s*4.22,.002,middle,.047,.005,long)
  }
  tactile(root,island)
  mats(root,island)
  for(const pit of island.pits)stairwell(root,island,pit)
  ends(root,island)
  traces(root,island)
}
