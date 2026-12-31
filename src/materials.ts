import * as T from 'three'
import { EnvironmentNode, MeshStandardNodeMaterial, PhysicalLightingModel } from 'three/webgpu'
import {
  Discard, Fn, If, abs, attribute, cameraViewMatrix, cameraWorldMatrix, clamp, diffuseColor, dot,
  exp, float, floor, fract, fwidth, mat3, materialEmissive, materialEnvIntensity,
  materialMetalness, materialReference, materialRoughness, max, min, mix, mod, normalView, normalWorld,
  normalWorldGeometry, normalize, pmremTexture, positionViewDirection, positionWorld,
  pow4, roughness, select, sign, sin, smoothstep, step, texture, texture3D, uv, vec2, vec3, vec4
} from 'three/tsl'
import { cells, origin, pitch, trains, sunDir, summerSun } from './daylight'
import { climb, localXTSL, sobu, stairs, subway, type Line } from './layout'
import { reflectionFloor } from './waterline'
import { undulateTSL } from './fish'
import { currentTSL } from './rivergrass'
import { leafDirectScatterTSL, leafOpticalTSL, leafThicknessTSL } from './foliage'
import { scuffMap, surface } from './surface'
import { transit, reveal, collapse } from './transit'
import { avatarVisibility } from './avatarShadow'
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

// The passage lies below the probe field and only has its own tubes. Fade to
// their light on the way down the stairs.
const subwayTSL=Fn(([p]:[any])=>{
  const out=float(0).toVar()
  If(p.y.lessThan(-.6).and(p.y.greaterThan(stairs.floor-.3)).and(p.z.greaterThan(subway.south-.2)).and(p.z.lessThan(stairs.top)),()=>{
    const passage=p.z.lessThan(subway.north+.06).and(p.y.lessThan(stairs.floor+subway.height+.05))
      .and(p.x.greaterThan(subway.east-.1)).and(p.x.lessThan(subway.west+.1))
    const flight=abs(localXTSL(p.x)).lessThan(1.01).and(p.z.greaterThan(subway.north))
    out.assign(select(passage,float(1),select(flight,smoothstep(.6,3.4,p.y.negate()),float(0))))
  })
  return out
})

function subwayLightTSL(p:any,n:any){
  // Soften the corners and let the light pool under each fixture.
  const across=min(p.z.sub(subway.south),float(subway.north).sub(p.z).abs())
  const corner=smoothstep(-.02,.55,min(across,p.y.sub(stairs.floor))).mul(.34).add(.66)
  const bay=(subway.west-subway.east)/6
  const pool=abs(fract(p.x.sub(subway.east).div(bay)).sub(.5)).mul(-.34).add(1.09)
  const facing=mix(float(.36),float(.74),n.y.mul(.5).add(.5))
  return vec3(.97,1,.93).mul(facing).mul(corner).mul(pool)
}

// The probes end just above the canopies. Around the line overhead, estimate
// how much of the sky is left between the roofs, decks and stair walls.
// x: share of this estimate, y: openness, z: share inside the first flight,
// which the probes on the platform reach but cannot resolve.
const aloftTSL=Fn(([p,n]:[any,any])=>{
  const out=vec3(0).toVar()
  const u=abs(p.z.sub(sobu.z)).toVar()
  If(p.y.greaterThan(-.05).and(u.lessThan(climb.foot+.2)).and(p.x.greaterThan(sobu.east-1)).and(p.x.lessThan(sobu.west+1)),()=>{
    const {[-1]:south,1:north}=sobu.halls
    const within=(hall:typeof south)=>select(p.x.greaterThan(hall.east).and(p.x.lessThan(hall.west)),float(hall.depth),float(sobu.narrow))
    const depth=select(p.z.lessThan(sobu.z),within(south),within(north)).toVar()
    // Faces on the outside of the building see the whole street.
    const outward=n.z.mul(sign(p.z.sub(sobu.z)))
    const facade=smoothstep(depth.sub(.1),depth.add(.05),u).mul(smoothstep(.2,.7,outward))
    const hall=smoothstep(sobu.rail-.3,sobu.rail+.4,p.y)
    const between=smoothstep(4.4,1.6,u).mul(.5)
    // Daylight falls through the roof lights and the windows at the back.
    const lights=smoothstep(sobu.narrow-1.4,sobu.narrow+2,u).mul(.16)
    const edge=smoothstep(9.6,12.6,u).mul(.3)
    const upper=float(.3).add(between).add(lights).mul(smoothstep(11.4,12.6,p.y).mul(.5).add(1))
    const under=float(.1).add(smoothstep(8,12.4,u).mul(.24))
    const well=abs(localXTSL(p.x)).lessThan(climb.half+.06)
    const slope=clamp(float(climb.foot).sub(u).mul(climb.rise/climb.tread),0,climb.landing)
    const flight=select(well.and(u.greaterThan(sobu.lane)).and(p.y.greaterThan(slope.sub(.24))).and(p.y.lessThan(sobu.deck-.4)),smoothstep(climb.foot-3.2,climb.foot+.2,u).oneMinus(),float(0))
    const inside=select(u.greaterThan(sobu.side).and(p.y.lessThan(sobu.deck-.4)),float(.3).add(edge.mul(.1)),mix(under,upper,hall))
    const beside=max(smoothstep(sobu.side,sobu.side+3.4,u).oneMinus(),smoothstep(5,6.6,p.y).mul(smoothstep(depth.add(.3),depth.add(1.2),u).oneMinus()))
    const shaft=well.and(u.greaterThan(sobu.side)).and(p.y.lessThan(sobu.deck-.4))
    const covered=select(shaft,float(1),facade.oneMinus().mul(beside)).mul(smoothstep(1,4.6,p.y))
      .mul(max(step(u,climb.shaft+.1),step(5,p.y)))
    // Above the roofs nothing shades the sheets.
    out.assign(vec3(max(covered.mul(smoothstep(12.8,13.3,p.y).oneMinus()),flight),inside,flight))
  })
  return out
})

function stationLightPairTSL(field:T.Data3DTexture, p:any, n:any, needBack:boolean, below:boolean){
  const outdoors=smoothstep(origin.x-.25,origin.x+1.35,p.x).oneMinus()
    .add(smoothstep(6.4,8,p.x)).add(smoothstep(51,56,abs(p.z)))
    .add(smoothstep(3.9,5,p.y)).add(smoothstep(.3,1.8,p.y.negate())).toVar()
  const ny=n.y.mul(.5).add(.5)
  const open=mix(vec3(.125,.098,.082),vec3(.48,.57,.73),ny)
  const extFront=open.toVar()
  if(below){
    const aloft=aloftTSL(p,n).toVar()
    If(aloft.x.greaterThan(0),()=>{
      // Tubes under the roof light the floor, which warms the ceiling.
      const lamps=mix(vec3(.13,.115,.1),vec3(.2,.215,.2),ny)
      extFront.assign(mix(open,open.mul(aloft.y).add(lamps),aloft.x))
      outdoors.assign(max(outdoors,aloft.z))
    })
  }
  const front=extFront.toVar()
  const extBack=needBack?mix(vec3(.125,.098,.082),vec3(.48,.57,.73),ny.oneMinus()):null
  const back=needBack?extBack!.toVar():null
  If(outdoors.lessThan(1),()=>{
    const gridMin=vec3(origin.x,origin.y,origin.z)
    const gridSize=vec3(cells.x,cells.y,cells.z)
    const n2=n.mul(n)
    const fx=select(n.x.greaterThanEqual(0),float(0),float(1))
    const fy=select(n.y.greaterThanEqual(0),float(2),float(3))
    const fz=select(n.z.greaterThanEqual(0),float(4),float(5))
    const qF=p.add(n.mul(.185)).sub(gridMin).div(pitch)
    const uvF=clamp(qF,vec3(0),gridSize.sub(1)).add(.5).div(gridSize)
    const sampleF=(face:any)=>texture3D(field,vec3(face.add(uvF.x).div(6),uvF.y,uvF.z)).level(lod0).rgb
    const radF=sampleF(fx).mul(n2.x).add(sampleF(fy).mul(n2.y)).add(sampleF(fz).mul(n2.z))
    front.assign(mix(radF,extFront,outdoors))
    if(needBack){
      const qB=p.sub(n.mul(.185)).sub(gridMin).div(pitch)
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
    const bulb=step(3.14,atStation.y).mul(step(atStation.y,3.25))
    const electrical=mix(vec3(1),vec3(.061,.118,.18),power)
    out.assign(electrical.mul(mix(vec3(1),mix(vec3(.045),vec3(1.1,2.77,3.21),alive.mul(corona)),power.mul(bulb))))
  })
  return out
})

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
    const avatarLight=avatarVisibility(positionWorld)
    reflectedLight.directDiffuse.mulAssign(avatarLight)
    reflectedLight.directSpecular.mulAssign(avatarLight)
    if(!this.opts.moving && !this.opts.weather){
      // The fixed shadow map excludes the moving trains. Intersect the key light
      // against each occupied span to shade the tracks and platforms as they pass.
      const sun=vec3(this.opts.sunVec.x,this.opts.sunVec.y,this.opts.sunVec.z)
      for(const train of Object.values(trains)){
        const middle=vec3(train.x,1.175,train.y),size=vec3(1.43,1.545,train.z)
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
      const across=localXTSL(atStation.x)
      const lamp=vec3(atStation.x.sub(across).add(sign(across).mul(2.97)),3.2,floor(atStation.z.sub(4).div(12)).mul(12).add(10))
      const rawOffset=lamp.sub(atStation)
      const offset=vec3(rawOffset.x,rawOffset.y,sign(rawOffset.z).mul(max(0,abs(rawOffset.z).sub(1.28))))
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
      const st=vec2(hall?positionWorld.x:localXTSL(positionWorld.x),positionWorld.z).toVar()
      const tiles=st.div(hall?vec2(.4,.4):finish==='edge'?vec2(.32,.45):vec2(.295,.59))
      const square=floor(tiles)
      const g=fract(tiles).sub(.5)
      const dist=float(.5).sub(abs(g))
      const width=min(fwidth(tiles),vec2(.28))
      const t=fract(fract(dot(square,vec2(.06711,.5306))).mul(52.982))
      const line=hall?[vec2(.006,.006),vec2(.013,.013)]:[vec2(.003,.001),vec2(.009,.005)]
      const grout=smoothstep(line[0].sub(width.mul(.5)),line[1].add(width.mul(.5)),dist).oneMinus()
      const bevel=smoothstep(vec2(.002),vec2(.019,.012).add(width.mul(.45)),dist).oneMinus()
        .mul(smoothstep(vec2(.024),vec2(.097),width).oneMinus())
      const groove=max(grout.x,grout.y)
      const scuffs=texture(abrasions,st.mul(.126)).r
      const pits=texture(aggregate,st.mul(.525)).g
      const dirt=texture(aggregate,st.mul(.089)).g
      const edgeDirt=hall?float(0):smoothstep(0,.43,abs(abs(st.x).sub(3))).oneMinus()
      const grain=float(.97).add(clamp(pits.sub(.108).mul(1.12),-.13,.21))
      const abrasion=clamp(scuffs.mul(1.05).sub(.05),.28,1)
      diffuseColor.rgb.mulAssign(vec3(.96,.99,1).mul(float(.875).add(t.mul(.2))).mul(grain).mul(abrasion))
      diffuseColor.rgb.mulAssign(mix(.965,1.125,smoothstep(.06,.29,dirt)))
      diffuseColor.rgb.mulAssign(float(1).sub(edgeDirt.mul(.22)))
      diffuseColor.rgb.mulAssign(float(1).sub(groove.mul(.71)))
      roughVar.assign(clamp(
        roughVar.sub(.105).add(t.mul(.072)).add(groove.mul(.35)).add(abs(pits.sub(.09)).mul(.34)).add(scuffs.oneMinus().mul(.36)),
        .32,.94
      ))
      this.pavingSlope=vec3(sign(g.x).mul(bevel.x),0,sign(g.y).mul(bevel.y)).toVar()
    }else if(aged){
      const absN=abs(normalWorldGeometry)
      const az=moving?positionWorld.z.sub(trains[moving].y).mul(trains[moving].w):positionWorld.z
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
