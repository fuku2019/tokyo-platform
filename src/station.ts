import { BufferGeometry, Float32BufferAttribute, Mesh, Vector2, Vector3, ShapeUtils, TubeGeometry, CatmullRomCurve3,
  type Group, type Material } from 'three'
import { furniture, islands, type Island } from './layout'
import { box, block, rod, once, paint, panel, slab, label, random } from './parts'
import { sheet, group, rect, txt, mincho, ink } from './stationArt'
import { installSigns } from './stationSigns'
import { installVending } from './stationDrinks'
import { posters } from './stationPrint'
import { yieldPage } from './startup'

const metal = paint(0x989c9a,.34,.72)
const steel = paint(0x575b59,.55,.53)
const enamel = paint(0xb8b6a9,.52,.31)
const rubber = paint(0x282928,.6,.12)
const moulded = paint(0xb9b2a4,.32,.08)
const legs = paint(0x44494b,.5,.4)
const navy = paint(0x1d2f52,.35,.3)
const stripe = paint(0x3fa9d8,.35,.2,.2)
const board = paint(0xe6e8e4,.45,.1)

function display(parent: Group,z: number, papers: Material[], index: number) {
  block(0,z,.55,1.997,2.2)
  const g = group(parent,0,0,z,Math.PI/2)
  g.userData.rigid=true
  box(g,steel,0,1.434,0,1.978,1.462,.125)
  slab(g,metal,0,2.167,0,2.023,.063,.192,.011)
  box(g,steel,0,.688,0,1.976,.039,.156)
  for(const side of [-1,1]) {
    const x=.941*side
    box(g,metal,x,1.076,0,.069,2.152,.16)
    box(g,steel,x,.023,0,.139,.045,.505)
    box(g,metal,x,.108,0,.084,.143,.197)
    for(const dir of [-1,1]) rod(g,metal,x,.045,.19*dir,x,.063,.19*dir,.019,6)
    const face = group(g,0,1.436,.067*side,side===1?0:Math.PI)
    box(face,rubber,0,0,0,1.814,1.395,.024)
    box(face,enamel,0,0,.012,1.793,1.366,.018)
    box(face,metal,0,0,.032,.024,1.371,.023)
    box(face,metal,0,-.661,.027,1.82,.033,.031)
    box(face,metal,0,.661,.027,1.82,.033,.031)
    for(const dir of [-1,1]) {
      const paper = (index + (side > 0 ? 0 : 2) + (dir<0?0:1)) % papers.length
      const cx=dir*.449
      sheet(face,papers[paper],cx,.006,.024,.856,1.205,0,0,.003*side*dir)
      for(const corner of [-1,1]) {
        rod(face,metal,cx+corner*.375,.578,.024,cx+corner*.375,.578,.03,.009,6)
      }
      box(face,steel,cx,.636,.043,.121,.018,.011)
    }
  }
}

// Sweep a closed side profile across a shallow bowl, turning the edges of
// the moulded seat forward along the backrest and up along the cushion.
export function shell() {
  const path = [
    [.337,.537], [.37,.552], [.427,.547], [.447,.514], [.451,.447],
    [.422,.244], [.43,.171], [.469,.13], [.525,.128], [.613,.105],
    [.729,.068], [.783,.052], [.799,.031], [.793,.008], [.77,.002],
    [.686,.024], [.568,.065], [.46,.082], [.411,.106], [.384,.179],
    [.39,.373], [.407,.478], [.387,.504], [.328,.508],
  ]
  const columns = [-1,-.962,-.82,-.5,0,.5,.82,.962,1]
  const positions: number[] = [], uv: number[] = [], indices: number[] = []
  for(let i=0; i<path.length; i++) {
    const [y,z]=path[i]
    const back=Math.min(1,Math.max(0,(y-.43)/.13))
    for(let j=0; j<columns.length;j++) {
      const p=columns[j], edge=p**2
      const wobble=(back*.057+(1-back)*.029)*edge
      const lip=Math.abs(p)===1 ? -.012:0
      const w=.239-.022*back-.015*(Math.max(.75,y)-.75)/.05
      positions.push(w*p, y+(wobble+lip)*(1-back)-.028*edge**4*back, z+(wobble+lip)*back-.019*edge**3*(1-back))
      uv.push(p*.5+.5,i/path.length)
      if(j===0) continue
      const a=i*columns.length+j-1
      const b=((i+1)%path.length)*columns.length+j-1
      indices.push(a,a+1,b,b,a+1,b+1)
    }
  }
  // Duplicate the perimeter for a sharp edge and triangulate the curved end caps.
  for (const side of [0,columns.length-1]) {
    const off=positions.length/3
    const outline: Vector2[] = []
    for(let i=0;i<path.length;i++) {
      const p=(i*columns.length+side)*3
      positions.push(positions[p],positions[p+1],positions[p+2])
      uv.push(positions[p+2],positions[p+1])
      outline.push(new Vector2(positions[p+1], positions[p+2]))
    }
    for (const [a,b,c] of ShapeUtils.triangulateShape(outline,[])) {
      if(side===0) indices.push(off+a,off+c,off+b)
      else indices.push(off+a,off+b,off+c)
    }
  }
  const geo=new BufferGeometry()
  geo.setAttribute('position',new Float32BufferAttribute(positions,3))
  geo.setAttribute('uv',new Float32BufferAttribute(uv,2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

export function seating(parent: Group, z: number, count: number, seat: BufferGeometry) {
  const length=count*.53
  block(0,z,1.28,length+.11,1)
  const g=group(parent,0,0,z,Math.PI/2)
  g.userData.rigid=true
  // Each row stands on two dark legs that widen towards the floor.
  for(const x of [length*.382,-length*.382]) for(const side of [-1,1]) {
    const outline=[[.15,0],[.41,0],[.33,.09],[.32,.23],[.37,.31],[.19,.31],[.24,.23],[.23,.09]]
    panel(g,legs,outline.map(([a,b])=>[side*a,b]),x,.085,'x')
  }
  for(const side of [-1,1]) {
    const row=group(g,0,0,side*.041,side<0?Math.PI:0)
    box(row,steel,0,.34,.266,length+.047,.079,.193)
    box(row,metal,0,.342,.373,length+.038,.019,.025)
    for(let i=0;i<count;i++) {
      const x=(i-(count-1)*.5)*.53
      const mesh=new Mesh(seat,moulded)
      mesh.position.set(x,0,0)
      row.add(mesh)
      box(row,steel,x,.386,.245,.285,.044,.199)
      for (const sx of [-1,1]) {
        rod(row,metal,x+.135*sx,.68,.056,x+.135*sx,.68,.108,.009)
      }
    }
    // Bent tubes between the seats
    for(let i=0;i<=count;i++) {
      const x=(i-count*.5)*.53
      box(row,steel,x,.403,.271,.039,.124,.138)
      rod(row,legs,x,.46,.13,x,.618,.22,.012,6)
      rod(row,legs,x,.618,.22,x,.618,.4,.012,6)
      rod(row,legs,x,.618,.4,x,.44,.48,.012,6)
    }
  }
}

// A post with a notice at the north end of one bench, and a thin panel that
// runs back from it between the two rows
function benchPost(parent: Group, z: number) {
  const g=group(parent,0,0,z)
  g.userData.rigid=true
  const end=1.45
  block(0,z+end,.14,.14,2.2)
  slab(g,navy,0,.675,end,.12,1.35,.12,.035)
  for(const side of [-1,1]) box(g,stripe,0,.7,end+side*.062,.026,1.22,.004)
  box(g,board,0,1.775,end,.125,.85,.05)
  box(g,board,0,1.08,0,.024,.5,2*end-.05)
}

// Someone has left the evening paper on the bench nearest to the start.
export const paperZ=furniture[0].benches[2]+.03
function newspaper(g: Group) {
  const print = label(480,680,c=>{
    rect(c,'#cec7b3',0,0,480,680)
    txt(c,'電気街日報',240,64,80,ink,700,mincho)
    rect(c,ink,18,119,444,3)
    txt(c,'夕刊   文化・芸能      東京版',239,148,23)
    rect(c,ink,18,172,444,6)
    rect(c,'#75838a',32,195,197,133)
    rect(c,'#333837',32,275,197,53)
    const rand=random(275)
    for(let i=0;i<32;i++) {
      const n=rand()*80
      rect(c,i%2?'#323736':'#656560',33+i*6,289-n,8,n)
    }
    Array.from('電気街に夏の足音').forEach((ch,i)=>txt(c,ch,398,234+i*53,51,ink,700,mincho))
    for(let x=24;x<338;x+=20) {
      for(let y=x<230?356:204;y<645;y+=15) {
        if(rand()>.1) rect(c,'#504a40',x,y,12,rand()*6+4)
      }
    }
  })
  box(g,paint(0xaf9d7e),.374,.449,paperZ,.22,.012,.165,0,.17,.142)
  sheet(g,print,.374,.458,paperZ,.165,.22,Math.PI/2+.17,-Math.PI/2-.142)
}

function umbrella(g: Group,x: number,z: number, rotation: number) {
  const u=group(g,x,.016,z,rotation)
  u.rotation.z=.216
  const blue=paint(0x253251,.71,0)
  const tip=paint(0x685846,.48,.12)
  rod(u,metal,0,0,0,0,.761,0,.006)
  rod(u,rubber,0,-.012,0,0,.038,0,.008)
  for(let i=0;i<9;i++) {
    const a=i*2*Math.PI/9
    const dx=.034*Math.cos(a), dz=.034*Math.sin(a)
    rod(u,blue,dx*.17,.077,dz*.17,dx*.84,.626,dz*.84,.014,6)
    rod(u,blue,dx*.84,.626,dz*.84,dx,.718+Math.cos(a*7)*.013,dz,.017,6)
  }
  rod(u,tip,0,.59,0,0,.617,0,.047)
  const curve=new CatmullRomCurve3([
    new Vector3(0,.744,0), new Vector3(0,.84,0), new Vector3(.012,.871,0),
    new Vector3(.057,.88,0), new Vector3(.081,.863,0), new Vector3(.081,.834,0)
  ])
  u.add(new Mesh(new TubeGeometry(curve,16,.012,8,false),tip))
}

export async function buildStation(root: Group,island: Island) {
  const prints = await posters()
  await yieldPage()
  const second=island.x!==0
  const g = group(root,0,0,0)
  g.name = '駅設備'
  installSigns(g,island)
  await yieldPage()
  const {benches,displays}=furniture[islands.indexOf(island)]
  installVending(g,furniture[islands.indexOf(island)],second)
  await yieldPage()
  const seat=once('seat',shell)
  // Everything stands between the two rows of columns, clear of whatever leads
  // up or down.
  for (const z of benches) seating(g,z,5,seat)
  if(!second) benchPost(g,benches[benches.length-1])
  if(!second) {
    newspaper(g)
    umbrella(g,2.2,-18.24,Math.PI/2)
    umbrella(g,-.171,paperZ+1.487,-Math.PI/2)
  }
  displays.forEach((z,i)=>display(g,z,prints,(i*3+(second?1:2))%4))
}
