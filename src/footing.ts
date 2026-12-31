import { MathUtils, Vector2, type Vector3 } from 'three'
import { lowerSlope, shaftCeiling, upperSlope } from './climb'
import { across, climb, hallDepth, islandAt, islands, islandSpan, localX, openings, sapling, sobu, stairs, subway, wreckFront, type Side } from './layout'
import { obstacles, upperObstacles } from './parts'
import { transit } from './transit'

const {clamp}=MathUtils
const radius=.248
const side=3.433
// How far from the edge a jump across the water can start
const reach=1.9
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
// into the next. The halls reach over the lower flights, so the stairs and the
// upper floor are separate sets.
const foot=climb.foot+.15
const margin=.3
type Plan=[number,number,number,number]
const wells=islands.map(({x})=>({x,from:x+climb.arrival,to:x+climb.half+.14}))
const flights:Plan[]=wells.flatMap(({x,from}):Plan[]=>[
  [x-climb.half+margin,x+climb.half-margin,sobu.lane+margin+.05,foot+.3],
  [from-.9,x+climb.half-margin,sobu.lane+margin+.05,sobu.side-margin],
])
const upper=(s:Side):Plan[]=>{
  const {depth,west,east}=sobu.halls[s]
  const ends=[sobu.east+margin+.35,sobu.west-margin-.35]
  const inner=sobu.edge+1
  // Around the openings over the stairs: beside, between and behind them.
  const gaps=[west,...wells.flatMap(({from,to})=>[to,from]),east]
  const plans:Plan[]=[[ends[0],ends[1],inner,sobu.lane-margin]]
  for(let i=0;i<gaps.length;i+=2)plans.push([gaps[i+1]+margin,gaps[i]-margin,inner,depth-margin])
  plans.push([east+margin,west-margin,sobu.side+.12+margin,depth-margin])
  return plans
}
const floors={[-1]:upper(-1),1:upper(1)} as Record<Side,Plan[]>

// Height of the floor on the way up. The landings lie at the head of the
// first flight, the second one ends level with the upper platforms.
function rise(x:number,u:number){
  if(u>sobu.side)return lowerSlope(u)
  const well=wells.find(({from,to})=>x>from-.2&&x<to)
  return well&&u>sobu.lane?upperSlope(x-well.x):sobu.deck
}

// Whether the doors are gone from an edge beside tracks 2 and 3, leaving room
// for the shoulders. The abandoned train blocks the way further south.
const open=(platform:number,z:number,room:number)=>z>wreckFront+1.5 &&
  openings[platform].some(([from,to])=>z>from+room && z<to-room)

// The subway runs directly below the platforms, so the walking space can't be
// told from x and z alone. Each era has its own way across, and neither exists
// in the other: both are closed while the years are changing.
export const footing={
  area:'platform' as 'platform'|'below'|'water'|'above',
  height:0,
  // On the upper floor rather than on the stairs that lead there.
  upstairs:false,
  get solid(){return this.area==='platform'},
  get stairsOpen(){return !transit.future && transit.age.value===0 && transit.seconds<0},
  get waterOpen(){return transit.future && transit.age.value===1 && transit.seconds<0},
  restart(){
    this.area='platform'
    this.height=0
    this.upstairs=false
  },

  constrain(p:Vector2,last:Vector2){
    if(this.area==='below')this.descend(p,last)
    else if(this.area==='above')this.climb(p,last)
    else this.cross(p,last)
    this.height=this.area==='below'?slope(p.y):this.area!=='above'?0:this.upstairs?sobu.deck:rise(p.x,across(p.y))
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
    const side=Math.sign(last.y-sobu.z) as Side
    const u=Math.max(0,(p.y-sobu.z)*side), from=across(last.y)
    // The head of a flight is the only way from one level to the other.
    const head=wells.find(w=>Math.abs(last.x-w.from)<1)
    if(head && from>sobu.lane && from<sobu.side){
      if(!this.upstairs)this.upstairs=last.x<head.from-margin-.05
      else if(p.x>head.from-margin && last.x>head.from-margin-.02 &&
        u>sobu.lane+margin+.05 && u<sobu.side-margin)this.upstairs=false
    }
    if(this.upstairs)for(const {x,z,w,d} of upperObstacles)push(p,x,z,w,d)
    // Slide along the outline of whichever rectangles hold the last step.
    const v0=Math.max(0,(p.y-sobu.z)*side)
    let nearest=Infinity, x=last.x, v=from
    for(const [x0,x1,u0,u1] of this.upstairs?floors[side]:flights){
      if(last.x<x0-.01||last.x>x1+.01||from<u0-.01||from>u1+.01)continue
      const px=clamp(p.x,x0,x1),pu=clamp(v0,u0,u1)
      const d=(px-p.x)**2+(pu-v0)**2
      if(d<nearest){nearest=d;x=px;v=pu}
    }
    p.set(x,sobu.z+side*v)
    if(!this.upstairs && v>foot)this.area='platform'
  },

  cross(p:Vector2,last:Vector2){
    p.y=clamp(p.y,-53.34,53.34)
    const {x:centre}=islandAt(p.x)
    p.x=clamp(p.x,centre-side,centre+side)
    if(p.y<stairs.top && p.y>stairs.opening && Math.abs(p.x-centre)<.8 && this.stairsOpen){
      this.area='below'
      p.x=clamp(p.x,centre-rail,centre+rail)
      return
    }
    const u=across(p.y)
    if(u>sobu.side && u<foot && Math.abs(p.x-centre)<climb.half-margin+.15 && across(last.y)>foot-.5 && this.stairsOpen){
      this.area='above'
      this.upstairs=false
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
    if(this.area==='above')return this.overhead(x,y,across(z),z<sobu.z?-1:1)
    if(z>stairs.top || y>.18)return y>.18 && y<2.96 && Math.abs(localX(x))<4.22
    if(z<=subway.north){
      return y>stairs.floor+.18 && y<stairs.floor+subway.height-.12 &&
        z>subway.south+.12 && x>subway.east+.12 && x<subway.west-.12
    }
    return Math.abs(localX(x))<.86 && y>slope(z)+.18 && (z>stairs.opening || y<soffit(z)-.12)
  },

  overhead(x:number,y:number,u:number,side:Side){
    if(y>sobu.deck+.18){
      return u<hallDepth(side,x)-.15 && x>sobu.east+.45 && x<sobu.west-.45 && y<11.25
    }
    const local=Math.abs(localX(x))
    // Back on the platform, behind somebody on the lowest steps.
    if(u>climb.foot-.2 && y<2.96)return y>.18 && local<4.22
    if(u>sobu.side-.05)return local<climb.half-.1 && y>lowerSlope(u)+.18 && y<shaftCeiling(u)-.1
    return u>sobu.lane-.02 && wells.some(({from,to})=>x>from-.1&&x<to-.2) && y>rise(x,u)+.18
  },

  // Where a jump from p would come down on the other platform. It has to start
  // near the edge, head across, and pass between the doors on both sides.
  landing(p:Vector2,heading:Vector2){
    if(!this.waterOpen || !this.solid)return
    const from=islands.indexOf(islandAt(p.x)), {x:centre,inner}=islands[from]
    const inward=(p.x-centre)*inner, ahead=heading.x*inner
    if(inward<side-reach || ahead<.5*heading.length())return
    const to=islands[1-from], x=to.x+to.inner*(side-.2)
    const width=Math.abs(x-p.x)
    const doors=(3.9-inward)/width
    const wish=clamp(heading.y/ahead,-.4,.4)*width
    // Bend the jump towards an opening that is almost straight ahead.
    for(let i=0;i<=16;i++)for(const s of i?[1,-1]:[1]){
      const dz=wish+s*i*.15
      if(Math.abs(p.y+dz*Math.abs(sapling.x-p.x)/width-sapling.z)<1)continue
      if(!open(from,p.y+dz*doors,.3) || !open(1-from,p.y+dz*(1-(3.9-side+.2)/width),.3))continue
      const end=new Vector2(x,p.y+dz)
      if(clear(p,end,(side-inward)/width))return end
    }
  },

  // The lens may follow over the water wherever no doors are in the way.
  overWater(x:number,z:number){
    if(!this.waterOpen || x>=0 || x<=-islandSpan)return false
    return open(islands.indexOf(islandAt(x)),z,.1)
  }
}

// Nothing stands between the viewer and the edge of the platform.
function clear(p:Vector2,end:Vector2,edge:number){
  for(let t=0;t<=edge;t+=.01){
    const x=p.x+(end.x-p.x)*t, z=p.y+(end.y-p.y)*t
    if(obstacles.some(o=>Math.abs(x-o.x)<o.w+radius && Math.abs(z-o.z)<o.d+radius))return false
  }
  return true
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
