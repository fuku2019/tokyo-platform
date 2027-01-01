// npm run city
// Places the real buildings around Akihabara Station in the scene. Their
// outlines and roofs come from Project PLATEAU, a survey published by Japan's
// Ministry of Land, Infrastructure, Transport and Tourism under CC BY 4.0. The
// tiles are downloaded once, into .cache/plateau. Writes src/cityPlan.ts.
import {createWriteStream, existsSync, readFileSync, renameSync, writeFileSync} from 'node:fs'
import {mkdir} from 'node:fs/promises'
import {Readable} from 'node:stream'
import {pipeline} from 'node:stream/promises'

const tiles=['53394631','53394632','53394641','53394642']
const cache='.cache/plateau/'
const catalog='https://api.plateauview.mlit.go.jp/datacatalog/citygml/m:'

async function download(tile) {
  const file=cache+tile+'.gml'
  if(existsSync(file))return
  const {cities}=await (await fetch(catalog+tile)).json()
  const {url}=cities.find(c=>c.cityCode==='13101').files.bldg.find(f=>f.code===tile)
  const response=await fetch(url)
  if(!response.ok)throw Error(response.status+' '+url)
  await pipeline(Readable.fromWeb(response.body),createWriteStream(file+'.part'))
  renameSync(file+'.part',file)
}

// The scene follows the tracks: +Z runs north beside tracks 2 and 3, +X west.
// x is measured from the middle of platforms 1 and 2, z from a point 15.2 m
// south of the line between tracks 5 and 6, as in layout.ts.
const lat0=35.6984, lon0=139.773, metre=6378137*Math.PI/180
const north=[.103805760,.994597589], west=[-.994597589,.103805760]
function place(lat,lon) {
  const e=(lon-lon0)*metre*Math.cos(lat0*Math.PI/180), n=(lat-lat0)*metre
  return [e*west[0]+n*west[1]-3.978,e*north[0]+n*north[1]+18.27]
}

// Both platforms and how far their outer edges come in, as in layout.ts: the
// centre line, the ends, and [slope, from, to, radius] to the south and north
const platforms=[
  {x:0,out:1,from:-64,to:165.5,bends:[[.09,59.8,125.4,15],[.085,94.2,163.6,12]]},
  {x:-15.78,out:-1,from:-112,to:127.5,bends:[[.064,50.2,142.4,15],[.095,91.5,153.6,12]]},
]
const ramp=(t,r)=>Math.max(0,Math.min(2*r,t+r))**2/(4*r)+Math.max(0,t-r)
const pull=({bends},z)=>{
  const [k,from,to,r]=bends[z<0?0:1], at=Math.abs(z)
  return k*(ramp(at-from,r)-ramp(at-to,r))
}
// Distance along the tracks to the nearer end of the platforms
const beyond=z=>Math.max(0,-112-z,z-165.5)

function read(tile) {
  const text=readFileSync(cache+tile+'.gml','latin1')
  const found=[]
  const ring=s=>{
    const v=s.split(' ').map(Number), points=[]
    for(let i=0;i+5<v.length;i+=3)points.push(place(v[i],v[i+1]))
    return {points,top:Math.max(...v.filter((_,i)=>i%3===2)),bottom:Math.min(...v.filter((_,i)=>i%3===2))}
  }
  const list=(s,from=0)=>{
    const a=s.indexOf('<gml:posList',from)
    if(a<0)return
    const b=s.indexOf('>',a)+1, c=s.indexOf('<',b)
    return s.slice(b,c).trim()
  }
  for(let a=text.indexOf('<bldg:Building ');a>=0;a=text.indexOf('<bldg:Building ',a+9)) {
    const s=text.slice(a,text.indexOf('</bldg:Building>',a))
    const outline=list(s,Math.max(0,s.indexOf('<bldg:lod0')))
    if(!outline)continue
    const {points}=ring(outline)
    if(points.every(([x,z])=>Math.hypot(x+7.9,beyond(z))>250))continue
    const roofs=[...s.matchAll(/<bldg:RoofSurface[^]*?<\/bldg:RoofSurface>/g)].map(m=>ring(list(m[0])))
    const floor=[...s.matchAll(/<bldg:GroundSurface[^]*?<\/bldg:GroundSurface>/g)].map(m=>ring(list(m[0])).bottom)
    if(!roofs.length || !floor.length)continue
    const storeys=+(/storeysAboveGround>(\d+)/.exec(s)?.[1]??0)
    found.push({
      id:/gml:id="[^"]*?(\w{6})"/.exec(s)[1], points, roofs, ground:Math.min(...floor),
      height:+(/measuredHeight[^>]*>([\d.]+)/.exec(s)?.[1]??0), storeys:storeys>0&&storeys<99?storeys:0,
    })
  }
  return found
}

const inside=(ring,x,z)=>{
  let odd=false
  for(let i=0,j=ring.length-1;i<ring.length;j=i++) {
    const [ax,az]=ring[i],[bx,bz]=ring[j]
    if((az>z)!==(bz>z) && x<(bx-ax)*(z-az)/(bz-az)+ax)odd=!odd
  }
  return odd
}
const areaOf=r=>Math.abs(r.reduce((s,[x,z],i)=>{const [u,v]=r[(i+1)%r.length];return s+x*v-u*z},0))/2

// Kept clear for the railways and the line overhead, which the scene builds.
const railway=(x,z)=>x>-49.4 && x<9.3-pull(platforms[0],z) && z>-215 && z<275 || Math.abs(z-15.2)<5.4 ||
  x>-72 && x<39.4 && z>4.6 && z<26 || x>-54 && x<22 && z>-4 && z<30.2 || x>-37 && x<16.2 && z>=30.2 && z<33

// The commonest direction of the walls, weighted by their length.
function heading(points) {
  let c=0,s=0
  points.forEach(([x,z],i)=>{
    const [u,v]=points[(i+1)%points.length], a=Math.atan2(v-z,u-x)*4, l=(u-x)**2+(v-z)**2
    c+=l*Math.cos(a);s+=l*Math.sin(a)
  })
  return Math.atan2(s,c)/4
}

// Largest rectangle of set cells, as [column, row, columns, rows].
function largest(mask,nu,nv) {
  const run=new Int32Array(nu+1)
  let best=[0,0,0,0]
  for(let j=0;j<nv;j++) {
    for(let i=0;i<nu;i++)run[i]=mask[j*nu+i]?run[i]+1:0
    const stack=[]
    for(let i=0;i<=nu;i++) {
      let from=i
      while(stack.length && stack[stack.length-1][1]>=run[i]) {
        const [at,tall]=stack.pop()
        if(tall*(i-at)>best[2]*best[3])best=[at,j-tall+1,i-at,tall]
        from=at
      }
      stack.push([from,run[i]])
    }
  }
  return best
}

// Drop everything narrower than about 2 m, such as parapets.
function open(mask,nu,nv,r) {
  const pass=(m,keep)=>{
    const out=new Uint8Array(m.length)
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++) {
      let hit=!keep
      for(let b=-r;b<=r && hit===!keep;b++)for(let a=-r;a<=r;a++) {
        const set=i+a>=0&&i+a<nu&&j+b>=0&&j+b<nv&&m[(j+b)*nu+i+a]
        if(keep?set:!set){hit=keep;break}
      }
      out[j*nu+i]=hit?1:0
    }
    return out
  }
  return pass(pass(mask,false),true)
}

function components(mask,nu,nv) {
  const seen=new Uint8Array(mask.length), all=[]
  for(let k=0;k<mask.length;k++) {
    if(!mask[k]||seen[k])continue
    const cells=[k];seen[k]=1
    for(let n=0;n<cells.length;n++) {
      const c=cells[n],i=c%nu,j=(c-i)/nu
      for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]) {
        const q=(j+b)*nu+i+a
        if(i+a>=0&&i+a<nu&&j+b>=0&&j+b<nv&&mask[q]&&!seen[q]){seen[q]=1;cells.push(q)}
      }
    }
    const part=new Uint8Array(mask.length)
    for(const c of cells)part[c]=1
    all.push({part,count:cells.length})
  }
  return all
}

// Cells that a part encloses on all sides.
function enclosed(part,nu,nv) {
  const outside=new Uint8Array(part.length), open=[]
  const visit=(i,j)=>{
    const k=j*nu+i
    if(i>=0&&i<nu&&j>=0&&j<nv&&!part[k]&&!outside[k]){outside[k]=1;open.push(k)}
  }
  for(let i=0;i<nu;i++){visit(i,0);visit(i,nv-1)}
  for(let j=0;j<nv;j++){visit(0,j);visit(nu-1,j)}
  for(let n=0;n<open.length;n++) {
    const i=open[n]%nu, j=(open[n]-i)/nu
    visit(i+1,j);visit(i-1,j);visit(i,j+1);visit(i,j-1)
  }
  return part.reduce((n,m,k)=>n+(m||outside[k]?0:1),0)
}

// Split a building into upright boxes: storeys of equal outline from the
// bottom up, each covered by a few rectangles.
function boxes(b) {
  const angle=heading(b.points), c=Math.cos(angle), s=Math.sin(angle)
  const local=([x,z])=>[x*c+z*s,-x*s+z*c]
  const at=b.points.map(local), us=at.map(p=>p[0]), vs=at.map(p=>p[1])
  const u0=Math.min(...us), v0=Math.min(...vs), du=Math.max(...us)-u0, dv=Math.max(...vs)-v0
  const cell=Math.min(1.5,Math.max(.4,Math.sqrt(areaOf(b.points))/60))
  const nu=Math.max(1,Math.round(du/cell)), nv=Math.max(1,Math.round(dv/cell)), cu=du/nu, cv=dv/nv
  const heights=new Float32Array(nu*nv).fill(-1)
  const roofs=b.roofs.map(r=>({points:r.points.map(local),top:r.top-b.ground}))
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++) {
    const u=u0+(i+.5)*cu, v=v0+(j+.5)*cv, x=u*c-v*s, z=u*s+v*c
    if(!inside(at,u,v) || railway(x,z))continue
    let h=-1
    for(const r of roofs)if(r.top>h && inside(r.points,u,v))h=r.top
    heights[j*nu+i]=h<0?b.height:h
  }
  const out=[]
  const radius=Math.max(1,Math.round(.9/cell)), unit=cu*cv
  const level=(mask,base,depth)=>{
    if(depth)mask=mask.map((m,k)=>m && heights[k]>base+1?1:0)
    const values=[]
    for(let k=0;k<mask.length;k++)if(mask[k])values.push(heights[k])
    if(values.length*unit<8)return
    values.sort((p,q)=>p-q)
    // Follow the roof upwards while most of it steps up by less than a storey
    // or two, or while the lower part is no more than a ledge.
    let flat=values[Math.floor(values.length*.12)], own, higher, total, count
    for(let i=0;i<4;i++) {
      own=mask.map((m,k)=>m && heights[k]>flat-(i?6:2.2)?1:0)
      higher=open(own.map((m,k)=>m && heights[k]>flat+2?1:0),nu,nv,radius)
      total=own.reduce((n,m)=>n+m,0);count=higher.reduce((n,m)=>n+m,0)
      if(count<total*.6)break
      const above=values.filter(h=>h>flat+2), next=above[Math.floor(above.length*.12)]
      if(next>flat+6 && count<total*.85)break
      if(next>flat+6)mask=higher
      flat=next
    }
    if(flat<base+1)return
    // Small upper parts do not count as storeys of their own.
    let parts=depth<3?components(higher,nu,nv).filter(({count})=>count*unit>Math.max(9,.03*total*unit)):[]
    // A screen all the way round hides the roof, so the building ends there.
    let screen=0
    parts=parts.filter(({part,count})=>{
      if(enclosed(part,nu,nv)<count)return true
      const tall=[...heights].filter((h,k)=>part[k]).sort((p,q)=>p-q)
      screen=Math.max(screen,tall[Math.floor(tall.length*.75)])
      return false
    })
    higher=mask.map((m,k)=>parts.some(({part})=>part[k])?1:0)
    // Parapets and screens on or just inside the edge raise the outline of the
    // roof.
    const inset=Math.max(1,Math.round(Math.min(2.6,.09*Math.sqrt(total*unit))/cell))
    const edge=(i,j)=>{
      let h=-1
      for(let y=Math.max(0,j-inset);y<=Math.min(nv-1,j+inset);y++)for(let x=Math.max(0,i-inset);x<=Math.min(nu-1,i+inset);x++)
        if(own[y*nu+x] && !higher[y*nu+x])h=Math.max(h,heights[y*nu+x])
      return h
    }
    const rim=[]
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++) {
      const k=j*nu+i
      if(own[k] && !higher[k] && (!i||!j||i===nu-1||j===nv-1||!own[k-1]||!own[k+1]||!own[k-nu]||!own[k+nu]))rim.push(edge(i,j))
    }
    rim.sort((p,q)=>p-q)
    const top=Math.max(flat,screen,rim[Math.floor(rim.length*.55)]??0), rest=own.slice()
    const cover=(rest,[i,j,w,h],from,to)=>{
      for(let y=j;y<j+h;y++)for(let x=i;x<i+w;x++)rest[y*nu+x]=0
      const u=u0+(i+w/2)*cu, v=v0+(j+h/2)*cv
      out.push({id:b.id,x:u*c-v*s,z:u*s+v*c,angle,w:w*cu,d:h*cv,base:from,h:to,storeys:b.storeys})
    }
    let left=total
    const slivers=new Uint8Array(rest.length)
    for(let n=0;n<14 && left>total*.03;n++) {
      const found=largest(rest,nu,nv), [i,j,w,h]=found
      if(w*h*unit<Math.max(6,total*unit*.012))break
      left-=w*h
      if(Math.min(w*cu,h*cv)>1.8)cover(rest,found,base,top)
      else for(let y=j;y<j+h;y++)for(let x=i;x<i+w;x++) {
        rest[y*nu+x]=0
        slivers[y*nu+x]=1
      }
    }
    for(let k=0;k<rest.length;k++)rest[k]|=slivers[k]
    // Walls that rise above the rest of the roof on some sides only, and
    // curved ones too narrow for the rectangles above
    for(const [thin,from] of [[own.map((m,k)=>m && !higher[k] && heights[k]>top+1.2?1:0),top],[rest,base]]) {
      if(from===base && !depth)continue
      for(let n=0;n<12;n++) {
        const found=largest(thin,nu,nv), [i,j,w,h]=found
        if(Math.max(w*cu,h*cv)<4 || w*h*unit<4)break
        const tall=[]
        for(let y=j;y<j+h;y++)for(let x=i;x<i+w;x++)tall.push(heights[y*nu+x])
        cover(thin,found,from,tall.sort((p,q)=>p-q)[tall.length>>1])
      }
    }
    for(const {part} of parts)level(part,top,depth+1)
  }
  level(heights.map(h=>h>=0?1:0),0,0)
  return out
}

// The shops west of track 1 fill the space below the upper station, whose
// roof covers them in reality. [x from, to, z from, to, base, height]
const station=[
  [17.1,38.6,-3.3,30,0,12.7],[17.1,53,26.2,33.4,0,19.6],[21.7,39.3,-2.2,4.5,0,19],
  [39.6,94,5.2,9.7,0,19.7],[39.6,94,20.8,26.1,0,19.3],
].map(([x0,x1,z0,z1,base,h])=>({id:'atre',x:(x0+x1)/2,z:(z0+z1)/2,angle:0,w:x1-x0,d:z1-z0,base,h,storeys:5}))
const stationIds=['4ab5a1','d43487','d4bc68','4ba966','cb3c27','1f8449','28d0a1','026207','5277f0','6ddee5']

// The evening sun of 2026 passes over these buildings. They keep their place
// and outline, but end just below the rays that reach the platforms around the
// stairs to the upper station.
const lowered=new Set(['666d52','e18ba7','ac9619','09c8c4','72603e','0d77e2','877479','23965a','atre','ee84f8','68fc55','cbd82b'])
const sun=[.55,.245,-.8]
const street=7.5
const centres=[0,-15.78]
const floor=centres.flatMap(c=>[-3,-1,1,2.5,3.9].flatMap(x=>Array.from({length:97},(_,i)=>[c+x,i-48])))

// Where a line on the ground plan enters and leaves a box.
function cross(b,ox,oz,dx,dz) {
  const px=ox-b.x, pz=oz-b.z
  let t0=0,t1=Infinity
  for(const [p,d,half] of [[px*b.c+pz*b.s,dx*b.c+dz*b.s,b.w/2],[pz*b.c-px*b.s,dz*b.c-dx*b.s,b.d/2]]) {
    if(Math.abs(d)<1e-9){if(Math.abs(p)>=half)return;continue}
    const a=(-half-p)/d, e=(half-p)/d
    t0=Math.max(t0,Math.min(a,e));t1=Math.min(t1,Math.max(a,e))
  }
  if(t1>t0)return [t0,t1]
}
const ceiling=list=>Math.min(...list.flatMap(b=>floor.map(([x,z])=>cross(b,x,z,sun[0],sun[2])).filter(Boolean).map(([t])=>street+t*sun[1])))

// Everything that can be seen from the lower platforms, from head height and
// from a raised camera. The walls beside the outer tracks and the
// railways further east hide the streets.
const eyes=platforms.flatMap(p=>{
  const n=Math.round((p.to-p.from-4)/8)
  return Array.from({length:n+1},(_,i)=>p.from+2+i*(p.to-p.from-4)/n).flatMap(z=>
    [-3.8,0,3.8-pull(p,z)].flatMap(x=>[1.6,2.7].map(y=>[p.x+p.out*x,y,z])))
})
const walls=[[8.5,.05],[-24.6,1.2],[-34.2,.3],[-48.9,.9]]
const reach=240, density=.0076

function survey(all) {
  for(const b of all) {
    b.c=Math.cos(b.angle);b.s=Math.sin(b.angle)
    const {c,s}=b
    b.faces=[[c,s,b.w/2,b.d],[-s,c,b.d/2,b.w],[-c,-s,b.w/2,b.d],[s,-c,b.d/2,b.w]].map(([nx,nz,out,wide])=>({nx,nz,out,wide,seen:0,low:Infinity}))
    b.radius=Math.hypot(b.w,b.d)/2
  }
  for(const [ex,ey,ez] of eyes) {
    walls[0][0]=8.5-pull(platforms[0],ez)
    walls[1][0]=-24.6+pull(platforms[1],ez)
    const list=all.map(b=>{
      const dx=b.x-ex,dz=b.z-ez,r=Math.hypot(dx,dz)
      return {b,r,ux:dx/r,uz:dz/r,near:r-b.radius}
    }).sort((p,q)=>p.near-q.near)
    for(const {b} of list)for(const f of b.faces) {
      const fx=b.x+f.nx*f.out, fz=b.z+f.nz*f.out
      if((ex-fx)*f.nx+(ez-fz)*f.nz<=.05)continue
      const cols=Math.min(9,Math.max(2,Math.ceil(f.wide/4))), rows=Math.min(16,Math.max(2,Math.ceil((b.h-b.base)/3)))
      const size=f.wide/cols*(b.h-b.base)/rows
      for(let i=0;i<cols;i++) {
        const t=((i+.5)/cols-.5)*f.wide, px=fx-f.nz*t+f.nx*.02, pz=fz+f.nx*t+f.nz*.02
        const dx=px-ex, dz=pz-ez, r=Math.hypot(dx,dz)
        if(r>reach)continue
        // The steepest thing in front decides how much of this column shows.
        let slope=-9
        for(const [x,y] of walls) {
          const q=(x-ex)/dx
          if(q>0&&q<1)slope=Math.max(slope,(y-ey)/q)
        }
        for(const o of list) {
          if(o.near>r)break
          const along=dx*o.ux+dz*o.uz, off=Math.abs(dx*o.uz-dz*o.ux)/r
          if(along<0&&o.r>o.b.radius || off*o.r>o.b.radius)continue
          const hit=cross(o.b,ex,ez,dx,dz)
          if(!hit||hit[0]>=.9995||hit[1]<=0)continue
          const q=Math.max(hit[0],1e-6), top=(o.b.h-street-ey)/(o.b.h-street>ey?q:Math.min(1,hit[1]))
          if(o.b.base<.1||(o.b.base-street-ey)/q<=slope+.01)slope=Math.max(slope,top)
        }
        const facing=((ex-px)*f.nx+(ez-pz)*f.nz)/r
        for(let j=0;j<rows;j++) {
          const y=b.base+(j+.7)/rows*(b.h-b.base)-street-ey
          if(y<slope)continue
          f.low=Math.min(f.low,Math.max(y+ey+street-.7*(b.h-b.base)/rows,slope+ey+street))
          f.sum=(f.sum??0)+size*facing/(r*r+y*y)*Math.exp(-((density*r)**2))
        }
      }
      f.seen=Math.max(f.seen,f.sum??0);f.sum=0
    }
  }
}

async function main() {
  await mkdir(cache,{recursive:true})
  await Promise.all(tiles.map(download))
  const known=new Set(stationIds)
  const surveyed=tiles.flatMap(read).filter(b=>!known.has(b.id) && known.add(b.id))
  const all=surveyed.flatMap(boxes).concat(station)
  for(const b of all){b.c=Math.cos(b.angle);b.s=Math.sin(b.angle)}
  const before=new Map()
  for(const id of lowered) {
    const list=all.filter(b=>b.id===id)
    if(!list.length)throw Error('Missing '+id)
    before.set(id,Math.max(...list.map(b=>b.h)))
    if(id==='atre')for(const b of list)b.h=Math.min(b.h,ceiling([b]))
    else {
      const top=ceiling(list)
      for(const b of list)b.h=Math.min(b.h,top)
    }
  }
  const kept=all.filter(b=>b.h>b.base+.8)
  const shaded=([x,z])=>kept.some(b=>{
    const hit=cross(b,x,z,sun[0],sun[2])
    return hit && b.h-street>hit[0]*sun[1]+.01 && b.base-street<hit[1]*sun[1]
  })
  console.log('Sun on',(100*floor.filter(at=>!shaded(at)).length/floor.length).toFixed(1)+'% of the floors')
  console.log('lowered',[...before].map(([id,h])=>`${id} ${h.toFixed(1)}->${Math.max(...kept.filter(b=>b.id===id).map(b=>b.h)).toFixed(1)}`).join(', '))
  survey(kept)
  return {surveyed,kept}
}

// Buildings that city.ts gives a look of their own.
const names={
  '666d52':'hotel',ac9619:'hobby','9689e0':'plaza',b58957:'daibiru','130c25':'udx','077aa9':'camera','44f9cb':'hankyu',
  '5894e8':'centre','4d26af':'beside',ed14de:'tower','09c8c4':'arcade',f055dd:'motor','4ecbca':'abe',atre:'atre',e18ba7:'lift',
}

// Turn each box so that the side seen most becomes its front.
function lot(b) {
  const order=b.faces.map((f,i)=>i).sort((i,j)=>b.faces[j].seen-b.faces[i].seen)
  const i=order[0], front=b.faces[i], visible=f=>f.seen>3e-6
  // Seen from the front, +x lies on the left of the outline in the plan.
  const right=b.faces[(i+3)%4], left=b.faces[(i+1)%4], rear=b.faces[(i+2)%4]
  const low=Math.max(b.base,Math.min(...b.faces.filter(visible).map(f=>f.low))-1)
  const x=b.x+front.nx*front.out, z=b.z+front.nz*front.out
  const near=Math.hypot(Math.max(0,x-4,-20-x),beyond(z))
  const sides=(visible(right)?1:0)+(visible(left)?2:0)+(visible(rear)?4:0)
  const detail=near<85 && front.seen>4e-3 && b.base<1 ? lowered.has(b.id) ? 2 : 1 : 0
  const num=(v,n=1)=>+v.toFixed(n)
  return [names[b.id]??b.id,num(x,2),num(z,2),num(Math.atan2(front.nx,front.nz),4),num(front.wide,2),num(2*front.out,2),
    num(b.base),num(b.h),num(low),sides,detail,b.storeys]
}

function write(kept) {
  const shown=kept.filter(b=>b.faces.reduce((n,f)=>n+f.seen,0)>2.5e-5)
  const lots=shown.map(lot).sort((p,q)=>q[10]-p[10]||p[1]-q[1]||p[2]-q[2])
  writeFileSync('src/cityPlan.ts',`// Written by scripts/city.mjs from the building survey of Project PLATEAU
// (Ministry of Land, Infrastructure, Transport and Tourism, CC BY 4.0).
// Only what can be seen from the lower platforms is listed.
export type Lot = [
  name: string,
  // Middle of the front at street level, and the turn that faces it to +Z.
  x: number, z: number, turn: number, width: number, depth: number,
  // Heights above the street. Nothing below the last one can be seen.
  base: number, top: number, low: number,
  // Other sides in view: 1 right, 2 left, 4 rear.
  sides: number,
  // Whether the building stands close enough to need more than a print. Nothing
  // may rise from a roof marked 2, which lies just below the evening sun.
  close: number,
  storeys: number,
]
export const lots: Lot[] = [
${lots.map(l=>'  '+JSON.stringify(l).replaceAll('"',"'").replaceAll(',',', ')).join(',\n')},
]
`)
  console.log(lots.length,'boxes of',new Set(shown.map(b=>b.id)).size,'buildings,',lots.filter(l=>l[10]).length,'in detail')
}

export {main,boxes,cross,street}
if(process.argv[1].endsWith('city.mjs'))write((await main()).kept)
