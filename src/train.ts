import * as T from 'three'
import { islands, trackX, type Line, type Side } from './layout'
import { box, label, paint, random, rod, slab } from './parts'
import { group, lines, rect, sheet, txt, type Page } from './stationArt'
import { batchScene } from './batch'
import { compressCanvases } from './compress'
import { lightMaterials } from './materials'
import { trains, trainSpeed } from './daylight'

const silver=paint(0xc1c4c1,.39,.57)
const shade=paint(0x7e8584,.42,.7)
const edge=paint(0xced3cf,.29,.76)
const rubber=paint(0x1b2122,.49,.2)
const enamel=paint(0xe3e1d4,.38,.24)
const lamp=paint(0xd47345,.26,.32)
const dark=paint(0x343536,.59,.54)
const warm=paint(0xfff6df,.46,.07,1.67)
const windscreen=paint(0x233238,.16,.55)
const glass=new T.MeshStandardMaterial({
  color:0x1a373b,roughness:.12,metalness:.33,transparent:true,opacity:.56,depthWrite:false
})

// The ring line has eleven cars with green doors and no waistband. The
// Keihin-Tōhoku cars keep the traditional sky-blue bands.
const liveries={
  yamanote:{tint:paint(0x76b83a,.4,.2),seats:paint(0x4f7146,.76,0),number:'1721 G',screen:'#3f8a1c'},
  keihin:{tint:paint(0x0f9ed6,.4,.2),seats:paint(0x35587d,.76,0),number:'1653 A',screen:'#0a78b8'},
}

// Halftone dots fading away from a solid edge. amount(x,y) returns the
// coverage of a cell from 0 to 1.
function halftone(c:Page,color:string,w:number,h:number,cell:number,amount:(x:number,y:number)=>number) {
  c.fillStyle=color
  for(let j=0;j<=h/cell;j++)for(let i=0;i<=w/cell;i++) {
    const x=(i+(j%2)*.5)*cell,y=j*cell
    const r=Math.sqrt(Math.max(0,Math.min(1,amount(x,y))))*cell*.72
    if(r<.7)continue
    c.beginPath()
    c.arc(x,y,r,0,Math.PI*2)
    c.fill()
  }
}

function steelwork(c:Page,w:number,h:number,seed:number) {
  rect(c,'#c6cac7',0,0,w,h)
  const rand=random(seed)
  for(let i=0;i<w*h/90;i++)rect(c,i%2?'#ffffff16':'#20262612',rand()*w,rand()*h,20+rand()*60,.8)
}

function screens(line:Line) {
  const {color,ja,en}=lines[line]
  const {number:service,screen}=liveries[line]
  const destination=label(800,140,c=>{
    rect(c,'#0b1010',0,0,800,140)
    rect(c,screen,11,10,778,120)
    txt(c,ja,400,56,81,'white')
    txt(c,en,400,113,35,'white')
    for(let j=0;j<800;j+=4)rect(c,'#0403025c',j,0,1,140)
    for(let j=0;j<140;j+=4)rect(c,'#04030247',0,j,800,1)
  },1.65)
  const notice=label(256,160,c=>{
    rect(c,'#fffaf2',0,0,256,160)
    rect(c,'#2c576d',0,0,256,60)
    txt(c,'優先席',128,33,47,'#fffaf2')
    txt(c,'Priority Seats',128,83,26)
    for (let i=0;i<4;i++){
      rect(c,'#245470',18+i*57,105,49,49,7)
      txt(c,'♿',42+i*57,132,31,'white')
    }
  })
  const number=label(256,88,c=>{
    rect(c,'#111517',0,0,256,88)
    txt(c,service,128,45,62,'#fc7d32')
  },1.65)
  // The door bay, with the colour dissolving across the pockets either side.
  const bay=label(528,604,c=>{
    steelwork(c,528,604,731)
    rect(c,color,84,0,360,604)
    halftone(c,color,528,604,13,x=>1.12-(x<264?84-x:x-444)/84)
    rect(c,color,0,0,528,74)
  })
  // The cab front below and beside the glass. Dots thin out towards the roof.
  const front=label(576,552,c=>{
    rect(c,'#dfe2dd',0,0,576,552)
    halftone(c,color,576,552,14,(_,y)=>(y-60)/330)
    rect(c,color,0,392,576,160)
  })
  for(const m of [bay,front])m.setValues({roughness:.4,metalness:.3})
  return {destination,notice,number,bay,front}
}

function chassis(g:T.Group,power:boolean) {
  box(g,dark,0,-.126,0,2.69,.284,19.57)
  box(g,shade,0,-.352,.42,2.34,.448,7.13)
  for(const z of [-6.67,6.67]) {
    box(g,dark,0,-.559,z,1.76,.489,3.24)
    for(const k of [-1,1]) {
      const dz=z+k*.99
      rod(g,dark,-.689,-.68,dz,.689,-.68,dz,.416,16)
      rod(g,shade,-.821,-.68,dz,.821,-.68,dz,.18,12)
    }
  }
  slab(g,silver,0,2.496,0,2.849,.46,19.55,.213)
  box(g,shade,0,2.785,0,1.84,.204,4.9)
  box(g,silver,0,2.897,0,1.789,.042,4.64)
  for(let i=-12;i<=12;i++)box(g,dark,0,2.801,i*.176,1.848,.107,.081)
  if(power) {
    box(g,dark,0,2.744,5.72,1.629,.144,1.994)
    for(const s of [-1,1]){
      const x=s*.24
      rod(g,dark,x,2.785,5.34,x,3.43,6.71,.046)
      rod(g,dark,x,3.43,6.71,x,3.935,5.47,.032)
      rod(g,shade,x,3.43,6.71,x,3.924,5.71,.021)
    }
    for(const k of [-1,1])rod(g,dark,-.786,3.97,5.6+k*.129,.786,3.97,5.6+k*.129,.025)
  }
}

// Geometry inside the cars continues behind the tinted sliding windows.
function carriage(g:T.Group,i:number,count:number,line:Line,art:ReturnType<typeof screens>) {
  const {tint,seats}=liveries[line]
  const banded=line==='keihin'
  chassis(g,i%3===2)
  const cab=i===0||i===count-1
  for(const s of [-1,1]) {
    const side=group(g,s*1.426,0,0,s*Math.PI/2)
    box(side,silver,0,.332,0,19.511,.802,.044)
    box(side,silver,0,2.141,0,19.501,.531,.054)
    if(banded){
      box(side,tint,0,.522,.025,19.52,.216,.011)
      box(side,tint,0,2.318,.031,19.52,.104,.008)
    }
    box(side,edge,0,.032,.047,19.53,.049,.054)
    rod(side,warm,-9.653,2.196,-.754,9.653,2.196,-.754,.037)
    for(const t of [-1,1])box(side,silver,9.132*t,1.288,0,1.244,1.31,.057)
    for(const x of [-7.5,-2.5,2.5,7.5]) {
      box(side,silver,x,1.323,0,2.061,1.22,.058)
      if(!banded)sheet(side,art.bay,x,1.146,.0335,2.05,2.345)
      box(side,rubber,x,1.065,.036,1.397,2.075,.038)
      for(const d of [-1,1]) {
        const px=x+.34*d
        box(side,shade,px,1.067,.063,.656,2.034,.029)
        box(side,banded?edge:tint,px,1.062,.08,.638,1.997,.01)
        if(banded)box(side,tint,px,.522,.086,.636,.214,.003)
        slab(side,rubber,px,1.362,.095,.463,1.058,.039,.019)
        box(side,windscreen,px,1.36,.119,.402,.976,.015)
        box(side,enamel,px,1.255,.129,.391,.093,.004)
        box(side,tint,px,1.257,.132,.381,.026,.003)
        box(side,shade,px+d*.307,1.057,.087,.024,2,.025)
        box(side,rubber,px+d*.374,.89,.079,.026,.26,.012)
      }
      box(side,dark,x,2.18,.041,.056,.122,.042)
      box(side,lamp,x,2.188,.066,.04,.064,.021)
    }
    for(const x of [-5,0,5]) {
      box(side,seats,x,.445,-2.383,3.289,.173,.516)
      box(side,seats,x,.729,-2.574,3.292,.526,.126)
      for(const y of [.749,1.858])box(side,rubber,x,y,.019,3.005,.066,.053)
      for(const d of [-1,1]){
        box(side,glass,x+d*.741,1.306,.032,1.47,1.08,.012)
        box(side,shade,x+d*1.464,1.306,.035,.039,1.124,.051)
        rod(side,edge,x+d*1.487,.343,-.457,x+d*1.487,2.201,-.457,.021)
      }
      box(side,rubber,x,1.298,.048,.051,1.092,.041)
      box(side,edge,x+.004,1.29,.069,.023,1.094,.015)
      box(side,shade,x,1.004,.039,2.93,.024,.022)
      for(let j=-3;j<=3;j++) {
        const dx=x+.386*j
        box(side,enamel,dx,2.033,-.726,.028,.297,.025)
        rod(side,enamel,dx,1.909,-.726,dx-.062,1.808,-.726,.014,5)
        rod(side,enamel,dx,1.909,-.726,dx+.062,1.808,-.726,.014,5)
        box(side,enamel,dx,1.808,-.726,.125,.022,.023)
      }
    }
    sheet(side,art.destination,4.383,2.122,.06,1.39,.244)
    sheet(side,art.notice,-5.963,1.236,.058,.46,.287)
    const plate=label(128,128,c=>{
      rect(c,'#383f42',0,0,128,128)
      txt(c,String(i+1),64,66,95,'#fffff8')
    })
    sheet(side,plate,8.435,1.809,.056,.228,.228)
    if(cab) {
      const end=(i===0?-1:1)*s
      box(side,rubber,end*9.082,1.406,.04,.692,1.268,.042)
      box(side,windscreen,end*9.082,1.418,.067,.642,1.184,.025)
    }
  }
  for(const d of [-1,1]) {
    box(g,shade,0,1.203,d*9.702,2.815,2.435,.079)
    if((i===0 && d===1)||(i===count-1 && d===-1))continue
    box(g,rubber,0,1.028,d*9.862,1.876,2.269,.274)
    for(let j=0;j<3;j++)box(g,dark,0,1.056,d*(9.775+j*.092),1.972,2.367,.045)
  }
  if(cab) noseEnd(g,i===0,line,art)
}

function noseEnd(g:T.Group,lead:boolean,line:Line,art:ReturnType<typeof screens>) {
  const {tint}=liveries[line]
  const n=group(g,0,0,lead?9.75:-9.75,lead?0:Math.PI)
  const head=lead?paint(0xffefc5,.2,.2,6.3):paint(0xcb2208,.2,.2,3)
  slab(n,enamel,0,1.273,0,2.88,2.758,.449,.204)
  if(line==='yamanote') {
    // A single flat screen of black glass set into the dotted front.
    sheet(n,art.front,0,1.284,.2262,2.47,2.36)
    slab(n,rubber,0,1.66,.175,2.31,1.69,.195,.095)
    slab(n,windscreen,0,1.55,.25,2.19,1.13,.085,.038)
    for(const s of [-1,1])box(n,head,s*.86,.884,.279,.38,.075,.021)
    sheet(n,art.destination,0,2.29,.287,1.66,.25)
    sheet(n,art.number,-.74,1.06,.295,.4,.121)
  } else {
    slab(n,rubber,0,1.664,.175,2.694,1.835,.195,.095)
    slab(n,windscreen,0,1.582,.25,2.543,1.225,.085,.038)
    box(n,shade,0,1.582,.302,.042,1.236,.025)
    box(n,tint,0,.585,.227,2.5,.27,.012)
    sheet(n,art.destination,0,2.401,.287,1.428,.23)
    sheet(n,art.number,-.898,1.09,.297,.471,.143)
    for(const s of [-1,1])box(n,head,s*1.022,2.383,.279,.29,.142,.021)
  }
  box(n,shade,0,-.187,.01,2.564,.388,.272)
  box(n,dark,0,-.184,.198,.698,.457,.262)
  for(const s of [-1,1]) {
    rod(n,rubber,s*.713,1.049,.316,s*.366,1.396,.316,.019)
    box(n,dark,s*.488,1.281,.339,.734,.032,.026,0,0,s*.211)
    box(n,edge,s*.835,-.485,.026,.689,.352,.257,.34)
  }
}

// Seconds between departures on the same track, and each line's place in
// the cycle. The first Yamanote train enters track 2 as the walk begins.
export const cycle=88
export const offsets={yamanote:7,keihin:73}

export async function passingTrain(scene:T.Scene,probes:T.Data3DTexture) {
  const formations=await Promise.all((['yamanote','keihin'] as const).map(async line=>{
    const {cars:count}=lines[line]
    const root=new T.Group()
    const art=screens(line)
    for(let i=0;i<count;i++)carriage(group(root,0,0,-10-i*20),i,count,line,art)
    const cars=await batchScene(root)
    cars.traverse(o=>{
      if(o instanceof T.Mesh) {
        o.castShadow=false
        o.material=o.material.clone()
      }
    })
    return {line,cars,length:count*20}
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
    for(const {line,cars,length,tracks} of routes){
      const clock=(t+offsets[line])%cycle
      const {x,toward}=tracks[Math.floor(clock/(cycle/2))]
      const travelled=clock%(cycle/2)*trainSpeed-180
      cars.position.set(x,0,travelled*toward)
      cars.rotation.y=toward>0?0:Math.PI
      cars.visible=travelled<length+180
      if(cars.visible)trains[line].value.set(x,(travelled-length/2)*toward,length/2,toward)
      else trains[line].value.set(0,1e4,0,1)
    }
  }
}
