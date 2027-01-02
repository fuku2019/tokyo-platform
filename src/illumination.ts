import * as T from 'three'
import { CubeRenderTarget, NodeMaterial, PMREMGenerator, type WebGPURenderer } from 'three/webgpu'
import {
  Fn, cameraProjectionMatrix, cameraViewMatrix, distance, exp, float, mat3, max,
  min, mix, normalize, positionGeometry, shadow as createShadowNode, smoothstep, uniform, varying, vec3, vec4
} from 'three/tsl'
import { solarPower, skyRadianceTSL, sunDir, summerSun, summerPower } from './daylight'
import { createEclipseSky, turbulence } from './singularity'
import { transit } from './transit'
import { gpuReady, uploadCanvases } from './startup'
import { isMobile } from './device'
import { deepest, eastEdge, midline, northEnd, sobu, southEnd, start, westEdge } from './layout'

// Texels along the platforms, if the GPU allows for textures of this size
export const shadowLength=16384

// Directional shadows here are opaque depth-only (PCFShadowMap, no transmitted color),
// so omit the unused RGBA8 color attachment of the same size (128 MiB per scene).
function depthOnlyShadowNode(light:T.DirectionalLight, lightShadow:T.DirectionalLightShadow, low:boolean) {
  const node=createShadowNode(light,lightShadow) as unknown as {
    setupRenderTarget:(s:T.LightShadow,b:any)=>{shadowMap:T.RenderTarget,depthTexture:T.DepthTexture}
    setupShadowFilter:(b:any,inputs:{shadowCoord:any})=>any
  }
  if(low) {
    // The evening sun reaches nothing below the map: the squares and streets in
    // the west lie in the shade of the city. The ground is on the side of v < 0.
    const filter=node.setupShadowFilter
    node.setupShadowFilter=function(builder,inputs) {
      return inputs.shadowCoord.y.lessThan(0).select(float(0),filter.call(this,builder,inputs))
    }
  }
  node.setupRenderTarget=(s,builder)=>{
    const depthTexture=new T.DepthTexture(s.mapSize.width,s.mapSize.height)
    depthTexture.name='ShadowDepthTexture'
    depthTexture.compareFunction=builder.renderer.reversedDepthBuffer
      ? T.GreaterEqualCompare : T.LessEqualCompare
    const shadowMap=builder.createRenderTarget(s.mapSize.width,s.mapSize.height,{count:0})
    shadowMap.depthTexture=depthTexture
    return {shadowMap,depthTexture}
  }
  return node
}

function skyDome(panorama:T.Texture,future:boolean) {
  const sunVec=future?summerSun:sunDir
  const sunNode=uniform(sunVec)
  const transitNode=uniform(future?new T.Vector4(-1,0,0,0):transit.field.value)
  const dir=varying(positionGeometry,'vSkyDir')
  const material=new NodeMaterial()
  material.side=T.BackSide
  material.depthWrite=false
  material.fog=false
  material.vertexNode=Fn(()=>{
    const viewDir=mat3(cameraViewMatrix).mul(positionGeometry)
    const p=cameraProjectionMatrix.mul(vec4(viewDir,1))
    return vec4(p.xy,0,p.w)
  })()
  const eclipseSky=future?null:createEclipseSky(turbulence(),sunNode,transitNode)
  material.fragmentNode=Fn(()=>{
    const ray=normalize(dir)
    const d=distance(ray,sunNode)
    const hdr=max(skyRadianceTSL(panorama,sunVec,ray,future),vec3(0))
    if(future){
      // Separate the neutral scattering in cumulus clouds from blue sky.
      const clouds=smoothstep(.46,.93,hdr.r.div(max(.001,hdr.b)))
      const clear=mix(vec3(.097,.41,1.04),vec3(.012,.146,.69),smoothstep(.02,.75,ray.y))
      const blue=clear.mul(float(.67).add(min(2,hdr.b).mul(1.34)))
      const sky=mix(blue,hdr.mul(vec3(1.83,2.02,2.26)),clouds).add(
        vec3(1,.94,.82).mul(float(.006).div(d.mul(d).add(.002)).add(smoothstep(.005,.008,d).oneMinus().mul(35)))
      )
      return vec4(min(sky,vec3(42)),1)
    }
    const zenith=vec3(.19,.4,.78)
    const high=mix(zenith,hdr.mul(vec3(.38,.46,.65)),.71)
    const horizon=mix(vec3(.89,.485,.232),vec3(.27,.51,.85),smoothstep(.015,.52,ray.y))
    const base=mix(horizon,high,smoothstep(.23,.57,ray.y))
    const sunHalo=vec3(1,.465,.091).mul(float(.047).div(d.mul(d).add(.014)).add(smoothstep(.007,.009,d).oneMinus().mul(38)))
    const glow=vec3(1,.53,.19).mul(min(vec3(.53),hdr.mul(.049))).mul(exp(d.mul(-2.9)))
    const sky=base.add(sunHalo).add(glow)
    return vec4(eclipseSky!(ray,sky),1)
  })()
  const sky=new T.Mesh(new T.SphereGeometry(1,48,24),material)
  sky.frustumCulled=false
  sky.renderOrder=1000
  return sky
}

// Use the final reflection shader during the probe capture too. The empty
// target contributes no light until the station has been filtered into it.
// Three r187 filters the 384px faces to a 256px PMREM ending at 8px.
function reflectionTarget() {
  const target=new CubeRenderTarget(256,{
    type:T.HalfFloatType,minFilter:T.LinearMipmapLinearFilter,
    colorSpace:T.LinearSRGBColorSpace,depthBuffer:false,generateMipmaps:false
  })
  target.texture.isPMREMTexture=true
  target.texture.mipmapsAutoUpdate=false
  const levels:T.CompressedTextureMipmap[]=[]
  for(let size=target.width;size>=8;size>>=1){
    levels.push({width:size,height:size} as T.CompressedTextureMipmap)
  }
  target.texture.mipmaps=levels
  return target
}

export async function illuminate(scene:T.Scene, renderer:WebGPURenderer, panorama:T.Texture,
                           select:(camera:T.Camera,target:T.RenderTarget|null)=>void,
                           filter:PMREMGenerator,progress:(step:number)=>void,future=false) {
  const dusk=new T.Color(.65,.556,.46), night=new T.Color(.037,.082,.106)
  if(future)dusk.setRGB(.255,.529,.83)
  const fog=scene.fog=new T.FogExp2(dusk,.0076)
  let captured=false
  scene.onBeforeRender=(_renderer,_scene,camera)=>{
    if(captured)select(camera,renderer.getRenderTarget())
    const fade=future?0:transit.field.value.y
    fog.color.lerpColors(dusk,night,fade)
    fog.density=future?.0079:.0076+.003*fade
  }
  const sun=new T.DirectionalLight(future?summerPower:solarPower,1)
  const towards=future?summerSun:sunDir
  sun.target.position.set(midline,0,(southEnd+northEnd)/2)
  sun.position.copy(towards).multiplyScalar(250).add(sun.target.position)
  sun.castShadow=true
  const {shadow}=sun
  const backend=renderer.backend as unknown as {device?:{limits:{maxTextureDimension2D:number}}}
  const max=backend.device?.limits.maxTextureDimension2D??8192
  if(!isMobile && max>=shadowLength)shadow.mapSize.set(shadowLength,2048)
  else shadow.mapSize.set(isMobile?4096:8192,isMobile?2048:4096)
  // Turn the map so that the platforms run along its longer side, and frame
  // them together with the halls and the line overhead.
  const along=new T.Vector3(0,0,1).addScaledVector(towards,-towards.z).normalize()
  const up=new T.Vector3().crossVectors(towards,along)
  shadow.camera.up.copy(up)
  const frame=new T.Box2(), {west,east,z,deck,wings}=sobu
  for(const [x0,x1,y0,y1,z0,z1] of [
    [eastEdge,westEdge,-1.5,5,southEnd-4,northEnd+4],
    [east,west,sobu.underside,deck+4,z-deepest(-1),z+deepest(1)],
    [...wings[0].x,deck,deck+4,z-wings[0].to,z],
  ])for(const x of [x0,x1])for(const y of [y0,y1])for(const z of [z0,z1]){
    const p=new T.Vector3(x,y,z).sub(sun.target.position)
    frame.expandByPoint(new T.Vector2(p.dot(along),p.dot(up)))
  }
  Object.assign(shadow.camera,{left:frame.min.x,right:frame.max.x,bottom:frame.min.y,top:frame.max.y,near:2,far:420})
  shadow.camera.updateProjectionMatrix()
  shadow.normalBias=.008
  shadow.bias=-.0029/418
  shadow.radius=1.58
  shadow.autoUpdate=false
  shadow.needsUpdate=true
  ;(shadow as unknown as {shadowNode?:unknown}).shadowNode=depthOnlyShadowNode(sun,shadow,!future)
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  scene.add(sun,sun.target,skyDome(panorama,future))

  // Pre-filter the sunlit station itself, including emission and baked bounce,
  // for the view-dependent reflections in glass and brushed metal.
  const cube=new CubeRenderTarget(384,{type:T.HalfFloatType})
  const capture=new T.CubeCamera(.05,385,cube)
  capture.position.set(2,1.57,start.z-1.86)
  const radiance=reflectionTarget()
  renderer.initRenderTarget(radiance)
  scene.environment=radiance.texture
  scene.environmentIntensity=0
  renderer.setRenderTarget(cube)
  progress(0)
  await filter.compileCubemapShader()
  const compiled=renderer.compileAsync(scene,capture.children[0] as T.Camera)
  renderer.setRenderTarget(null)
  await Promise.all([compiled,uploadCanvases(renderer,scene)])
  progress(1)
  capture.update(renderer,scene)
  captured=true
  await gpuReady(renderer)
  progress(2)
  filter.fromCubemap(cube.texture,radiance)
  scene.environmentIntensity=.88
  await gpuReady(renderer)
  cube.dispose()
  return sun
}
