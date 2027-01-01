import * as T from 'three'
import { islands, railNorth, railSouth, trackX, type Line, type Side } from './layout'
import { box, label, once, paint, panel, random, rod, signFaceDepth, slab } from './parts'
import { group, lines, rect, sheet, txt, type Page } from './stationArt'
import {
  bays, bodyEnd, cabEnd, carFloor, consists, cooling, crease, crewDoor, crewWindow, crown, doorway, facePlate, faces, Facets,
  flank, front, gutter, half, header, hood, leaf, leafPane, lean, mirrored, rail, roofline, section, shoulder, sill, skin, surround, sweep,
  windowPanel, windowRim, type Cab, type Pane,
} from './carbody'
import { batchScene } from './batch'
import { compressCanvases } from './compress'
import { lightMaterials } from './materials'
import { trains, trainSpeed } from './daylight'

const silver=paint(0xc1c4c1,.39,.57)
const bright=paint(0xd9dcd9,.24,.7)
const roofing=paint(0xa9aca8,.58,.3)
const cooler=paint(0xb9bbb5,.5,.35)
const shade=paint(0x7e8584,.42,.7)
const rubber=paint(0x1b2122,.49,.2)
const dark=paint(0x37312c,.62,.4)
const apron=paint(0xc6cac9,.45,.25)
// Brake dust has turned everything below the floor a greyish brown.
const gear=paint(0x4c443d,.74,.25)
const wheel=paint(0x453b33,.62,.4)
// The cars are lit inside all day, which the probes of the station do not know.
const lining=paint(0xe6e6de,.55,.05,.42)
const flooring=paint(0x8d9190,.7,.05,.16)
const doorstep=paint(0xd8b83c,.6,.05)
const insulator=paint(0xe9e6da,.3,.05)
const copper=paint(0x74503a,.6,.35)
const enamel=paint(0xefeee6,.3,.12)
const tube=paint(0xfff6df,.46,.07,1.67)
const head=paint(0xfff1d6,.2,.2,6.3)
const tail=paint(0xd8200c,.2,.2,3)
const glass=new T.MeshStandardMaterial({
  color:0x1b3634,roughness:.1,metalness:.3,transparent:true,opacity:.52,depthWrite:false
})

// The ring line has green doors and no waistband. The Keihin-Tōhoku cars keep
// the traditional sky-blue bands. Its even train numbers run north.
const liveries={
  yamanote:{
    color:'#86c232',tint:paint(0x86c232,.36,.1),seats:paint(0x6f8f4e,.8,0,.2),strap:paint(0x9db84a,.5,0),
    even:'1720G',odd:'1721G',service:'山手線',destination:['上野・池袋','Ueno &','Ikebukuro','東京・品川','Tōkyō &','Shinagawa'],
  },
  keihin:{
    color:'#1a9fd9',tint:paint(0x1a9fd9,.36,.1),seats:paint(0x35587d,.8,0,.2),strap:paint(0x26282a,.5,0),
    even:'1652A',odd:'1653A',service:'各駅停車',destination:['大　宮','Ōmiya','','大　船','Ōfuna',''],
  },
}

// Halftone dots. amount(x,y) returns the coverage of a cell from 0 to 1.
function halftone(c:Page,color:string,w:number,h:number,cell:number,amount:(x:number,y:number)=>number) {
  c.fillStyle=color
  for(let j=0;j<=h/cell;j++)for(let i=0;i<=w/cell;i++) {
    const x=(i+(j%2)*.5)*cell,y=j*cell
    const r=Math.sqrt(Math.max(0,Math.min(1,amount(x,y))))*cell*.72
    if(r<.5)continue
    c.beginPath()
    c.arc(x,y,r,0,Math.PI*2)
    c.fill()
  }
}

function steelwork(c:Page,w:number,h:number,seed:number) {
  rect(c,'#c1c4c1',0,0,w,h)
  const rand=random(seed)
  for(let i=0;i<w*h/90;i++)rect(c,i%2?'#ffffff0c':'#2026260a',rand()*w,rand()*h,20+rand()*60,.8)
}

// The dark grid between the diodes of a display
function diodes(c:Page,w:number,h:number) {
  for(let i=0;i<w;i+=4)rect(c,'#04030224',i,0,1,h)
  for(let i=0;i<h;i+=4)rect(c,'#0403021c',0,i,w,1)
}

const decal=(m:T.MeshStandardMaterial,extra:T.MeshStandardMaterialParameters={})=>{
  m.setValues({...signFaceDepth,...extra})
  return m
}

// Pages for the parts that look the same in either direction
function pages(line:Line) {
  const {color}=liveries[line]
  const green=line==='yamanote'
  // A pair of door leaves, 1.29 m wide. The green breaks up into dots at the
  // outer edges. The blue band runs on across the doors.
  const doors=label(516,736,c=>{
    steelwork(c,516,736,731)
    if(green){
      rect(c,color,34,0,448,736)
      halftone(c,color,516,736,8,x=>1.1-(x<258?34-x:x-482)/32)
    }else rect(c,color,0,736*(1-.66/doorway.h),516,736*.36/doorway.h)
  })
  doors.setValues({roughness:.38,metalness:.35})
  const above=label(568,132,c=>{
    steelwork(c,568,132,417)
    rect(c,color,56,0,456,132)
    halftone(c,color,568,132,8,x=>1.1-(x<284?56-x:x-512)/52)
  })
  above.setValues({roughness:.38,metalness:.35})
  const notice=decal(label(128,104,c=>{
    rect(c,'#a9dcae',0,0,128,104,6)
    txt(c,'かけこみ乗車は危険です',64,14,10.5,'#1d3b2b')
    for(const x of [34,68])rect(c,'#1d3b2b',x,26,26,64,3)
    for(const x of [38,72])rect(c,'#a9dcae',x,31,18,26,2)
    c.lineWidth=6
    c.strokeStyle='#1d3b2b'
    c.beginPath()
    c.arc(104,36,7,0,Math.PI*2)
    c.moveTo(102,46)
    c.lineTo(98,66)
    c.lineTo(112,88)
    c.moveTo(98,66)
    c.lineTo(86,88)
    c.stroke()
  }))
  const caution=decal(label(88,84,c=>{
    rect(c,'#f4f4ee',0,0,88,84,5)
    txt(c,'ドアにご注意',44,16,12,'#c12d22')
    rect(c,'#c12d22',10,28,68,3)
    for(let i=0;i<4;i++)rect(c,'#59605f',12,40+i*10,i%2?46:62,4)
  }))
  const access=decal(label(200,96,c=>{
    for(const x of [0,104])rect(c,'#2795d4',x,0,96,96,12)
    c.strokeStyle='#fff'
    c.fillStyle='#fff'
    c.lineWidth=7
    c.lineCap='round'
    // A pushchair with its owner, and a wheelchair
    for(const [x,y,r] of [[66,18,8],[148,18,8]]){
      c.beginPath()
      c.arc(x,y,r,0,Math.PI*2)
      c.fill()
    }
    c.beginPath()
    for(const p of [[66,32,66,56],[66,56,76,82],[66,56,56,82],[64,38,42,50],[42,50,22,50],[22,50,24,68],[24,68,44,68],[44,68,42,50]]){
      c.moveTo(p[0],p[1])
      c.lineTo(p[2],p[3])
    }
    c.moveTo(148,32)
    c.lineTo(148,54)
    c.lineTo(168,54)
    c.lineTo(178,78)
    c.moveTo(148,42)
    c.lineTo(164,42)
    c.stroke()
    c.beginPath()
    c.arc(148,62,20,-.2,Math.PI*1.3)
    c.stroke()
  }))
  // Louvres along the lower edges of the air conditioner and grilles above
  const vents=label(1024,512,c=>{
    rect(c,'#b9bbb5',0,0,1024,512)
    const slots=(x:number,y:number,w:number,rows:number)=>{
      for(let j=0;j<rows;j++)for(let i=0;i<w/16;i++)rect(c,'#22262a',x+i*16+(j%2)*7,y+j*9,11,5,2)
    }
    for(const y of [22,466])for(const [x,w] of [[24,90],[134,156],[312,156],[500,60],[914,70]])slots(x,y,w,3)
    for(const x of [470,1000])rect(c,'#7f827c',x,0,3,512)
    for(const y of [64,446])rect(c,'#7f827c',0,y,1024,3)
    for(let i=0;i<5;i++)for(let j=0;j<26;j++)rect(c,'#2b2f31',22+i*88,98+j*12.4,74,6.5)
    for(const x of [610,820]){
      c.fillStyle='#2b2f31'
      c.beginPath()
      c.arc(x+30,256,86,0,Math.PI*2)
      c.fill()
      for(let k=1;k<8;k++){
        c.strokeStyle='#8c908b'
        c.lineWidth=3
        c.beginPath()
        c.arc(x+30,256,k*11,0,Math.PI*2)
        c.stroke()
      }
    }
  })
  vents.setValues({roughness:.5,metalness:.3})
  const lids=label(256,96,c=>{
    rect(c,'#4a4b49',0,0,256,96)
    for(let i=0;i<4;i++){
      rect(c,'#2c2d2c',i*64,0,3,96)
      rect(c,'#5d5e5b',i*64+6,5,54,86,3)
      rect(c,'#4a4b49',i*64+8,7,50,82,3)
      for(const x of [16,44])rect(c,'#26282a',i*64+x,38,5,22,2)
    }
    rect(c,'#d8d6c8',150,66,20,12)
  })
  const grille=label(256,96,c=>{
    rect(c,'#4a4b49',0,0,256,96)
    for(const x of [18,140]){
      rect(c,'#8a918f',x,12,98,72)
      rect(c,'#1c1f21',x+7,18,84,60)
      for(let i=1;i<12;i++)rect(c,'#69706e',x+7+i*7,18,1.5,60)
      for(let i=1;i<8;i++)rect(c,'#69706e',x+7,18+i*7.5,84,1.5)
    }
  })
  for(const m of [lids,grille])m.setValues({roughness:.74,metalness:.25})
  // Advertising and information screens inside
  const screen=label(480,96,c=>{
    rect(c,'#101416',0,0,480,96)
    const pictures=[['#f3efe2','#cf4b36','のんびり、海へ。'],['#17455e','#e8f3f4','つぎの休みは山へ'],['#fff','#3f7f1f','次は 神田']]
    pictures.slice(green?0:1).forEach(([back,front,words],i,{length})=>{
      const w=480/length
      rect(c,back,i*w+5,6,w-10,84)
      txt(c,words,(i+.5)*w,38,w/9.5,front)
      rect(c,front,i*w+22,64,w-44,8)
    })
  },1.1)
  const priority=decal(label(256,120,c=>{
    rect(c,'#fffaf2',0,0,256,120)
    rect(c,'#2c576d',0,0,256,52)
    txt(c,'優先席',128,28,40,'#fffaf2')
    txt(c,'Priority Seats',128,78,28)
    rect(c,'#2c576d',20,100,216,8)
  }))
  return {doors,above,notice,caution,access,vents,lids,grille,screen,priority}
}
type Pages=ReturnType<typeof pages>

const add=(parent:T.Object3D,geometry:T.BufferGeometry,mat:T.Material,x=0,y=0,z=0,ry=0)=>{
  const m=new T.Mesh(geometry,mat)
  m.position.set(x,y,z)
  m.rotation.y=ry
  parent.add(m)
  return m
}

// A window with its frame, glass and, on the wide ones, the sliding pane
function pane(side:T.Group,x:number,p:Pane,frame:T.Material) {
  const y=(p.low+p.high)/2,h=p.high-p.low
  add(side,windowRim(p),frame,x,y)
  sheet(side,glass,x,y,-.023,p.w+.02,h+.02)
  if(p.w<1.5)return
  box(side,gear,x-.29,y,-.014,.06,h,.034)
}

function doors(side:T.Group,x:number,line:Line,art:Pages) {
  add(side,surround(),bright,x,0)
  for(const d of [-1,1]) {
    add(side,leaf(d),art.doors,x,0,-.045)
    add(side,leaf(d,true),lining,x,0,-.085)
    const px=x+leafPane.x*d,y=(leafPane.low+leafPane.high)/2
    const w=leafPane.w,h=leafPane.high-leafPane.low
    sheet(side,glass,px,y,-.06,w+.02,h+.02)
    // Rubber around the glass
    for(const s of [-1,1]){
      box(side,rubber,px+s*w/2,y,-.052,.018,h+.018,.044)
      box(side,rubber,px,y+s*h/2,-.052,w-.018,.018,.044)
    }
    sheet(side,art.notice,px+.01,1.41,-.038,.2,.162)
  }
  sheet(side,art.caution,x-leafPane.x,.93,-.038,.14,.134)
  skin(side,rubber,x,.03,.015,crease,-.036)
  skin(side,rubber,x,.03,crease,doorway.h,-.036)
  box(side,shade,x+(line==='yamanote'?-.06:.07),.15,-.075,.034,.1,.02)
  // The sill, and the yellow floor inside the door
  box(side,shade,x,sill/2+.004,lean(sill/2)-.012,doorway.w,.13,.05)
  box(side,doorstep,x,.002,-.27,1.26,.012,.3)
  if(line==='yamanote')skin(side,art.above,x,doorway.w,header,gutter)
}

// The steel of one side between the doors, in horizontal strips. The blue
// bands replace the steel, so that nothing lies on top of it.
function walls(side:T.Group,s:number,cab:Cab,line:Line,art:Pages,plan:Cab) {
  const {tint}=liveries[line]
  const {doors:gates,windows}=bays(plan)
  const at=(u:number)=>-s*u
  const north=cab===1?cabEnd:bodyEnd,south=cab===-1?-cabEnd:-bodyEnd
  const strips:[T.Material,number,number][]=line==='keihin'
    ?[[silver,sill,.3],[tint,.3,.66],[silver,.66,crease]]:[[silver,sill,crease]]
  const eaves:[T.Material,number,number][]=line==='keihin'
    ?[[silver,header,1.93],[tint,1.93,2.14],[silver,2.14,gutter]]:[[silver,header,gutter]]
  const plain=(a:number,b:number,rows:typeof strips)=>{
    for(const [mat,low,high] of rows)skin(side,mat,at((a+b)/2),b-a,low,high)
  }
  const edges=[south,...gates.flatMap(u=>[u-doorway.w/2,u+doorway.w/2]).sort((a,b)=>a-b),north]
  for(let i=0;i<edges.length;i+=2) {
    const spans=[[edges[i],edges[i+1]]]
    const crew=cab!==0&&i===(cab===1?edges.length-2:0)
    if(crew){
      const [a,b]=[crewDoor.x-crewDoor.w/2,crewDoor.x+crewDoor.w/2].map(u=>u*cab).sort((p,q)=>p-q)
      spans.splice(0,1,[edges[i],a],[b,edges[i+1]])
    }
    for(const [a,b] of spans) {
      const u=(a+b)/2,w=b-a
      const beside=crew&&Math.abs(u)>crewDoor.x
      const found=beside?{u:cab*(crewDoor.x+crewDoor.w/2+.13+crewWindow.w/2),pane:crewWindow}
        :windows.find(o=>o.u>a&&o.u<b)
      plain(a,b,strips)
      if(!found)skin(side,silver,at(u),w,crease,header)
      else{
        const dx=at(found.u)-at(u)
        add(side,windowPanel(w,dx,found.pane),silver,at(u),crease)
        add(side,windowPanel(w,-dx,found.pane),lining,at(u),crease,-.095,Math.PI)
        pane(side,at(found.u),found.pane,rubber)
      }
      // The lining below the windows
      if(!crew||found)sheet(side,lining,at(u),crease/2,-.12,w,crease,Math.PI)
    }
    if(line==='yamanote')plain(edges[i],edges[i+1],eaves)
    if(crew)crewEntrance(side,at(crewDoor.x*cab),line,strips)
  }
  if(line==='keihin')plain(south,north,eaves)
  const mid=(south+north)/2,long=north-south
  sheet(side,lining,at(mid),(header+2.2)/2,-.105,long,2.2-header,Math.PI)
  box(side,roofing,at(mid),gutter,-.03,long,.03,.03)
  box(side,shade,at(mid),sill-.035,-.12,long,.07,.09)
  for(const u of gates)doors(side,at(u),line,art)
  return at
}

function crewEntrance(side:T.Group,x:number,line:Line,strips:[T.Material,number,number][]) {
  const {w,pane:p}=crewDoor
  for(const [mat,low,high] of strips)if(high>.02)skin(side,mat,x,w-.1,Math.max(low,.02),high,-.04)
  add(side,windowPanel(w-.1,0,p),silver,x,crease,-.04)
  add(side,windowRim(p),rubber,x,(p.low+p.high)/2,-.04)
  sheet(side,glass,x,(p.low+p.high)/2,-.063,p.w+.02,p.high-p.low+.02)
  for(const d of [-1,1]) {
    skin(side,shade,x+d*(w/2-.025),.05,sill,crease,-.004)
    skin(side,shade,x+d*(w/2-.025),.05,crease,header,-.004)
    rod(side,bright,x+d*(w/2-.03),.18,lean(.18)+.022,x+d*(w/2-.03),1.36,.03,.012,6)
    box(side,rubber,x+d*(w/2-.057),.94,-.03,.014,1.84,.03)
  }
  skin(side,shade,x,w-.1,sill,.02,-.01)
  box(side,line==='yamanote'?bright:shade,x-.21,.73,-.02,.13,.03,.03)
}

// Benches, partitions, racks, straps and screens behind one side
function furniture(side:T.Group,s:number,line:Line,art:Pages,plan:Cab) {
  const {seats,strap}=liveries[line]
  const {windows}=bays(plan)
  for(const {u,pane:p} of windows) {
    // The benches at the ends stop short of the wall
    const short=p.w<1.5,end=short&&Math.abs(u)>8
    const x=-s*(end?Math.sign(u)*9.07:u),w=short?1.13:3.06
    box(side,seats,x,.4,-.4,w,.11,.5)
    box(side,seats,x,.63,-.19,w,.4,.12,.12)
    box(side,shade,x,.2,-.33,w,.28,.3)
    for(const d of [-1,1]) {
      const px=x+d*(w/2+.02)
      if(end&&d*-s===Math.sign(u))continue
      box(side,lining,px,.66,-.36,.035,.62,.5)
      box(side,rubber,px,1.16,-.36,.012,.38,.46)
      rod(side,bright,px,.1,-.62,px,2.18,-.62,.016,6)
    }
    rod(side,bright,x-w/2,1.76,-.36,x+w/2,1.76,-.36,.012,5)
    box(side,shade,x,1.75,-.24,w,.016,.24)
    rod(side,bright,x-w/2,1.9,-.66,x+w/2,1.9,-.66,.014,5)
    const n=short?3:7
    for(let j=0;j<n;j++)add(side,once('train/strap',hanger),strap,x+(j-(n-1)/2)*w/(n+.2),1.9,-.66)
    if(short)sheet(side,art.priority,x,1.98,-.112,.5,.18,Math.PI)
    else sheet(side,art.screen,x,2.0,-.115,line==='yamanote'?1.5:1,.24,Math.PI)
  }
}

// A strap with a triangular grip, seen from both sides
function hanger() {
  const f=new Facets()
  const bar=(x1:number,y1:number,x2:number,y2:number,w:number)=>{
    const l=Math.hypot(x2-x1,y2-y1),nx=-(y2-y1)/l*w/2,ny=(x2-x1)/l*w/2
    const [a,b,c,d]=[[x1-nx,y1-ny,0],[x2-nx,y2-ny,0],[x2+nx,y2+ny,0],[x1+nx,y1+ny,0]] as [number,number,number][]
    f.quad(a,b,c,d).quad(d,c,b,a)
  }
  bar(0,0,0,-.2,.03)
  bar(0,-.19,-.075,-.33,.022)
  bar(0,-.19,.075,-.33,.022)
  bar(-.08,-.33,.08,-.33,.024)
  return f.geometry()
}

// Side frames, wheels and air springs. Wheels are 86 cm across.
function bogie(g:T.Group,u:number) {
  const axle=rail+.43
  for(const s of [-1,1]) {
    const x=s*.99
    panel(g,gear,[[-1.5,.06],[-1.28,.2],[-.8,.2],[-.52,.33],[.52,.33],[.8,.2],[1.28,.2],[1.5,.06],
      [1.42,-.12],[.86,-.12],[.56,.08],[-.56,.08],[-.86,-.12],[-1.42,-.12]].map(([z,y])=>[u+z,axle+y]),x,.15,'x')
    rod(g,rubber,x,axle+.3,u,x,sill-.06,u,.25,14)
    box(g,dark,x+s*.1,axle+.13,u,.13,.24,.62)
    rod(g,shade,s*1.12,axle+.02,u-1.05,s*1.12,axle+.02,u-.36,.03,6)
  }
  box(g,dark,0,axle+.13,u,1.8,.22,.5)
  for(const k of [-1,1]) {
    const z=u+k*1.05
    rod(g,dark,-1.08,axle,z,1.08,axle,z,.085,8)
    for(const s of [-1,1]) {
      rod(g,wheel,s*.53,axle,z,s*.66,axle,z,.43,20)
      rod(g,gear,s*1.0,axle,z,s*1.13,axle,z,.14,10)
    }
  }
}

// Equipment beneath the floor: position, length, height and front
type Case=[number,number,number,'lids'|'grille'|'fins'|'tank']
const equipment:Record<'motor'|'trailer',Case[]>={
  motor:[[-3.9,1.9,.66,'lids'],[-2.3,.4,.6,'tank'],[-1.32,.6,.62,'fins'],[.3,1.9,.7,'grille'],[2.2,1.3,.64,'lids'],[3.95,1.5,.55,'grille']],
  trailer:[[-3.7,1.4,.5,'lids'],[-1.9,1.3,.36,'tank'],[.3,1.7,.6,'lids'],[2.1,1,.45,'fins'],[3.8,1.5,.36,'tank']],
}
function underfloor(g:T.Group,motor:boolean,art:Pages) {
  box(g,dark,0,sill-.02,0,2.62,.16,19.1)
  for(const u of [-6.9,6.9])bogie(g,u)
  for(const [u,length,h,kind] of equipment[motor?'motor':'trailer']) {
    const top=sill-.1,y=top-h/2
    if(kind==='tank'){
      for(const s of [-1,1])rod(g,gear,s*.95,y,u-length/2,s*.95,y,u+length/2,h/2.2,12)
      continue
    }
    box(g,kind==='fins'?rubber:gear,0,y,u,2.56,h,length)
    if(kind==='fins')for(let i=0;i<5;i++)box(g,dark,0,top-h*(i+.5)/5,u,2.62,.03,length+.05)
    else for(const s of [-1,1])sheet(g,art[kind],s*1.284,y,u,length,h,s*Math.PI/2)
  }
}

// A single-arm pantograph, raised to the wire or folded down
function pantograph(g:T.Group,u:number,d:number,raised:boolean) {
  const base=crown+.17
  for(const s of [-1,1]) {
    for(const k of [-1,1])rod(g,insulator,s*.52,crown-.03,u+k*.42,s*.52,base,u+k*.42,.055,8)
    box(g,dark,s*.52,base+.02,u,.07,.07,1.1)
  }
  for(const k of [-1,1])box(g,dark,0,base+.02,u+k*.42,1.1,.06,.07)
  const knee=raised?[base+.62,u+d*.95]:[base+.13,u+d*1.05]
  const top=raised?[3.9,u-d*.12]:[base+.2,u-d*.3]
  rod(g,gear,0,base+.06,u-d*.38,0,knee[0],knee[1],.045,8)
  rod(g,shade,.09,base+.05,u-d*.2,.06,knee[0]-.05,knee[1],.018,5)
  for(const s of [-1,1])rod(g,gear,s*.05,knee[0],knee[1],s*.22,top[0]-.04,top[1],.024,6)
  for(const k of [-1,1]) {
    const z=top[1]+k*.17
    box(g,copper,0,top[0]+.035,z,1.1,.03,.05)
    for(const s of [-1,1]){
      rod(g,gear,s*.55,top[0]+.035,z,s*.78,top[0]-.02,z,.014,5)
      rod(g,gear,s*.78,top[0]-.02,z,s*.94,top[0]-.2,z,.014,5)
    }
  }
  for(const s of [-1,1])box(g,gear,s*.36,top[0]-.02,top[1],.03,.04,.4)
}

function roof(g:T.Group,kind:string,cab:Cab,line:Line,number:number,art:Pages) {
  const north=cab===1?cabEnd:bodyEnd,south=cab===-1?-cabEnd:-bodyEnd
  add(g,sweep(mirrored(roofline),north,south),roofing)
  // One air conditioner per car, a little north of the middle
  const {u,length}=cooling
  add(g,sweep(mirrored(hood),length/2,-length/2),art.vents,0,0,u)
  for(const s of [-1,1])add(g,cap(mirrored(hood)),cooler,0,0,u+s*length/2,s>0?0:Math.PI)
  if(kind==='p') {
    pantograph(g,-6.6,1,true)
    if(line==='keihin'&&number===5)pantograph(g,6.6,-1,false)
    for(let i=0;i<4;i++)rod(g,rubber,.75-i*.1,crown-.03+i*.012,-5.6,.75-i*.1,crown-.03+i*.012,-1.3,.02,5)
  } else if(!cab)for(const z of [-7.6,7.9])slab(g,cooler,0,crown+.03,z,.62,.11,.62,.04)
}

const cap=(outline:number[][])=>new T.ShapeGeometry(new T.Shape(outline.map(([x,y])=>new T.Vector2(x,y))))

function coach(g:T.Group,i:number,line:Line,art:Pages) {
  const formation=consists[line],kind=formation[i]
  const number=formation.length-i
  const cab:Cab=i===0?1:i===formation.length-1?-1:0
  const car=group(g,0,carFloor,0)
  underfloor(car,kind==='m'||kind==='p',art)
  roof(car,kind,cab,line,number,art)
  const long=(cab===1?cabEnd:bodyEnd)+(cab===-1?cabEnd:bodyEnd),mid=cab*(cabEnd-bodyEnd)/2
  box(car,flooring,0,-.03,mid,2.72,.06,long-.1)
  sheet(car,lining,0,2.2,mid,2.76,long-.1,0,Math.PI/2)
  // Two rows of light along the passengers' part of the car
  const [from,to]=[cab===-1?-7.4:-9.2,cab===1?7.4:9.2]
  for(const x of [-.62,.62])box(car,tube,x,2.185,(from+to)/2,.11,.03,to-from)
  const face=section()
  for(const d of [-1,1]) {
    if(d===cab)continue
    // The end of the car, the bellows and the sheets that keep people from
    // falling between two cars
    const end=group(car,0,0,d*bodyEnd,d>0?0:Math.PI)
    add(end,cap(face),shade)
    sheet(end,lining,0,1.1,-.06,2.76,2.2,Math.PI)
    box(end,rubber,0,1,-.075,.9,1.9,.02)
    for(let j=0;j<3;j++)box(end,j%2?dark:rubber,0,.98,.04+j*.08,1.24-j%2*.08,1.96-j%2*.08,.08)
    for(const s of [-1,1]) {
      box(end,cooler,s*1.38,.71,.1,.02,1.08,.16)
      box(end,shade,s*1.41,1.02,.012,.05,2.24,.024)
    }
  }
  const plate=decal(label(96,96,c=>{
    rect(c,'#4a5557',0,0,96,96,10)
    txt(c,String(number),48,51,66,'#fffff8')
  }))
  // Car 10 of the loop line once ran in longer trains next to one with a cab. Its
  // last door matches those.
  const plan:Cab=line==='yamanote'&&number===10?1:cab
  for(const s of [-1,1]) {
    const side=flank(g,s)
    const at=walls(side,s,cab,line,art,plan)
    furniture(side,s,line,art,plan)
    // Beside the last door on the right, or the first one if the cab is there
    const end=cab===-s?-1:1,x=7.5+doorway.w/2
    sheet(side,plate,end*(x+.13),1.71,.006,.148,.148)
    if(cab)sheet(side,art.access,end*(x+.21),1.53,.006,.31,.148)
    else if(line==='yamanote')sheet(side,art.access,-x-.21,1.71,.006,.31,.148)
    // Speakers, a camera and the lamp that shows an open door
    for(const u of [-4.95,4.95])box(side,shade,at(u),2.02,lean(2.02)+.004,.1,.14,.02)
    rod(side,shade,-.7,1.95,-.02,-.7,1.95,.022,.03,10)
    box(side,rubber,.7,1.97,lean(1.97)+.005,.06,.1,.02)
  }
  if(cab){
    cabin(car,cab,line)
    nose(group(car,0,0,cab*front,cab===1?0:Math.PI),line)
  }
}

// The wall behind the crew, and the desk they sit at
function cabin(car:T.Group,cab:number,line:Line) {
  const g=group(car,0,0,0,cab===1?0:Math.PI)
  for(const [z,ry] of [[7.62,Math.PI],[7.66,0]])sheet(g,lining,0,1.1,z,2.76,2.2,ry)
  for(const x of [-.72,.72])box(g,rubber,x,1.45,7.64,.62,.75,.07)
  box(g,rubber,0,1.1,7.64,.5,1.45,.07)
  box(g,dark,0,.45,9.45,2.5,.9,.5)
  box(g,liveries[line].seats,-.55,.85,8.65,.48,1,.14)
}

const extent=[-1.4,-.3,1.4,2.5]
const canvasAt=(w:number,h:number)=>({
  x:(x:number)=>(x-extent[0])/(extent[2]-extent[0])*w,
  y:(y:number)=>(extent[3]-y)/(extent[3]-extent[1])*h,
})

function nose(n:T.Group,line:Line) {
  const {color,tint}=liveries[line]
  const edges=faces[line],[,bottom]=edges[0]
  const {x,y}=canvasAt(1120,1120)
  const s=400
  const print=once('train/front/'+line,()=>label(1120,1120,c=>{
    rect(c,'#0b0e10',0,0,1120,1120)
    // The crew's compartment behind the glass, just lighter than its frame
    const low=line==='yamanote'?.98:.95,high=line==='yamanote'?2.04:2.0
    const w=line==='yamanote'?1.29:1.19
    rect(c,'#1b272b',x(-w),y(high),w*2*s,(high-low)*s,14)
    rect(c,'#263438',x(-w+.24),y(1.86),.5*s,(1.86-low)*s,6)
    rect(c,'#11191c',x(-w+.31),y(1.78),.36*s,(1.78-low)*s,4)
    rect(c,'#2b3a3e',x(-.3),y(1.72),.7*s,4)
    rect(c,'#0f1518',x(-w),y(1.24),w*2*s,(1.24-low)*s)
    rect(c,'#26343a',x(.34),y(1.7),.36*s,.55*s,40)
    if(line==='yamanote'){
      halftone(c,color,1120,1120,25,(_,py)=>(py-y(.84))/(y(.22)-y(.84)))
      rect(c,color,0,y(.25),1120,1120)
      rect(c,'#0000002e',0,y(.165),1120,5)
      rect(c,'#00000040',x(-.12),y(-.12),.24*s,.02*s)
    }else{
      rect(c,'#15191b',0,y(.93),1120,.33*s)
      rect(c,color,0,y(.6),1120,.41*s)
      rect(c,'#b4b7b4',0,y(.19),1120,1120)
      rect(c,'#7e8380',0,y(-.06),1120,5)
    }
  }))
  print.setValues({roughness:.14,metalness:0})
  add(n,facePlate(edges,extent),print)
  if(line==='yamanote')add(n,shoulder(edges,.12),tint)
  else{
    add(n,shoulder(edges,.55),enamel)
    // Silver below the white pillars
    const steel=edges.slice(0,3)
    for(const d of [-1,1]){
      const f=new Facets()
      steel.slice(1).forEach(([x2,y2,z2,ox2,oy2],i)=>{
        const [x1,y1,z1,ox1,oy1]=steel[i],out=.006
        const back=cabEnd-front,p=(a:number,b:number,c:number):[number,number,number]=>[a*d,b,c+out]
        const ring=[[x1,y1,z1,x2,y2,z2],[(x1+ox1)/2+.03,(y1+oy1)/2,z1-.06,(x2+ox2)/2+.03,(y2+oy2)/2,z2-.06],
          [ox1+.006,oy1,(z1+back)/2-.04,ox2+.006,oy2,(z2+back)/2-.04],[ox1+.006,oy1,back,ox2+.006,oy2,back]]
        ring.slice(1).forEach((b,k)=>{
          const a=ring[k]
          const q=[p(a[0],a[1],a[2]),p(b[0],b[1],b[2]),p(b[3],b[4],b[5]),p(a[3],a[4],a[5])]
          if(d<0)q.reverse()
          f.quad(q[0],q[1],q[2],q[3])
        })
      })
      add(n,f.geometry(),silver)
    }
  }
  box(n,dark,0,bottom-.02,-.36,2.6,.1,.4)
  // Wipers resting at the bottom of the glass
  const glassAt=line==='yamanote'?.98:.95
  for(const [x1,x2,y2] of [[.12,-.62,.13],[.72,.02,.15],[.86,1.12,.45]]){
    rod(n,rubber,x1,glassAt-.03,.02,x2,glassAt+y2,line==='yamanote'?.022:-.005,.011,5)
    box(n,rubber,x1,glassAt-.04,.012,.07,.05,.03)
  }
  // The coupler, and the skirt that clears the rails
  box(n,dark,0,-.4,-.16,.42,.34,.5)
  box(n,copper,0,-.4,.1,.36,.36,.06)
  box(n,dark,0,-.4,.17,.24,.24,.12)
  rod(n,shade,.04,-.4,.2,.04,-.4,.33,.07,8)
  for(const d of [-1,1]) {
    box(n,dark,d*.62,-.42,-.34,.12,.5,.3)
    rod(n,rubber,d*.34,-.34,-.02,d*.44,-.62,-.1,.03,6)
  }
  const skirt=line==='yamanote'?dark:apron
  // The skirt reaches up to the face, behind the coupler.
  const [high,low]=[bottom+.02,line==='yamanote'?-.57:-.51]
  box(n,skirt,0,(high+low)/2,-.14,2.56,high-low,.04)
  const wing=line==='yamanote'?[[.42,-.72],[.78,-.56],[1.28,-.56],[1.3,-.95],[1.22,-1.02],[.42,-1.02]]
    :[[.4,-.86],[.76,-.5],[1.28,-.5],[1.32,-.88],[1.2,-1.02],[.4,-1.02]]
  for(const d of [-1,1]) {
    panel(n,skirt,(d>0?wing:[...wing].reverse()).map(([a,b])=>[a*d,b]),-.1,.05,'z')
    box(n,skirt,d*1.3,-.75,-.35,.04,.42,.5)
    if(line==='keihin')for(const h of [-.66,-.73])box(n,rubber,d*.98,h,-.07,.2,.03,.02)
  }
  box(n,dark,0,line==='yamanote'?-.865:-.925,-.105,.86,line==='yamanote'?.28:.17,.026)
  // Aerials on the roof
  for(const [px,z,r,h] of line==='yamanote'?[[.12,-.9,.075,.3],[.34,-.7,.04,.22],[-.7,-.75,.03,.2]]
    :[[.15,-1.5,.07,.26],[-.62,-.75,.045,.2],[.15,-3.9,.07,.22]]) {
    box(n,dark,px,crown+.02,z,r*4.6,.03,r*4.6)
    rod(n,cooler,px,crown,z,px,crown+h,z,r,10)
  }
}

// Whatever depends on the direction: lamps, displays and train numbers
function signals(g:T.Group,line:Line,north:boolean) {
  const {service,destination,even,odd,color}=liveries[line]
  const formation=consists[line],count=formation.length
  const [ja,en,en2]=destination.slice(north?0:3)
  const ring=line==='yamanote'
  const front1=decal(label(648,120,c=>{
    rect(c,'#07090a',0,0,648,120)
    if(ring){
      txt(c,ja,190,54,66,'#fff')
      txt(c,'方面',402,70,32,'#e9f25a')
      txt(c,en,540,34,36,'#fff')
      txt(c,en2,540,78,36,'#fff')
      rect(c,'#62d31c',14,103,620,9)
    }else{
      rect(c,color,16,14,150,92)
      txt(c,'各駅',91,38,42,'#fff')
      txt(c,'停車',91,82,42,'#fff')
      txt(c,ja,400,48,72,'#fff')
      txt(c,en,400,100,30,'#fff')
    }
    diodes(c,648,120)
  },1.8))
  const beside=decal(label(448,120,c=>{
    rect(c,'#07090a',0,0,448,120,16)
    rect(c,ring?'#62d31c':color,14,14,132,92)
    txt(c,service.slice(0,ring?3:2),80,ring?61:39,ring?40:42,'#fff')
    if(!ring)txt(c,service.slice(2),80,82,42,'#fff')
    txt(c,ring?ja+'方面':ja,296,ring?46:44,ring?39:60,'#ffe9b0')
    txt(c,[en,en2].join(' ').trim(),296,92,ring?26:28,'#ffe9b0')
    diodes(c,448,120)
  },1.8))
  const running=decal(label(208,64,c=>{
    rect(c,'#0c1214',0,0,208,64)
    txt(c,north?even:odd,104,34,54,ring?'#8fd8ff':'#fff')
  },1.4))
  for(let i=0;i<count;i++)for(const s of [-1,1]) {
    const side=flank(group(g,0,0,-10-i*20),s)
    skin(side,beside,0,.545,1.888,2.034,.012)
  }
  for(const cab of [1,-1]) {
    const n=group(g,0,carFloor,(cab===1?-10:-10-(count-1)*20)+cab*front,cab===1?0:Math.PI)
    const leading=cab===(north?1:-1)
    const lamp=leading?head:tail
    if(ring){
      sheet(n,front1,0,2.2,.008,1.08,.2)
      sheet(n,running,-.93,1.87,.008,.36,.11)
      for(const d of [-1,1])box(n,lamp,d*(leading?.92:1.08),2.2,.004,leading?.16:.1,leading?.11:.08,.02)
    }else{
      const slope=Math.atan2(-.04,.28)
      sheet(n,front1,.02,2.17,-.14,1.18,.22,0,slope)
      sheet(n,running,-.86,.84,.006,.34,.105)
      for(const d of [-1,1])rod(n,lamp,d*(leading?.95:1.1),2.17,-.2,d*(leading?.95:1.1),2.17,-.138,leading?.07:.045,14)
    }
  }
}

// Seconds between departures on the same track, and each line's place in
// the cycle. The first Yamanote train enters track 2 as the walk begins.
export const cycle=96
export const offsets={yamanote:7+30/trainSpeed,keihin:83}

async function assemble(build:(root:T.Group)=>void) {
  const root=new T.Group()
  build(root)
  const cars=await batchScene(root)
  cars.traverse(o=>{
    if(o instanceof T.Mesh) {
      o.castShadow=false
      o.material=o.material.clone()
    }
  })
  return cars
}

// Both lines run back and forth without turning round: car 1 always faces
// south. Only the lamps and the displays change with the direction.
export async function passingTrain(scene:T.Scene,probes:T.Data3DTexture) {
  const formations=await Promise.all((['yamanote','keihin'] as const).map(async line=>{
    const count=consists[line].length
    const art=pages(line)
    const cars=await assemble(root=>{
      for(let i=0;i<count;i++)coach(group(root,0,0,-10-i*20),i,line,art)
    })
    const [north,south]=await Promise.all([true,false].map(up=>assemble(root=>signals(root,line,up))))
    cars.add(north,south)
    return {line,cars,north,south,length:count*20}
  }))
  await compressCanvases(formations.map(f=>f.cars))
  // Northbound on tracks 1 and 2, then southbound on tracks 3 and 4.
  const routes=formations.map(formation=>{
    lightMaterials(formation.cars,probes,formation.line)
    scene.add(formation.cars)
    return {...formation,tracks:islands.map(({x,tracks})=>{
      const side=([-1,1] as Side[]).find(s=>tracks[s].line===formation.line)!
      return {x:x+trackX*side,toward:tracks[side].toward}
    })}
  })
  return (t:number)=>{
    for(const {line,cars,north,south,length,tracks} of routes){
      const clock=(t+offsets[line])%cycle
      const {x,toward}=tracks[Math.floor(clock/(cycle/2))]
      // The front starts at the end of the rails, and the train leaves past the other one.
      const [from,to]=toward>0?[railSouth,railNorth]:[-railNorth,-railSouth]
      const travelled=clock%(cycle/2)*trainSpeed+from
      cars.position.set(x,0,toward>0?travelled:length-travelled)
      cars.visible=travelled<length+to
      north.visible=toward>0
      south.visible=!north.visible
      if(cars.visible)trains[line].value.set(x,(travelled-length/2)*toward,length/2,toward)
      else trains[line].value.set(0,1e4,0,1)
    }
  }
}
