import * as T from 'three'
import { abs as tslAbs, float, renderGroup, select, texture, uniform, vec2 } from 'three/tsl'
import { yieldPage } from './startup'
import { beyondTSL, deckEdge, hole, islandAt, islands, localX, localXTSL, midline, pull, stairs, start } from './layout'

// The platform datum is the top of the paving. Surface runoff is separated
// from the flooded right of way by the concrete curb.
export const trackLevel=-.5
export const puddleLevel=.008
export const waterExtinction=new T.Vector3(.66,.28,.19)
export const reflectionFloor=uniform(-1000).setGroup(renderGroup)
export const waterSSR=uniform(true)
// Each platform fills half of the mask, from its south end on.
const width=768,length=8192
export const bankLength=240
const {sin,cos,abs,max,min}=Math

// Irregular depressions, with smaller satellite pools along the same cracks.
// Keep a spatial index so the CPU can query exactly the same shapes at heels
// and plant roots as the texture used by the fragment shader.
const pockets=new Map<number,number[][]>()
function pocket(x:number,z:number,r:number,long:number,lean:number){
  const k=r/long
  for(let j=Math.floor(z-long-.7/k);j<=z+long+.7/k;j++){
    if(!pockets.has(j))pockets.set(j,[])
    pockets.get(j)!.push([x,z,r,k,lean])
  }
}
for(const island of islands)for(const side of [-1,1]){
  const {x:centre,seed,range}=island
  for(let i=Math.ceil((range[0]+3)/6.32);i<=(range[1]-3)/6.32;i++){
    const phase=i*4.41+side*2.5+seed
    const z=i*6.32+sin(phase)*.87+(side<0?1.14:0)
    // The narrow ends leave no room for them.
    if(pull(island,z)>2.4)continue
    const x=centre+side*(2.13+.54*sin(phase*1.62))
    // The pools around the starting point are placed by hand.
    if(!seed&&(i===-2||i===-3))continue
    const r=.75+.26*cos(phase*1.41)
    pocket(x,z,r,1.63+.48*sin(phase),.2*cos(phase))
    pocket(x-.67*side,z+.82,.34,.83,-.31)
    pocket(x+.44*side,z-2.41,.34,.44,.17)
  }
}
const near=(x:number,z:number,r:number,long:number,lean:number)=>pocket(x,start.z+z,r,long,lean)
near(2.08,-5.02,1.06,2.14,-.14)
near(1.29,-3.95,.47,.55,.11)
near(2.53,-1.09,.61,.68,0)
near(1.78,-10.16,.72,1.17,.23)
near(2.64,-10.69,.33,.58,.09)
near(-2.17,-3.82,1.02,1.72,.32)
near(-2.76,-1.92,.57,.47,.02)
near(-1.45,-6.71,.38,.51,0)
near(-2.53,-10.11,.91,1.92,-.25)
const empty:number[][]=[]
const pits=islands.map(({pits})=>pits.map(hole))
// In the straight layout of the platforms
export function waterMargin(x:number,z:number){
  let shore=-.66
  for(const [cx,cz,r,k,lean] of pockets.get(Math.floor(z))??empty){
    const dx=x-cx-(z-cz)*lean,dz=(z-cz)*k
    shore=max(shore,r-Math.sqrt(dx*dx+dz*dz))
  }
  if(abs(shore)<.56)shore+=.123*sin(z*4.34+x*3.2)+.081*cos(x*11.53-z*6.48)+
    .046*sin(z*13.7+sin(x*17.9)*2.6)+.033*cos(x*29.4+z*24.6)
  const across=abs(localX(x)),island=islandAt(x),[south,north]=island.range
  let margin=min(shore,3.98-across,north-.43-z,z-south-.43)
  for(const [from,to] of pits[islands.indexOf(island)])margin=min(margin,max(across-stairs.half-.23,z-to-.16,from-.21-z))
  return margin
}

const span=2*deckEdge

// World position of a column in the mask.
export function bankX(texel:number){
  const u=texel/width*2
  return u<1?(u-.5)*span:islands[1].x+(u-1.5)*span
}
// Position along the platform of a row, for the column beside it
export const bankZ=(row:number,texel:number)=>
  row/length*bankLength+islands[texel<width/2?0:1].range[0]

export async function bankTexture(){
  const data=new Uint8Array(width*length)
  for(let j=0;j<length;j++){
    if(j%512===0)await yieldPage()
    for(let i=0;i<width;i++){
      const x=bankX(i+.5),z=bankZ(j+.5,i)
      data[i+width*j]=T.MathUtils.clamp(127.5+waterMargin(x,z)*205,0,255)
    }
  }
  const map=new T.DataTexture(data,width,length,T.RedFormat)
  map.magFilter=map.minFilter=T.LinearFilter
  map.needsUpdate=true
  return map
}

export function waterMarginTSL(bank:T.Texture, p:any) {
  const across=localXTSL(p.x,p.y),second=p.x.lessThan(midline)
  const outside=tslAbs(across).greaterThan(deckEdge).or(beyondTSL(p.x,p.y))
  const along=p.y.sub(select(second,float(islands[1].range[0]),float(islands[0].range[0]))).div(bankLength)
  const uv=vec2(across.div(2*span).add(select(second,float(.75),float(.25))),along)
  return select(outside,float(-.62),texture(bank,uv).r.sub(.5).mul(1.244))
}

// World-space impulses persist when the camera turns away from a footprint.
export const ripples=Array.from({length:6},()=>new T.Vector3(0,0,-10))
let index=0
export function splash(x:number,z:number,t:number){
  ripples[index].set(x,z,t)
  index=(index+1)%ripples.length
}
