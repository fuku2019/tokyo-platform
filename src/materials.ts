import * as T from 'three'
import { EnvironmentNode, MeshStandardNodeMaterial, PhysicalLightingModel } from 'three/webgpu'
import {
  Discard, Fn, If, abs, attribute, cameraViewMatrix, cameraWorldMatrix, clamp, diffuseColor, dot,
  exp, float, floor, fract, fwidth, mat3, materialEmissive, materialEnvIntensity,
  materialMetalness, materialReference, materialRoughness, max, min, mix, mod, normalView, normalWorld,
  normalWorldGeometry, normalize, pmremTexture, positionLocal, positionViewDirection, positionWorld,
  pow4, roughness, select, sign, sin, smoothstep, step, texture, texture3D, uv, vec2, vec3, vec4
} from 'three/tsl'
import { cells, origin, pitch, probeEnd, trains, sunDir, summerSun } from './daylight'
import { along, climb, islands, localXTSL, mezzanines, midline, sobu, stairs, subway, swerveTSL, type Line } from './layout'
import { reflectionFloor } from './waterline'
import { undulateTSL } from './fish'
import { currentTSL } from './rivergrass'
import { leafDirectScatterTSL, leafOpticalTSL, leafThicknessTSL } from './foliage'
import { scuffMap, surface } from './surface'
import { transit, reveal, collapse } from './transit'
import { agedSurfaceTSL, applyReliefNormalTSL, flutterTSL, type AgeMaps } from './patina'

export async function loadProbes(future=false) {
  const response=await fetch(import.meta.env.BASE_URL+(future?'afterlight.bin':'daylight.bin'))
  const data=new Uint16Array(await response.arrayBuffer())
  if(!response.ok||data.length!==cells.x*cells.y*cells.z*24) throw Error('間接光マップを読み込めません')
  const light=new T.Data3DTexture(data,cells.x*6,cells.y,cells.z)
  light.format=T.RGBAFormat
  light.type=T.HalfFloatType
  light.minFilter=light.magFilter=T.LinearFilter
  light.needsUpdate=true
  return light
}

// Skip PMREM irradiance sampling because StationLightingModel replaces
// iblIrradiance with the 3D station probe field on every surface.
class RadianceOnlyEnvironmentNode extends EnvironmentNode {
  constructor(private subway:boolean){super()}
  setup(builder:any):any{
    const envTex=builder.scene?.environment
    if(!envTex)return null
    const refDir:any=positionViewDirection.negate().reflect(normalView)
    const mixed:any=mix(refDir,normalView,pow4(roughness)).normalize()
    const worldDir=mixed.transformDirection(cameraWorldMatrix)
    let radiance:any=pmremTexture(envTex,worldDir,roughness).mul(materialEnvIntensity)
    if(this.subway)radiance=mix(radiance,vec3(.2,.21,.2),subwayTSL(positionWorld))
    builder.context.radiance.addAssign(radiance)
    return null
  }
}

const lod0=float(0)
const matRef=(name:string,type:string):any=>materialReference(name,type)

// What leads down lies below the probe field and only has its own tubes. Fade to
// their light on the way down. At the foot of the stairs is the end of a passage.
const feet=islands.map(({pits})=>{
  const {head}=pits.find(p=>p.kind==='stairs')!
  return head-stairs.foot
})
const subwayTSL=Fn(([p]:[any])=>{
  const out=float(0).toVar()
  If(p.y.lessThan(-.6).and(p.y.greaterThan(stairs.floor-.3)),()=>{
    for(const {x,pits,inner} of islands)for(const {head,dir,kind} of pits){
      const d=p.z.sub(head).mul(dir),inside=abs(p.x.sub(x))
      const flight=inside.lessThan(stairs.half+.06).and(d.greaterThan(-.03)).and(d.lessThan(stairs.foot+(kind==='stairs'?.2:2)))
      out.assign(select(flight,smoothstep(.6,3.4,p.y.negate()),out))
      if(kind!=='stairs')continue
      const from=p.x.sub(x).mul(-inner)
      const passage=d.greaterThan(stairs.foot-.06).and(d.lessThan(stairs.foot+subway.length+.2)).and(p.y.lessThan(stairs.floor+subway.height+.05))
        .and(from.greaterThan(-1.9)).and(from.lessThan(subway.reach+.1))
      out.assign(select(passage,float(1),out))
    }
  })
  return out
})

function subwayLightTSL(p:any,n:any){
  // Soften the corners and let the light pool under each fixture.
  const second=p.x.lessThan(midline), north=select(second,feet[1],feet[0])
  const across=min(p.z.sub(north).add(subway.length),north.sub(p.z).abs())
  const corner=smoothstep(-.02,.55,min(across,p.y.sub(stairs.floor))).mul(.34).add(.66)
  const pool=abs(fract(p.x.sub(select(second,islands[1].x,islands[0].x)).div(3.08)).sub(.5)).mul(-.34).add(1.09)
  const facing=mix(float(.36),float(.74),n.y.mul(.5).add(.5))
  return vec3(.97,1,.93).mul(facing).mul(corner).mul(pool)
}

// Foot and direction of the flight of stairs up that is closest along a platform.
// Both platforms have them in the same order.
function flightTSL(second:any,z:any){
  const [a,b]=islands.map(({flights})=>flights)
  const foot=(i:number)=>select(second,b[i].foot,a[i].foot)
  let out:any=vec2(foot(a.length-1),a[a.length-1].dir)
  for(let i=a.length-2;i>=0;i--){
    const limit=(Math.max(...[a,b].flatMap(f=>[f[i].foot,along(f[i],0)]))+Math.min(...[a,b].flatMap(f=>[f[i+1].foot,along(f[i+1],0)])))/2
    out=select(z.lessThan(limit),vec2(foot(i),a[i].dir),out)
  }
  return out
}

// Distance from the line to the outer wall of platform 5 (-1) or 6 (1)
const hallDepthTSL=(side:1|-1,x:any)=>sobu.backs[side].reduceRight((rest:any,{west,east,rear:[a,b]})=>
  select(x.greaterThan(east),a===b?float(a):float(west).sub(x).mul((b-a)/(west-east)).add(a),rest),float(sobu.narrow))
// Inside the corridors above the lower platforms and on the wide flights, up to the
// floor of the halls. `local`: position across the platform
// The corridors stand free in the north and, on platform 1/2, in the south.
const freeTSL=(second:any,p:any)=>mezzanines.filter(m=>m.free[0]<m.free[1]).map(({island,number,free:[a,b]})=>
  (island===islands[0]?second.not():second).and(number===5?p.z.lessThan(b):p.z.greaterThan(a))).reduce((a:any,b:any)=>a.or(b))
const mezzanineTSL=(second:any,local:any,p:any,free:any)=>mezzanines.map(({island,z:[a,b],wide:[c,d]})=>{
  const corridor=abs(local).lessThan(climb.half+.1).and(p.z.greaterThan(a-.1)).and(p.z.lessThan(b+.1)).and(p.y.lessThan(select(free,climb.roof+.06,climb.below+.05)))
  const wide=local.lessThan(climb.turn).and(local.greaterThan(climb.arrival-.05)).and(p.z.greaterThan(c-.06)).and(p.z.lessThan(d+.06)).and(p.y.lessThan(sobu.deck-.05))
  return (island===islands[0]?second.not():second).and(corridor.or(wide))
}).reduce((a:any,b:any)=>a.or(b)).and(p.y.greaterThan(climb.landing-.5))

// The probes end just above the canopies. Around the line overhead, estimate
// how much of the sky is left between the roofs, decks and stair walls.
// x: share of this estimate, y: openness, z: share inside the first flight,
// which the probes on the platform reach but cannot resolve.
const aloftTSL=Fn(([p,n]:[any,any])=>{
  const out=vec3(0).toVar()
  const {shell,wings:[large,passage]}=sobu
  const u=abs(p.z.sub(sobu.z)).toVar()
  If(p.y.greaterThan(-.05).and(u.lessThan(shell.to+1.5)).and(p.x.greaterThan(sobu.east-1)).and(p.x.lessThan(sobu.west+1)),()=>{
    const second=p.x.lessThan(midline).toVar(), ahead=p.z.lessThan(sobu.z).toVar()
    const between=([a,b]:number[])=>p.x.greaterThan(a).and(p.x.lessThan(b))
    // How far the building reaches, here and above the stairs
    const rooms=u.greaterThan(shell.from-.1).and(between(shell.x)).or(between(passage.x))
    const depth=select(ahead,select(between(large.x),float(large.to),hallDepthTSL(-1,p.x)),select(rooms,float(shell.to),hallDepthTSL(1,p.x))).toVar()
    // Faces on the outside of the building see the whole street.
    const outward=n.z.mul(sign(p.z.sub(sobu.z)))
    const facade=smoothstep(depth.sub(.1),depth.add(.05),u).mul(smoothstep(.2,.7,outward))
    const hall=smoothstep(sobu.rail-.3,sobu.rail+.4,p.y)
    const gap=smoothstep(4.4,1.6,u).mul(.5)
    // Daylight falls through the roof lights and the windows at the back.
    const lights=smoothstep(sobu.narrow-1.4,sobu.narrow+2,u).mul(smoothstep(19,23,u).oneMinus()).mul(.16)
    const upper=float(.3).add(gap).add(lights).mul(smoothstep(11.4,12.6,p.y).mul(.5).add(1))
    const under=float(.1).add(smoothstep(8,12.4,u).mul(.24))
    const flightAt=flightTSL(second,p.z).toVar()
    const along=float(climb.foot).sub(p.z.sub(flightAt.x).mul(flightAt.y)).toVar()
    const local=localXTSL(p.x,p.z).toVar()
    const well=abs(local).lessThan(climb.half+.06).and(along.greaterThan(climb.back)).and(along.lessThan(climb.foot+.2))
    const slope=clamp(float(climb.foot).sub(along).mul(climb.rise/climb.tread),0,climb.landing)
    const free=freeTSL(second,p).toVar()
    const top=select(free,slope.add(3.75),sobu.deck-.4).toVar()
    const flight=select(well.and(p.y.greaterThan(slope.sub(.24))).and(p.y.lessThan(top)),smoothstep(climb.foot-3.2,climb.foot+.2,along).oneMinus(),float(0))
    const indoors=mezzanineTSL(second,local,p,free).toVar()
    const inside=select(indoors,float(.58),mix(under,upper,hall))
    // Stretches of the platforms below that have no roof of their own
    const bare=select(ahead,smoothstep(select(second,large.to-3,climb.side+1),select(second,large.to,climb.side+4),u).oneMinus(),
      max(smoothstep(climb.side,climb.side+3.4,u).oneMinus(),smoothstep(shell.from,shell.from+2,u).mul(smoothstep(shell.to-2,shell.to,u).oneMinus())))
    const beside=max(bare,smoothstep(5,6.6,p.y).mul(smoothstep(depth.add(.3),depth.add(1.2),u).oneMinus()))
    const shaft=well.and(along.lessThan(climb.shaft+.1)).and(p.y.lessThan(select(free,top,climb.ceiling))).or(indoors)
    const covered=select(shaft,float(1),facade.oneMinus().mul(beside)).mul(smoothstep(1,4.6,p.y))
    // Above the roofs nothing shades the sheets.
    const enclosed=max(flight,select(indoors,float(1),float(0)))
    out.assign(vec3(max(covered.mul(smoothstep(12.8,13.3,p.y).oneMinus()),enclosed),inside,enclosed))
  })
  return out
})

function stationLightPairTSL(field:T.Data3DTexture, p:any, n:any, needBack:boolean, below:boolean){
  const outdoors=smoothstep(origin.x-.25,origin.x+1.35,p.x).oneMinus()
    .add(smoothstep(6.4,8,p.x)).add(smoothstep(probeEnd-3,probeEnd,p.z)).add(smoothstep(origin.z,origin.z+3,p.z).oneMinus())
    .add(smoothstep(3.9,5,p.y)).add(smoothstep(.3,1.8,p.y.negate())).toVar()
  const ny=n.y.mul(.5).add(.5)
  const open=mix(vec3(.125,.098,.082),vec3(.48,.57,.73),ny)
  const extFront=open.toVar()
  if(below){
    const aloft=aloftTSL(p,n).toVar()
    If(aloft.x.greaterThan(0),()=>{
      // Tubes under the roof light the floor, which warms the ceiling.
      const lamps=mix(vec3(.2,.188,.17),vec3(.2,.215,.2),ny)
      extFront.assign(mix(open,open.mul(aloft.y).add(lamps),aloft.x))
      outdoors.assign(max(outdoors,aloft.z))
    })
  }
  const front=extFront.toVar()
  const extBack=needBack?mix(vec3(.125,.098,.082),vec3(.48,.57,.73),ny.oneMinus()):null
  const back=needBack?extBack!.toVar():null
  If(outdoors.lessThan(1),()=>{
    const gridMin=vec3(origin.x,origin.y,origin.z)
    const gridSize=vec3(cells.x,cells.y,cells.z),steps=vec3(pitch.x,pitch.y,pitch.z)
    const n2=n.mul(n)
    const fx=select(n.x.greaterThanEqual(0),float(0),float(1))
    const fy=select(n.y.greaterThanEqual(0),float(2),float(3))
    const fz=select(n.z.greaterThanEqual(0),float(4),float(5))
    // The next probes above the plates of the roof already see the sky.
    const inner=p.add(n.mul(.185)).toVar(), sheltered=p.y.lessThan(3.72).and(n.y.lessThan(.5))
    inner.y.assign(select(sheltered,min(inner.y,2.95),inner.y))
    const qF=inner.sub(gridMin).div(steps)
    const uvF=clamp(qF,vec3(0),gridSize.sub(1)).add(.5).div(gridSize)
    const sampleF=(face:any)=>texture3D(field,vec3(face.add(uvF.x).div(6),uvF.y,uvF.z)).level(lod0).rgb
    const radF=sampleF(fx).mul(n2.x).add(sampleF(fy).mul(n2.y)).add(sampleF(fz).mul(n2.z))
    front.assign(mix(radF,extFront,outdoors))
    if(needBack){
      const qB=p.sub(n.mul(.185)).sub(gridMin).div(steps)
      const uvB=clamp(qB,vec3(0),gridSize.sub(1)).add(.5).div(gridSize)
      const sampleB=(face:any)=>texture3D(field,vec3(face.add(uvB.x).div(6),uvB.y,uvB.z)).level(lod0).rgb
      const radB=sampleB(float(1).sub(fx)).mul(n2.x).add(sampleB(float(5).sub(fy)).mul(n2.y)).add(sampleB(float(9).sub(fz)).mul(n2.z))
      back!.assign(mix(radB,extBack!,outdoors))
    }
  })
  if(below){
    const indoors=subwayTSL(p).toVar()
    If(indoors.greaterThan(0),()=>{front.assign(mix(front,subwayLightTSL(p,n),indoors))})
  }
  return {front:front.mul(Math.PI), back:needBack?back!.mul(Math.PI):null}
}

const eclipseElectricalTSL=Fn(([atStation]:[any])=>{
  const t=transit.field.x
  const out=vec3(1).toVar()
  If(t.greaterThanEqual(0),()=>{
    const delay=clamp(atStation.z.sub(transit.field.w).mul(.021),-.53,.61)
    const power=smoothstep(.52,.596,t.sub(delay)).mul(smoothstep(collapse+.28,collapse+.38,t.add(delay.mul(.78))).oneMinus())
    const corona=transit.field.z
    const id=mod(floor(atStation.z.mul(.25)),3)
    const alive=step(1.5,id)
    const bulb=step(2.87,atStation.y).mul(step(atStation.y,2.92))
    const electrical=mix(vec3(1),vec3(.061,.118,.18),power)
    out.assign(electrical.mul(mix(vec3(1),mix(vec3(.045),vec3(1.1,2.77,3.21),alive.mul(corona)),power.mul(bulb))))
  })
  return out
})

// Each car of the train on an outer track stands on the curve with its two
// bogies, and stays straight itself.
function carriageTSL(){
  const {x,y,z}=positionLocal as any, train=trains.keihin
  const car=clamp(floor(z.div(-20)),0,9), middle=car.mul(-20).sub(10)
  const at=middle.add(train.y).add(train.z)
  const north=swerveTSL(train.x,at.add(6.9)), south=swerveTSL(train.x,at.sub(6.9))
  return vec3(x.add(north.add(south).mul(.5)).add(z.sub(middle).mul(north.sub(south)).div(13.8)),y,z)
}

type StationMaterialOptions={
  field:T.Data3DTexture
  abrasions:T.Texture
  aggregate:T.Texture
  sunVec:T.Vector3
  moving?:Line
  weather?:AgeMaps
  finish:string
  organic:boolean
  aged:boolean
  floor:boolean
  packedRoughness:boolean
  packedAO:boolean
  baseRoughness:number
  baseAOIntensity:number
  sourceMap:T.Texture|null
  hasEmissive:boolean
  clipFloor?:boolean
  reflection?:boolean
}

class StationLightingModel extends PhysicalLightingModel {
  private opts:StationMaterialOptions
  private sampledMap:any
  private leafOpt:{opticalDepth:any,transmission:any}|null=null

  constructor(opts:StationMaterialOptions, sampledMap:any=null){
    super()
    this.opts=opts
    this.sampledMap=sampledMap
  }

  start(builder:any){
    const {finish,sourceMap,reflection}=this.opts
    if(reflection){
      this.leafOpt=null
    }else{
      const sampled=this.sampledMap??(sourceMap?texture(sourceMap,uv()):null)
      const thickness=leafThicknessTSL(finish,sampled)
      this.leafOpt=thickness?leafOpticalTSL(diffuseColor.rgb,thickness):null
    }
    super.start(builder)
  }

  direct(lightData:any,builder:any){
    super.direct(lightData,builder)
    const {reflectedLight,lightDirection,lightColor}=lightData
    if(this.leafOpt){
      reflectedLight.directDiffuse.addAssign(
        leafDirectScatterTSL(normalView,positionViewDirection,lightDirection,lightColor,
          this.leafOpt.transmission,this.leafOpt.opticalDepth)
      )
    }
    if(!this.opts.moving && !this.opts.weather){
      // The fixed shadow map excludes the moving trains. Intersect the key light
      // against each occupied span to shade the tracks and platforms as they pass.
      const sun=vec3(this.opts.sunVec.x,this.opts.sunVec.y,this.opts.sunVec.z)
      for(const [line,train] of Object.entries(trains)){
        // The outer tracks bend. Take the spot where the ray meets this one.
        const swerve=line==='keihin'?swerveTSL(train.x,positionWorld.z.add(train.x.sub(positionWorld.x).mul(sun.z).div(sun.x))):0
        const middle=vec3(train.x.add(swerve),1.07,train.y),size=vec3(1.475,1.45,train.z)
        const a=middle.sub(size).sub(positionWorld).div(sun)
        const b=middle.add(size).sub(positionWorld).div(sun)
        const lo=min(a,b),hi=max(a,b)
        const enter=max(0,max(lo.x,max(lo.y,lo.z)))
        const leave=min(hi.x,min(hi.y,hi.z))
        const shadeTrain=smoothstep(0,.138,leave.sub(enter)).oneMinus()
        reflectedLight.directDiffuse.mulAssign(shadeTrain)
        reflectedLight.directSpecular.mulAssign(shadeTrain)
      }
    }
  }

  indirectSpecular(builder:any){
    const {field,weather}=this.opts
    const {front:ibl,back:backside}=stationLightPairTSL(field,positionWorld,normalWorld,!!this.leafOpt,!weather)
    builder.context.iblIrradiance.assign(weather?ibl.mul(1.28):ibl)
    super.indirectSpecular(builder)
    if(this.leafOpt && backside){
      builder.context.reflectedLight.indirectDiffuse.addAssign(
        backside.mul(this.leafOpt.transmission).mul(.46/Math.PI)
      )
    }
  }

  finish(builder:any){
    super.finish(builder)
    if(this.opts.weather)return
    const {reflectedLight,outgoingLight}=builder.context
    const t=transit.field.x
    If(t.greaterThanEqual(0),()=>{
      const atStation=positionWorld
      const delay=clamp(atStation.z.sub(transit.field.w).mul(.021),-.53,.61)
      const night=smoothstep(.46,1,t.sub(delay)).mul(smoothstep(collapse,collapse+.46,t.add(delay.mul(.46))).oneMinus())
      const corona=transit.field.z
      const surge=exp(abs(t.sub(reveal+.21).sub(delay.mul(.75))).mul(-9))
        .add(exp(abs(t.sub(collapse).sub(delay.mul(.39))).mul(-7)).mul(.84))
      const key=reflectedLight.directDiffuse.add(reflectedLight.directSpecular)
      const bounce=reflectedLight.indirectDiffuse.add(reflectedLight.indirectSpecular)
      const shade=bounce.mul(vec3(.036,.119,.211)).mul(float(.53).add(corona.mul(.62))).toVar()
      const phase=sin(t.mul(3.04).add(atStation.z.mul(.23)))
      shade.addAssign(key.mul(vec3(.26,.088,.028).mul(corona).mul(float(1).add(phase.mul(.071))).add(vec3(.012,.035,.058))))
      // A few emergency tubes retain power. Cool pools under the lights
      // contrast with the low amber light raking the platform.
      const across=localXTSL(atStation.x,atStation.z)
      const lamp=vec3(atStation.x.sub(across).add(sign(across).mul(3.66)),2.9,floor(atStation.z.sub(4).div(12.5)).mul(12.5).add(10))
      const rawOffset=lamp.sub(atStation)
      const offset=vec3(rawOffset.x,rawOffset.y,sign(rawOffset.z).mul(max(0,abs(rawOffset.z).sub(.62))))
      const lambert=max(0,dot(normalize(offset.add(.0001)),normalWorld))
      shade.addAssign(vec3(.057,.238,.385).mul(lambert).mul(diffuseColor.rgb).mul(corona).div(float(1).add(dot(offset,offset).mul(.15))))
      const lit=mix(bounce.add(key),shade,night)
      outgoingLight.assign(lit.add(surge.mul(key.mul(vec3(1.4,.96,.72)).add(diffuseColor.rgb.mul(vec3(.63,.45,.26))))))
    })
  }
}

export class StationNodeMaterial extends MeshStandardNodeMaterial {
  private source:T.MeshStandardMaterial
  private opts:StationMaterialOptions
  private cacheKey:string
  private refl:StationNodeMaterial|null=null
  private reflClipped:StationNodeMaterial|null=null
  private sampledMap:any=null
  private pavingSlope:any=null
  private agedRelief:any=null

  constructor(source:T.MeshStandardMaterial, opts:StationMaterialOptions){
    super()
    this.source=source
    this.opts=opts
    this.cacheKey=[
      opts.moving,!!opts.weather,opts.organic,!!source.userData.sway,!!source.userData.swim,
      opts.aged,opts.finish,opts.packedRoughness,opts.packedAO,opts.hasEmissive,!!source.userData.atlasEmissive,!!source.userData.paintEmissive,!!opts.clipFloor,!!opts.reflection
    ].join('-')
    this.color.copy(source.color)
    this.roughness=source.roughness
    this.metalness=source.metalness
    this.map=source.map
    this.normalMap=source.normalMap
    this.normalScale.copy(source.normalScale)
    this.roughnessMap=opts.packedRoughness?null:source.roughnessMap
    this.aoMap=opts.packedAO?null:source.aoMap
    this.aoMapIntensity=source.aoMapIntensity
    this.emissive.copy(source.emissive)
    this.emissiveMap=source.userData.atlasEmissive?null:source.emissiveMap
    this.emissiveIntensity=source.emissiveIntensity
    this.alphaTest=source.alphaTest
    this.alphaToCoverage=source.alphaToCoverage
    this.transparent=source.transparent
    this.opacity=source.opacity
    this.depthWrite=source.depthWrite
    this.depthTest=source.depthTest
    this.side=source.side
    this.vertexColors=source.vertexColors
    this.polygonOffset=source.polygonOffset
    this.polygonOffsetFactor=source.polygonOffsetFactor
    this.polygonOffsetUnits=source.polygonOffsetUnits
    this.userData={...source.userData}

    if(opts.packedAO && source.map){
      this.aoNode=mix(float(1),diffuseColor.a,matRef('aoMapIntensity','float'))
    }
    if(!opts.weather && opts.hasEmissive && !source.userData.atlasEmissive){
      const baseEm=source.userData.paintEmissive
        ? diffuseColor.rgb.mul(attribute('emissiveGain','float'))
        : materialEmissive
      this.emissiveNode=baseEm.mul(eclipseElectricalTSL(positionWorld))
    }
    if(opts.moving==='keihin')this.positionNode=carriageTSL()
    if(opts.weather){
      const motion=source.userData.swim?undulateTSL():opts.finish==='riverGrass'?currentTSL():source.userData.sway?flutterTSL():null
      if(motion){
        this.positionNode=motion
        this.castShadowPositionNode=motion
      }
    }
    if(['groundcover','crown','riverGrass','pond','windfall'].includes(opts.finish)){
      // Sample visibility on the sunward side of the sheet without normalBias.
      const sun=vec3(opts.sunVec.x,opts.sunVec.y,opts.sunVec.z)
      this.receivedShadowPositionNode=positionWorld.add(sun.mul(.019)).sub(normalWorld.mul(.008))
    }
  }

  getReflection(clipFloor:boolean){
    if(clipFloor) return this.reflClipped??=new StationNodeMaterial(this.source,{...this.opts,clipFloor:true,reflection:true})
    return this.refl??=new StationNodeMaterial(this.source,{...this.opts,clipFloor:false,reflection:true})
  }

  customProgramCacheKey(){
    return super.customProgramCacheKey()+'|'+this.cacheKey
  }

  setupObserver(builder:any){
    const observer=super.setupObserver(builder)
    // Dynamic uniforms (breeze, trains, transit.field) live in renderGroup, so
    // static meshes only need shared-group refreshes instead of full per-object updates.
    observer.hasNode=false
    return observer
  }

  setupEnvironment(builder:any){
    if(this.opts.reflection && (this.opts.finish==='groundcover' || this.opts.finish==='crown')) return null
    return builder.scene?.environment ? new RadianceOnlyEnvironmentNode(!this.opts.weather) : null
  }

  setupLightingModel(){
    return new StationLightingModel(this.opts,this.sampledMap)
  }

  setupDiffuseColor(builder:any){
    if(this.opts.clipFloor){
      If(positionWorld.y.lessThan(reflectionFloor),()=>{Discard()})
    }
    this.sampledMap=null
    const prevColor=this.colorNode
    const reuseMap=!!this.opts.sourceMap && (
      this.opts.packedAO || this.opts.packedRoughness ||
      this.opts.finish==='groundcover' || this.opts.finish==='crown' ||
      !!this.userData.atlasEmissive
    )
    if(reuseMap){
      this.sampledMap=matRef('map','texture').toVar()
      this.colorNode=vec4(matRef('color','color').mul(this.sampledMap.rgb),this.sampledMap.a)
      if(!this.opts.weather && this.userData.atlasEmissive){
        this.emissiveNode=this.sampledMap.rgb.mul(attribute('emissiveGain','float')).mul(eclipseElectricalTSL(positionWorld))
      }
    }
    super.setupDiffuseColor(builder)
    this.colorNode=prevColor
  }

  setupVariants(builder:any){
    const {finish,floor:isFloor,aged,moving,weather,organic,abrasions,aggregate,packedRoughness}=this.opts
    const roughVar=(finish==='paint'?uv().x:packedRoughness&&this.sampledMap?matRef('roughness','float').mul(this.sampledMap.a):materialRoughness).toVar()
    const metalVar=(finish==='paint'?uv().y:materialMetalness).toVar()
    this.pavingSlope=null
    this.agedRelief=null

    if(isFloor){
      // The upper platforms are laid with large square tiles in dark joints.
      const hall=finish==='hall'
      // Only the tiles along an edge follow it around a bend.
      const straight=hall?positionWorld.x:localXTSL(positionWorld.x,positionWorld.z).toVar()
      const level=positionWorld.x.sub(select(positionWorld.x.lessThan(midline),islands[1].x,islands[0].x))
      const st=vec2(finish==='floor'?level:straight,positionWorld.z).toVar()
      const tiles=st.div(hall?vec2(.4,.4):vec2(.3,.3))
      const square=floor(tiles)
      const g=fract(tiles).sub(.5)
      const dist=float(.5).sub(abs(g))
      const width=min(fwidth(tiles),vec2(.28))
      const t=fract(fract(dot(square,vec2(.06711,.5306))).mul(52.982))
      const line=hall?[vec2(.006,.006),vec2(.013,.013)]:[vec2(.007,.007),vec2(.012,.012)]
      const grout=smoothstep(line[0].sub(width.mul(.5)),line[1].add(width.mul(.5)),dist).oneMinus()
      const bevel=smoothstep(vec2(.002),vec2(.019,.012).add(width.mul(.45)),dist).oneMinus()
        .mul(smoothstep(vec2(.024),vec2(.097),width).oneMinus())
      const groove=max(grout.x,grout.y)
      const scuffs=texture(abrasions,st.mul(.126)).r
      const pits=texture(aggregate,st.mul(.525)).g
      const dirt=texture(aggregate,st.mul(.089)).g
      const edgeDirt=hall?float(0):smoothstep(0,.43,abs(abs(straight).sub(3))).oneMinus()
      // All tiles are glazed and look wet, with little grime.
      const grain=float(.97).add(clamp(pits.sub(.108).mul(1.12),-.13,.21).mul(.4))
      const abrasion=mix(float(1),clamp(scuffs.mul(1.05).sub(.05),.28,1),.4)
      diffuseColor.rgb.mulAssign(vec3(.96,.99,1).mul(float(hall?.93:.945).add(t.mul(hall?.09:.06))).mul(grain).mul(abrasion))
      diffuseColor.rgb.mulAssign(mix(.965,1.125,smoothstep(.06,.29,dirt)))
      diffuseColor.rgb.mulAssign(float(1).sub(edgeDirt.mul(.22)))
      diffuseColor.rgb.mulAssign(float(1).sub(groove.mul(.71)))
      roughVar.assign(clamp(
        float(hall?.23:.2).add(t.mul(.072)).add(groove.mul(.5)).add(abs(pits.sub(.09)).mul(.16))
          .add(scuffs.oneMinus().mul(.2)),
        .18,.94
      ))
      this.pavingSlope=vec3(sign(g.x).mul(bevel.x),0,sign(g.y).mul(bevel.y)).toVar()
    }else if(aged){
      const absN=abs(normalWorldGeometry)
      const az=moving?positionWorld.z.sub(trains[moving].y):positionWorld.z
      const sideUV=select(absN.x.greaterThan(.7),vec2(az,positionWorld.y),vec2(positionWorld.x,positionWorld.y))
      const uvPaint=select(absN.y.greaterThan(.62),vec2(positionWorld.x,az),sideUV).toVar()
      const fine=texture(aggregate,uvPaint.mul(.78)).g
      const stains=texture(aggregate,uvPaint.mul(vec2(.21,.094))).g
      const cracks=texture(abrasions,uvPaint.mul(.4)).r
      const baseGrime=smoothstep(.018,.51,abs(positionWorld.y)).oneMinus()
      const patina=clamp(float(.86).add(min(.31,fine).mul(.84)).add(stains.sub(.11).mul(.66)),.54,1.23)
      const pitting=smoothstep(.21,.52,fine.mul(1.2).add(stains.mul(.3)))
      diffuseColor.rgb.mulAssign(patina.mul(float(.74).add(cracks.mul(.26))))
      diffuseColor.rgb.mulAssign(float(1).sub(baseGrime.mul(float(.14).add(stains.mul(.46)))))
      diffuseColor.rgb.assign(mix(diffuseColor.rgb,vec3(.106,.056,.027),pitting.mul(.4).mul(float(1).sub(metalVar.mul(.6)))))
      roughVar.assign(clamp(roughVar.add(pitting.mul(.25)).add(cracks.oneMinus().mul(.22)),.08,.98))
    }

    if(finish==='pond' && weather){
      const leaf=texture(weather.erosion,positionWorld.xz.mul(4.47)).rb
      const speck=smoothstep(.64,.88,leaf.x.add(leaf.y.mul(.09)))
      diffuseColor.rgb.mulAssign(vec3(float(.69).add(leaf.x.mul(.48)).add(leaf.y.mul(.12))).add(vec3(.37,-.45,-.26).mul(speck)))
      roughVar.assign(float(.37).add(leaf.x.mul(.26)))
    }

    if(weather && !organic){
      this.agedRelief=agedSurfaceTSL(
        positionWorld,diffuseColor.rgb,roughVar,metalVar,
        weather,aggregate,isFloor,finish==='enamel'
      ).toVar()
    }

    this.roughnessNode=roughVar
    this.metalnessNode=metalVar
    super.setupVariants(builder)
  }

  setupNormal(){
    let n:any=super.setupNormal()
    if(this.pavingSlope){
      const viewRot:any=mat3(cameraViewMatrix)
      n=normalize(n.add(viewRot.mul(this.pavingSlope).mul(.184)))
    }
    if(this.agedRelief && !this.opts.reflection){
      n=applyReliefNormalTSL(n,this.agedRelief)
    }
    return n
  }
}

export function lightMaterials(model:T.Group, field:T.Data3DTexture,moving?:Line,weather?:AgeMaps) {
  const abrasions=scuffMap()
  const aggregate=surface('asphalt_02')
  const sunVec=weather?summerSun:sunDir
  const converted=new Map<T.MeshStandardMaterial,StationNodeMaterial>()
  model.traverse(o=>{
    if(!(o instanceof T.Mesh) || !(o.material instanceof T.MeshStandardMaterial))return
    const m=o.material
    let nodeMat=converted.get(m)
    if(!nodeMat){
      const finish=(m.userData.finish as string)||''
      const floor=finish==='floor'||finish==='edge'||finish==='hall'
      const organic=!!m.userData.organic||(!!m.alphaTest&&m.side===T.DoubleSide)
      const hasEmissive=!!(m.emissiveIntensity && m.emissive.getHex())
      const aged=!weather && !m.map && !m.transparent && !hasEmissive
      const packedRoughness=!!m.map && m.roughnessMap===m.map
      const packedAO=!!m.map && m.aoMap===m.map
      nodeMat=new StationNodeMaterial(m,{
        field,abrasions,aggregate,sunVec,moving,weather,finish,organic,aged,floor,
        packedRoughness,packedAO,baseRoughness:m.roughness,baseAOIntensity:m.aoMapIntensity,
        sourceMap:m.map,hasEmissive
      })
      converted.set(m,nodeMat)
    }
    o.material=nodeMat
  })
}
