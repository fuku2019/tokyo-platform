import { MathUtils, type Vector2 } from 'three'
import { lowerSlope, upperSlope } from './climb'
import { along, arrivals, bend, climb, climbed, deckEdge, eastEdge, hole, islandAt, islands, islandSpan, limits, localX, openings, pull, sobu, stairs, straighten, westEdge, wreckFront, type Island, type Side } from './layout'
import { obstacles, sunken, upperObstacles } from './parts'
import { transit } from './transit'

const {clamp,smoothstep}=MathUtils
const radius=.248
const side=3.433
// Distance from the centre line of a platform towards one of its sides, as if
// the platform were straight. It holds for everything beyond the paving.
const reach=(island:Island,s:Side,x:number,z:number)=>
  (x-island.x)*s+(s===island.inner?0:pull(island,z))
const across=(p:Vector2)=>Math.abs(localX(straighten(p.x,p.y)))
// The fences at both ends stop the body a little earlier.
const ends=islands.map(island=>limits(island).map((z,i)=>z+(i?-.36:.36)))

// The channels on both outer sides and between the platforms, from south to north
const shore=deckEdge+.27
const channels=[
  {x:[eastEdge+.8,-islandSpan-shore],z:ends[1]},
  {x:[-islandSpan+shore,-shore],z:[Math.min(ends[0][0],ends[1][0]),Math.max(ends[0][1],ends[1][1])]},
  {x:[shore,westEdge-.8],z:ends[0]},
]
// The outer ones follow the bends of their tracks.
const channelAt=(i:number,z:number)=>{
  const shift=i===1?0:i?-pull(islands[0],z):pull(islands[1],z)
  return channels[i].x.map(x=>x+shift)
}
// The ballast falls away towards the platforms and between the tracks. Under
// the water only a hint of that is felt.
function bed(p:Vector2){
  const u=across(p)
  return -1.28-.06*(1-smoothstep(u,4.35,4.75))-.06*smoothstep(u,7.35,7.75)
}
// The ways down are fenced off in 2026 and flooded in 2126.
const shafts=islands.map(({pits})=>pits.map(pit=>{
  const [from,to]=hole(pit)
  return {x:stairs.half,z:(from+to)/2,d:(to-from)/2}
}))

// The ways up that are open, as rectangles for the middle of the body: [x, x, z, z].
// Neighbours overlap where one leads into the next. The halls reach over the lower
// flights, so the stairs and the upper floor are separate sets.
const foot=climb.foot+.15
const margin=.3
type Plan=[number,number,number,number]
const plan=(x0:number,x1:number,z0:number,z1:number):Plan=>[x0,x1,Math.min(z0,z1),Math.max(z0,z1)]
const ways=arrivals.map(({island:{x},flight,...rest})=>{
  const at=(u:number)=>along(flight,u), inner=at(climb.back+margin+.05)
  const head=rest.x[0]
  return {
    ...rest, flight, centre:x, head,
    plans:[
      plan(x-climb.half+margin,x+climb.half-margin,inner,at(foot+.3)),
      plan(head-.9,x+climb.half-margin,inner,at(climb.side-margin)),
    ],
    // The floor in front of the head of the stairs
    door:plan(head-1.2,head-margin,inner,at(climb.side-margin)),
  }
})
const within=([x0,x1,z0,z1]:Plan,x:number,z:number,slack=.01)=>
  x>x0-slack&&x<x1+slack&&z>z0-slack&&z<z1+slack
const floors:Plan[]=([-1,1] as Side[]).flatMap(s=>{
  const {depth,east}=sobu.halls[s], [west]=sobu.annexes[s]
  const inner=sobu.edge+1, at=(u:number)=>sobu.z+s*u
  const rooms=sobu.wings.filter(w=>w.side===s).flatMap(wing=>{
    // Around the openings over the stairs: between, beside and behind them.
    const wells=ways.filter(w=>w.wing===wing&&w.x[1]>w.x[0]+.1)
      .map(w=>({x:w.x,u:w.z.map(z=>s*(z-sobu.z)).sort((a,b)=>a-b)})).sort((a,b)=>a.u[0]-b.u[0])
    const west=wing.x[1]-margin,east=wing.x[0]+margin
    const starts=[inner,...wells.map(w=>w.u[1]+.13+margin)]
    const stops=[...wells.map(w=>w.u[0]-.04-margin),wing.shut-margin]
    return [
      ...starts.map((from,i)=>plan(east,west,at(from),at(stops[i]))),
      ...wells.flatMap(({x},i)=>[[east,x[0]-margin],[x[1]+.14+margin,west]].filter(([a,b])=>b>a)
        .map(([a,b])=>plan(a,b,at(starts[i]),at(stops[i+1])))),
    ]
  })
  return [
    plan(sobu.east+margin+.35,sobu.west-margin-.35,at(inner),at(sobu.lane-margin)),
    plan(east+margin,west-margin,at(inner),at(depth-margin)),
    ...rooms,
  ]
}).concat(ways.map(w=>w.door))

// Height of the floor on the way up. The landings lie at the head of the
// first flight, the second one ends level with the upper platforms.
function rise({flight,centre}:typeof ways[number],p:Vector2){
  const u=climbed(flight,p.y)
  return u>climb.side?lowerSlope(u):upperSlope(p.x-centre)
}

// The stretches of each edge where the doors are gone and nothing lies in the
// water below. They are worked out once the whole ruin stands. The abandoned
// train is right beside its own edge.
const shoulder=.28
let gaps:number[][][][]|undefined
const passages=()=>gaps??=openings.map((edges,i)=>edges.map((runs,e)=>{
  const {x,inner,wreck}=islands[i],s=e?-1:1
  const landing=x+s*(shore+.3)
  const wrecks=sunken.filter(o=>Math.abs(o.x-bend(landing,o.z))<o.w+.3)
  return runs.flatMap(([from,to])=>{
    const start=wreck && s===inner?Math.max(from,wreckFront+1.5):from
    let free=[[Math.max(start+shoulder,ends[i][0]),Math.min(to-shoulder,ends[i][1])]]
    for(const {z,d} of wrecks)free=free.flatMap(([a,b])=>{
      const south=z-d-.3,north=z+d+.3
      return south>b || north<a?[[a,b]]:[[a,south],[north,b]]
    }).filter(([a,b])=>b-a>.3)
    return free.filter(([a,b])=>b>a)
  })
}))
const gap=(platform:number,s:Side,z:number)=>
  passages()[platform][s>0?0:1].find(([from,to])=>z>from && z<to)

// The upper platforms lie above the lower ones, so the walking space can't be
// told from x and z alone. Each era has its own way across, and neither exists
// in the other: both are closed while the years are changing. In 2026 it leads
// over the Sōbu Line, in 2126 one wades through the flooded tracks.
export const footing={
  area:'platform' as 'platform'|'track'|'above',
  height:0,
  // On the upper floor rather than on the stairs that lead there.
  upstairs:false,
  get solid(){return this.area==='platform'},
  // How high the feet can get before the head touches the arches of the roof
  headroom(p:Vector2){
    const {canopies}=islandAt(p.x)
    return this.solid && p.y>canopies[0][0] && p.y<canopies[canopies.length-1][1]?1.15:Infinity
  },
  get stairsOpen(){return !transit.future && transit.age.value===0 && transit.seconds<0},
  get waterOpen(){return transit.future && transit.age.value===1 && transit.seconds<0},
  // The flight that is being climbed
  way:undefined as typeof ways[number]|undefined,
  restart(){
    this.area='platform'
    this.height=0
    this.upstairs=false
    this.way=undefined
  },

  // `lift` is how high the feet are above the floor.
  constrain(p:Vector2,last:Vector2,lift:number){
    if(this.area==='above')this.climb(p,last)
    else if(this.area==='track')this.wade(p,last,this.height+lift>=0)
    else this.cross(p,last)
    this.height=this.area==='track'?bed(p):
      this.area!=='above'?0:this.upstairs||!this.way?sobu.deck:rise(this.way,p)
  },

  wade(p:Vector2,last:Vector2,clear:boolean){
    // With the feet above the kerb, a jump leads back onto the platform.
    const at=Math.max(0,channels.findIndex((_,i)=>last.x<channelAt(i,last.y)[1]+.5))
    const island=at===1?islandAt(p.x):islands[at?0:1]
    const s=(at===1?island.inner:-island.inner) as Side,beside=reach(island,s,p.x,p.y)
    if(clear && beside<shore && this.waterOpen && gap(islands.indexOf(island),s,last.y)){
      if(beside<=deckEdge)this.area='platform'
      return
    }
    p.y=clamp(p.y,channels[at].z[0],channels[at].z[1])
    const [east,west]=channelAt(at,p.y)
    // Falling past the kerb, the body still has to clear it.
    const from=Math.min(east,last.x+.02),to=Math.max(west,last.x-.02)
    p.x=clamp(p.x,from,to)
    for(const {x,z,w,d} of sunken)push(p,x,z,w,d)
    p.x=clamp(p.x,from,to)
    // Between two obstacles that both push there is no way through.
    if(stuck(p))p.copy(last)
  },

  climb(p:Vector2,last:Vector2){
    // The head of a flight is the only way from one level to the other.
    if(!this.upstairs){
      if(this.way && last.x<this.way.head-margin-.05)this.upstairs=true
    }else{
      const way=ways.find(({head,door:[,,from,to]})=>
        p.x>head-margin && last.x>head-margin-.02 && last.x<head+.1 && p.y>from && p.y<to)
      if(way){
        this.way=way
        this.upstairs=false
      }
    }
    if(this.upstairs)for(const {x,z,w,d} of upperObstacles)push(p,x,z,w,d)
    // Slide along the outline of whichever rectangles hold the last step.
    let nearest=Infinity, {x,y}=last
    for(const plan of this.upstairs?floors:this.way!.plans){
      if(!within(plan,last.x,last.y))continue
      const px=clamp(p.x,plan[0],plan[1]),py=clamp(p.y,plan[2],plan[3])
      const d=(px-p.x)**2+(py-p.y)**2
      if(d<nearest){nearest=d;x=px;y=py}
    }
    p.set(x,y)
    if(!this.upstairs && climbed(this.way!.flight,p.y)>foot){
      this.area='platform'
      this.way=undefined
    }
  },

  cross(p:Vector2,last:Vector2){
    const island=islandAt(p.x),i=islands.indexOf(island),centre=island.x
    p.y=clamp(p.y,ends[i][0],ends[i][1])
    // Towards the ends the outer edge comes in as far as the centre line, so
    // both edges are looked at wherever the viewer stands.
    for(const s of [1,-1] as Side[]){
      const beside=reach(island,s,p.x,p.y)
      if(beside<=side)continue
      const before=reach(island,s,last.x,last.y)
      const run=this.waterOpen && gap(i,s,last.y)
      // Past the line of the doors there is room between the casings only.
      if(run && before>side)p.y=clamp(p.y,run[0]+.001,run[1]-.001)
      if(!run || p.y<=run[0] || p.y>=run[1]){
        // Give way without a jolt when the doors return around the viewer.
        p.x-=s*(beside-Math.min(beside,Math.max(side,before-.05)))
      }else if(beside>deckEdge){
        this.area='track'
        return
      }
    }
    const here=ways.filter(w=>w.centre===centre)
    if(this.stairsOpen && Math.abs(p.x-centre)<climb.half-margin+.15){
      const way=here.find(({flight})=>{
        const u=climbed(flight,p.y)
        return u>climb.side && u<foot && climbed(flight,last.y)>foot-.5
      })
      if(way){
        this.area='above'
        this.upstairs=false
        this.way=way
        p.x=clamp(p.x,centre-climb.half+margin,centre+climb.half-margin)
        return
      }
    }
    for(const {x,z,w,d} of obstacles)push(p,x,z,w,d)
    for(const {x,z,d} of shafts[i])push(p,centre,z,x,d)
    // The flights up can't be entered while the years change, or in 2126.
    if(!this.stairsOpen)for(const {flight} of here){
      push(p,centre,along(flight,(foot+climb.back)/2),climb.half,(foot-climb.back)/2)
    }
  },

  // Off limits without having moved: between the kerb and the water, or in the
  // line of the doors as they come back.
  adrift(p:Vector2){
    const u=across(p)
    return this.area==='track'?u<shore:this.solid && u>side+.001 && !this.waterOpen
  },
}

const stuck=(p:Vector2)=>sunken.some(({x,z,w,d})=>
  Math.hypot(p.x-clamp(p.x,x-w,x+w),p.y-clamp(p.y,z-d,z+d))<radius-.03)

function push(p:Vector2,x:number,z:number,w:number,d:number){
  const dx=p.x-clamp(p.x,x-w,x+w)
  const dz=p.y-clamp(p.y,z-d,z+d)
  const dist=dx*dx+dz*dz
  if(dist>=radius*radius || dist===0)return
  const away=radius/Math.sqrt(dist)-1
  p.x+=dx*away
  p.y+=dz*away
}
