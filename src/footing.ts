import { MathUtils, type Vector2, type Vector3 } from 'three'
import { bridge, islandAt, islandSpan, localX, stairs, subway } from './layout'
import { obstacles } from './parts'
import { transit } from './transit'

const {clamp}=MathUtils
const radius=.248
const side=3.433
const rail=.6
const doorway=subway.north-radius
const shaft={x:.96,z:(stairs.top+stairs.opening)/2,d:(stairs.top-stairs.opening)/2}

// The slope through the middle of each tread, down to the subway floor.
const slope=(z:number)=>clamp(((z+12)/stairs.tread-.5)*stairs.rise,stairs.floor,0)
// Underside of the slab, falling with the last flight to the subway ceiling.
const soffit=(z:number)=>MathUtils.mapLinear(clamp(z,subway.north,stairs.opening),
  subway.north,stairs.opening,stairs.floor+subway.height,-1.86)

// The subway runs directly below the platforms, so the walking space can't be
// told from x and z alone. Each era has its own way across, and neither exists
// in the other: both are closed while the years are changing.
export const footing={
  area:'platform' as 'platform'|'below'|'bridge',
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
    else this.cross(p)
    this.height=this.area==='below'?slope(p.y):0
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

  cross(p:Vector2){
    p.y=clamp(p.y,-53.34,53.34)
    const {x:centre,inner}=islandAt(p.x)
    const across=(p.x-centre)*inner
    const onBridge=this.bridgeOpen && Math.abs(p.y-bridge.z)<bridge.half-(this.area==='bridge'?0:.2)
    if(this.area==='bridge' || (onBridge && across>side)){
      this.area=across>side?'bridge':'platform'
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
    for(const {x,z,w,d} of obstacles)push(p,x,z,w,d)
    if(!this.stairsOpen)push(p,centre,shaft.z,shaft.x,shaft.d)
  },

  // Space available to a camera that follows the viewer down the stairs.
  contains({x,y,z}:Vector3){
    if(z>stairs.top || y>.18)return y>.18 && y<2.96 && Math.abs(localX(x))<4.22
    if(z<=subway.north){
      return y>stairs.floor+.18 && y<stairs.floor+subway.height-.12 &&
        z>subway.south+.12 && x>subway.east+.12 && x<subway.west-.12
    }
    return Math.abs(localX(x))<.86 && y>slope(z)+.18 && (z>stairs.opening || y<soffit(z)-.12)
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
