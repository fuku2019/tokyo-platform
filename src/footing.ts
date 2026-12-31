import { MathUtils, type Vector2, type Vector3 } from 'three'
import { lowerSlope, shaftCeiling, upperSlope } from './climb'
import { across, bridge, climb, islandAt, islands, islandSpan, localX, sobu, stairs, subway } from './layout'
import { obstacles, upperObstacles } from './parts'
import { transit } from './transit'

const {clamp}=MathUtils
const radius=.248
const side=3.433
const rail=.6
const doorway=subway.north-radius
const shaft={x:.96,z:(stairs.top+stairs.opening)/2,d:(stairs.top-stairs.opening)/2}

// The slope through the middle of each tread, down to the subway floor.
const slope=(z:number)=>clamp(((z-stairs.head)/stairs.tread-.5)*stairs.rise,stairs.floor,0)
// Underside of the slab, falling with the last flight to the subway ceiling.
const soffit=(z:number)=>MathUtils.mapLinear(clamp(z,subway.north,stairs.opening),
  subway.north,stairs.opening,stairs.floor+subway.height,-1.86)

// The way up, as rectangles for the middle of the body: [x, x, u, u], where u
// is the distance from the line overhead. Neighbours overlap where one leads
// into the next. Both sides of the line have the same plan.
const foot=climb.foot+.15
const margin=.3
type Plan=[number,number,number,number]
const [east,west]=sobu.open
const wells=islands.map(({x})=>({x,from:x+climb.arrival,to:x+climb.half+.14}))
const plans:Plan[]=wells.flatMap(({x,from}):Plan[]=>[
  [x-climb.half+margin,x+climb.half-margin,sobu.lane+margin+.05,foot+.3],
  [from-1.6,x+climb.half-margin,sobu.lane+margin+.05,sobu.side-margin],
])
plans.push([east+margin,west-margin,sobu.edge+1,sobu.lane-margin])
wells.map(({to},i):Plan=>[to+margin,(i?wells[i-1].from:west)-margin,sobu.edge+1,sobu.side-margin])
  .concat([[east+margin,wells[wells.length-1].from-margin,sobu.edge+1,sobu.side-margin]])
  .forEach(plan=>plans.push(plan))

// Height of the floor on the way up. The landings lie at the head of the
// first flight, the second one ends level with the upper platforms.
function rise(x:number,u:number){
  if(u>sobu.side)return lowerSlope(u)
  const well=wells.find(({from,to})=>x>from-.2&&x<to)
  return well&&u>sobu.lane?upperSlope(x-well.x):sobu.deck
}

// The subway runs directly below the platforms, so the walking space can't be
// told from x and z alone. Each era has its own way across, and neither exists
// in the other: both are closed while the years are changing.
export const footing={
  area:'platform' as 'platform'|'below'|'bridge'|'above',
  height:0,
  get solid(){return this.area==='platform'},
  get stairsOpen(){return !transit.future && transit.age.value===0 && transit.seconds<0},
  get bridgeOpen(){return transit.future && transit.age.value===1 && transit.seconds<0},
  restart(){
    this.area='platform'
    this.height=0
  },

  constrain(p:Vector2,last:Vector2){
    if(this.area==='below')this.descend(p,last)
    else if(this.area==='above')this.climb(p,last)
    else this.cross(p,last)
    this.height=this.area==='below'?slope(p.y):this.area==='above'?rise(p.x,across(p.y)):0
  },

  descend(p:Vector2,last:Vector2){
    if(p.y>=stairs.top){
      this.area='platform'
      return
    }
    const centre=islandAt(p.x).x
    p.y=Math.max(p.y,subway.south+radius)
    p.x=clamp(p.x,subway.east+radius,subway.west-radius)
    if(p.y<=doorway)return
    // Walk along the wall until the foot of a flight, then between its rails.
    if(last.y>doorway || Math.abs(p.x-centre)<=rail)p.x=clamp(p.x,centre-rail,centre+rail)
    else p.y=doorway
  },

  climb(p:Vector2,last:Vector2){
    const side=Math.sign(last.y-sobu.z)
    for(const {x,z,w,d} of upperObstacles)if(rise(p.x,across(p.y))===sobu.deck)push(p,x,z,w,d)
    // Slide along the outline of whichever rectangles hold the last step.
    const u=Math.max(0,(p.y-sobu.z)*side), from=across(last.y)
    let nearest=Infinity, x=last.x, v=from
    for(const [x0,x1,u0,u1] of plans){
      if(last.x<x0-.01||last.x>x1+.01||from<u0-.01||from>u1+.01)continue
      const px=clamp(p.x,x0,x1),pu=clamp(u,u0,u1)
      const d=(px-p.x)**2+(pu-u)**2
      if(d<nearest){nearest=d;x=px;v=pu}
    }
    p.set(x,sobu.z+side*v)
    if(v>foot)this.area='platform'
  },

  cross(p:Vector2,last:Vector2){
    p.y=clamp(p.y,-53.34,53.34)
    const {x:centre,inner}=islandAt(p.x)
    const inward=(p.x-centre)*inner
    const onBridge=this.bridgeOpen && Math.abs(p.y-bridge.z)<bridge.half-(this.area==='bridge'?0:.2)
    if(this.area==='bridge' || (onBridge && inward>side)){
      this.area=inward>side?'bridge':'platform'
      if(this.area==='bridge'){
        p.y=clamp(p.y,bridge.z-bridge.half+.28,bridge.z+bridge.half-.28)
        return
      }
    }
    p.x=clamp(p.x,centre-side,centre+side)
    if(p.y<stairs.top && p.y>stairs.opening && Math.abs(p.x-centre)<.8 && this.stairsOpen){
      this.area='below'
      p.x=clamp(p.x,centre-rail,centre+rail)
      return
    }
    const u=across(p.y)
    if(u>sobu.side && u<foot && Math.abs(p.x-centre)<climb.half-margin+.15 && across(last.y)>foot-.5 && this.stairsOpen){
      this.area='above'
      p.x=clamp(p.x,centre-climb.half+margin,centre+climb.half-margin)
      return
    }
    for(const {x,z,w,d} of obstacles)push(p,x,z,w,d)
    // Neither flight can be entered while the years change, or in 2126.
    if(!this.stairsOpen)for(const s of [-1,1]){
      push(p,centre,sobu.z+s*(foot+sobu.lane)/2,climb.half,(foot-sobu.lane)/2)
    }
    if(!this.stairsOpen)push(p,centre,shaft.z,shaft.x,shaft.d)
  },

  // Space available to a camera that follows the viewer up or down the stairs.
  contains({x,y,z}:Vector3){
    if(this.area==='above')return this.overhead(x,y,across(z))
    if(z>stairs.top || y>.18)return y>.18 && y<2.96 && Math.abs(localX(x))<4.22
    if(z<=subway.north){
      return y>stairs.floor+.18 && y<stairs.floor+subway.height-.12 &&
        z>subway.south+.12 && x>subway.east+.12 && x<subway.west-.12
    }
    return Math.abs(localX(x))<.86 && y>slope(z)+.18 && (z>stairs.opening || y<soffit(z)-.12)
  },

  overhead(x:number,y:number,u:number){
    const local=Math.abs(localX(x))
    // Back on the platform, behind somebody on the lowest steps.
    if(u>climb.foot-.2 && y<2.96)return y>.18 && local<4.22
    if(u>sobu.side-.05)return local<climb.half-.1 && y>lowerSlope(u)+.18 && y<shaftCeiling(u)-.1
    if(x<east+.15||x>west-.15||y>11.25)return false
    if(u>sobu.lane-.02 && u<sobu.side && wells.some(({from,to})=>x>from-.1&&x<to-.2))return y>rise(x,u)+.18
    return y>sobu.deck+.18
  },

  // The wreckage continues past the platform edge.
  overBridge(x:number,z:number){
    return this.bridgeOpen && Math.abs(z-bridge.z)<1.3 && x<.5 && x>-islandSpan-.5
  }
}

function push(p:Vector2,x:number,z:number,w:number,d:number){
  const dx=p.x-clamp(p.x,x-w,x+w)
  const dz=p.y-clamp(p.y,z-d,z+d)
  const dist=dx*dx+dz*dz
  if(dist>=radius*radius || dist===0)return
  const away=radius/Math.sqrt(dist)-1
  p.x+=dx*away
  p.y+=dz*away
}
