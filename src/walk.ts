import * as T from 'three'
import { footing } from './footing'
import { localX, start as origin, straighten } from './layout'
import { Soundscape } from './audio'
import { waterMargin, splash } from './waterline'
import { transit, tremor, reveal, collapse } from './transit'
import type { stationUI } from './ui'
import { headCamera } from './head'
import { StepCycle, haste, runSpeed, walkSpeed } from './steps'

const {damp,clamp,smoothstep}=T.MathUtils
const start={...origin,yaw:.046,pitch:-.17}
const gravity=9.8
// Just enough to get from the flooded tracks back onto a platform
const jumpHeight=1.5
// The body moves in short steps. In a long frame it would otherwise pass through
// a thin fence, or a running jump reach the other platform across the tracks.
const stepLength=.1
// A key pressed just before touching down still counts.
const patience=.14
const isMovementKey=(code:string)=>/^Key[WASD]$/.test(code)
const isRunKey=(code:string)=>code==='ShiftLeft'||code==='ShiftRight'

export function walker(canvas:HTMLCanvasElement, camera:T.PerspectiveCamera, ui:ReturnType<typeof stationUI>) {
  const head=headCamera(camera)
  const pos=new T.Vector2(start.x,start.z)
  const velocity=new T.Vector2()
  const target=new T.Vector2()
  const last=new T.Vector2()
  const before=new T.Vector2()
  const keys=new Set<string>()
  const audio=new Soundscape()
  const help=(show:boolean)=>document.body.classList.toggle('help',show)
  let pitch=start.pitch,yaw=start.yaw,facing=yaw
  const steps=new StepCycle()
  let aim=yaw,tilt=pitch,crouch=0
  // Height above the floor and vertical speed, and the knees giving on landing
  let lift=0,rising=0,jump=0,squat=0,bend=0
  // A small hop on the stairs
  let hopping=false
  // How far the water slows the viewer down
  let wade=0
  let dragging=false, crouchToggle=false
  let lookPointerId:number|null=null, lookX=0, lookY=0
  let stickPointerId:number|null=null, stickX=0, stickY=0
  let turnFrom:number|undefined
  let tiltFrom=0, manual=false
  const stick=document.getElementById('stick')
  const stickKnob=document.getElementById('stickKnob')
  const btnJump=document.getElementById('btnJump')
  const btnCrouch=document.getElementById('btnCrouch')
  const btnMute=document.getElementById('btnMute')
  const btnRestart=document.getElementById('btnRestart')
  function resetStick(){
    stickPointerId=null
    stickX=0; stickY=0
    stick?.classList.remove('active')
    if(stickKnob)stickKnob.style.transform=''
  }
  function updateStick(clientX:number,clientY:number){
    if(!stick||!stickKnob)return
    const rect=stick.getBoundingClientRect()
    const radius=rect.width*.34
    const dx=clientX-(rect.left+rect.width*.5)
    const dy=clientY-(rect.top+rect.height*.5)
    const dist=Math.hypot(dx,dy)
    const clamped=Math.min(dist,radius)
    const nx=dist>0?dx/dist:0, ny=dist>0?dy/dist:0
    const mag=clamped/radius
    stickKnob.style.transform=`translate(${(nx*clamped).toFixed(1)}px,${(ny*clamped).toFixed(1)}px)`
    if(mag<.08){stickX=0;stickY=0}
    else{
      const scaled=(mag-.08)/.92
      stickX=nx*scaled
      stickY=-ny*scaled
    }
  }
  function move(dx:number,dy:number) {
    if(transit.seconds>=0 && (dx||dy))manual=true
    aim-=clamp(dx,-350,350)*.00192
    tilt=clamp(tilt-clamp(dy,-350,350)*.00192,-1.08,.42)
  }
  const locked=()=>document.pointerLockElement===canvas
  function begin(){
    transit.running=true
    audio.start()
    help(false)
  }
  function resetPointer(){
    dragging=false
    if(lookPointerId!==null && canvas.hasPointerCapture(lookPointerId))canvas.releasePointerCapture(lookPointerId)
    lookPointerId=null
    resetStick()
  }
  function clear(){
    resetPointer()
    keys.clear()
    velocity.set(0,0)
    jump=0
  }
  function restart(){
    lift=rising=squat=bend=wade=0
    hopping=false
    pos.set(start.x,start.z)
    footing.restart()
    aim=yaw=start.yaw
    tilt=pitch=start.pitch
    facing=yaw
    head.restart()
    steps.reset()
    crouch=0
    crouchToggle=false
    btnCrouch?.setAttribute('aria-pressed','false')
    transit.restart()
    ui.resetCrossing()
    begin()
    clear()
  }
  document.addEventListener('pointerlockchange',()=>{
    if(locked())resetPointer()
    else clear()
    help(!locked())
  })
  window.addEventListener('blur',()=>{clear();audio.pause()})
  window.addEventListener('focus',()=>{if(transit.running)audio.start()})
  canvas.addEventListener('pointerdown',event=>{
    if(!document.body.classList.contains('ready'))return
    if(event.pointerType==='touch'){
      begin()
      if(lookPointerId===null){
        lookPointerId=event.pointerId
        lookX=event.clientX
        lookY=event.clientY
        try { canvas.setPointerCapture(event.pointerId) } catch { /* ignore */ }
      }
      return
    }
    if(event.button!==0)return
    dragging=true
    begin()
    canvas.focus()
    if(!locked()) {
      // Drag and arrow-key look remain usable in embedded browser windows.
      try {void canvas.requestPointerLock?.()?.catch(()=>{})} catch { /* drag */ }
    }
  })
  canvas.addEventListener('pointermove',event=>{
    if(event.pointerId===lookPointerId){
      const dx=event.clientX-lookX, dy=event.clientY-lookY
      lookX=event.clientX; lookY=event.clientY
      move(dx*1.45,dy*1.45)
    }
  })
  const endLook=(event:PointerEvent)=>{
    if(event.pointerId===lookPointerId)lookPointerId=null
  }
  canvas.addEventListener('pointerup',endLook)
  canvas.addEventListener('pointercancel',endLook)
  canvas.addEventListener('lostpointercapture',endLook)
  // Keep a pinch on the trackpad from zooming the page.
  canvas.addEventListener('wheel',event=>event.preventDefault(),{passive:false})
  // iOS Safari reliably unlocks AudioContext on touchend as well as pointerdown.
  canvas.addEventListener('touchend',()=>{if(transit.running)audio.start()},{passive:true})

  if(stick){
    stick.addEventListener('pointerdown',event=>{
      if(!document.body.classList.contains('ready') || stickPointerId!==null)return
      event.stopPropagation()
      begin()
      stickPointerId=event.pointerId
      stick.classList.add('active')
      try { stick.setPointerCapture(event.pointerId) } catch { /* ignore */ }
      updateStick(event.clientX,event.clientY)
    })
    stick.addEventListener('pointermove',event=>{
      if(event.pointerId!==stickPointerId)return
      event.stopPropagation()
      updateStick(event.clientX,event.clientY)
    })
    const endStick=(event:PointerEvent)=>{
      if(event.pointerId===stickPointerId)resetStick()
    }
    stick.addEventListener('pointerup',endStick)
    stick.addEventListener('pointercancel',endStick)
  }

  window.addEventListener('pointerup',()=>{dragging=false})
  window.addEventListener('mousemove',e=>{
    if(locked()||dragging)move(e.movementX,e.movementY)
  })
  function cross(){
    if(!footing.solid)return
    ui.acknowledgeTravel()
    begin()
    transit.travel()
    canvas.focus()
  }
  document.querySelectorAll('#cross,#mobileCross,#returnHint').forEach(button=>button.addEventListener('click',cross))
  function hop(){
    begin()
    jump=patience
  }
  // A click would wait until the finger on the stick is lifted.
  btnJump?.addEventListener('pointerdown',hop)
  btnJump?.addEventListener('click',event=>{if(!event.detail)hop()})
  // Otherwise Space would press a button again after a click.
  document.addEventListener('click',event=>{
    if(event.detail && event.target instanceof Element && event.target.closest('button'))canvas.focus()
  })
  btnCrouch?.addEventListener('click',()=>{
    begin()
    crouchToggle=!crouchToggle
    btnCrouch.setAttribute('aria-pressed',String(crouchToggle))
  })
  btnMute?.addEventListener('click',()=>{
    begin()
    const muted=audio.toggle()
    btnMute.setAttribute('aria-pressed',String(muted))
  })
  btnRestart?.addEventListener('click',restart)
  window.addEventListener('keydown',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey||e.repeat||!document.body.classList.contains('ready'))return
    if(e.target instanceof HTMLSelectElement && e.code.startsWith('Arrow'))return
    if(e.code==='KeyF'){ui.toggleReflections();return}
    if(e.code==='KeyH'){document.body.classList.toggle('help'); return}
    if(e.code==='KeyM'){const muted=audio.toggle();btnMute?.setAttribute('aria-pressed',String(muted));return}
    if(e.code==='KeyP'){ui.togglePerf();return}
    if(e.code==='KeyT'){e.preventDefault();cross();return}
    if(e.code==='Space'){
      // Leave the key to a control that has been reached with the keyboard.
      if(e.target instanceof HTMLSelectElement || e.target instanceof HTMLButtonElement)return
      e.preventDefault()
      hop()
      return
    }
    if(e.code==='Escape'){clear();help(true);return}
    if(e.code==='KeyR'){restart();return}
    const lookOrCrouch=/^(KeyC|Arrow(Up|Down|Left|Right))$/.test(e.code)
    if(!isMovementKey(e.code) && !isRunKey(e.code) && !lookOrCrouch)return
    e.preventDefault()
    keys.add(e.code)
    begin()
  })
  window.addEventListener('keyup',e=>{keys.delete(e.code)})
  const down=(code:string)=>Number(keys.has(code))
  function footfall(side:number,force:number,t:number){
    if(footing.area==='track'){
      splash(pos.x+side*Math.cos(facing),pos.y-side*Math.sin(facing),t)
      audio.wade(force,side)
      return
    }
    const x=pos.x+side*Math.cos(facing)-.17*Math.sin(facing)
    const z=pos.y-side*Math.sin(facing)-.17*Math.cos(facing)
    const wet=transit.age.value>.5?smoothstep(waterMargin(straighten(x,z),z),0,.21):0
    if(wet>0)splash(x,z,t)
    audio.step(force,footing.solid && Math.abs(localX(straighten(pos.x,pos.y)))>2.95,wet,side)
  }
  function takeOff(t:number){
    jump=0
    footfall(Math.floor(steps.cycle/Math.PI)%2?.111:-.111,1.6,t)
    // Stay clear of the ceiling over the stairs.
    hopping=footing.area==='above' && !footing.upstairs
    rising=Math.sqrt(2*gravity*(hopping?.24:jumpHeight))
  }
  function touchDown(speed:number,t:number){
    lift=rising=0
    hopping=false
    squat=clamp(speed*.07,.08,.34)
    for(const side of [-.111,.111])footfall(side,.62*speed,t)
  }
  // Moves the viewer over the ground, off the edge of it or through the air. The
  // floor changes smoothly along the stairs, and suddenly at the kerb above the
  // tracks.
  function travel(dt:number,t:number){
    const airborne=lift>0 || rising>0
    const {height,area}=footing
    last.copy(pos)
    pos.addScaledVector(velocity,dt)
    if(velocity.lengthSq()>0 || footing.adrift(pos))footing.constrain(pos,last,lift)
    const drop=height-footing.height
    // Running upstairs is faster than a hop, which goes along with the steps.
    if(airborne || area==='platform' && footing.area==='track')lift+=hopping?Math.max(0,drop):drop
    if(!airborne || !dt)return
    lift+=(rising-.5*gravity*dt)*dt
    rising-=gravity*dt
    if(rising>0 && lift>footing.headroom(pos))rising=0
    if(lift<=0)touchDown(Math.max(1,-rising),t)
  }
  function update(dt:number,t:number){
    const time=transit.seconds
    if(time<0){
      manual=false
      turnFrom=undefined
    }
    move(857*dt*(down('ArrowRight')-down('ArrowLeft')),631*dt*(down('ArrowDown')-down('ArrowUp')))
    const strafe=clamp(down('KeyD')-down('KeyA')+stickX,-1,1)
    const forward=clamp(down('KeyW')-down('KeyS')+stickY,-1,1)
    const stickMag=Math.hypot(stickX,stickY)
    // Only a stationary viewer glances up automatically. Any look or walking
    // input takes over immediately, from the angle already on screen.
    if(!transit.manual && time>.4 && time<4.5) {
      if(strafe||forward)manual=true
      if(!manual){
        if(turnFrom===undefined){turnFrom=aim;tiltFrom=tilt}
        const u=T.MathUtils.smootherstep(time,.67,4.18)
        const arc=-.396-turnFrom
        aim=turnFrom+Math.atan2(Math.sin(arc),Math.cos(arc))*u
        tilt=T.MathUtils.lerp(tiltFrom,.117,u)
      }
    }
    yaw=damp(yaw,aim,26,dt)
    pitch=damp(pitch,tilt,25,dt)
    const wading=footing.area==='track'
    wade=damp(wade,wading && !lift?1:0,wading?9:4,dt)
    // Crouching would put the head under water.
    crouch=damp(crouch,wading?0:Math.max(down('KeyC'),crouchToggle?1:0),10,dt)
    const fast=down('ShiftLeft')||down('ShiftRight')||stickMag>.85
    const pace=(fast?runSpeed:walkSpeed)*(1-crouch*.58)*(1-.4*wade)
    const moveScale=Math.min(1,Math.hypot(strafe,forward))
    const sin=Math.sin(yaw),cos=Math.cos(yaw)
    target.set(strafe*cos-forward*sin,-forward*cos-strafe*sin)
    if(target.lengthSq()>0)target.normalize().multiplyScalar(pace*moveScale)
    // The body turns to where it is going, which places the footfalls.
    const desired=target.lengthSq()?Math.atan2(-target.x,-target.y)-facing:0
    const rotation=steps.steer(dt,Math.atan2(Math.sin(desired),Math.cos(desired)))
    facing+=rotation
    if(jump>0 && !lift && !rising)takeOff(t)
    jump-=dt
    const airborne=lift>0 || rising>0
    // There is little to push against in the air.
    velocity.lerp(target,1-Math.exp(-dt*(airborne?2.4:wading?6:target.lengthSq()?10:14)))
    before.copy(pos)
    const count=Math.max(1,Math.ceil(velocity.length()*dt/stepLength))
    for(let i=0;i<count;i++)travel(dt/count,t)
    const traveled=pos.distanceTo(before)
    const speed=traveled/Math.max(.0001,dt)
    if(airborne)steps.fly(dt,Math.min(speed,runSpeed),crouch)
    else if(steps.advance(dt,traveled,speed,crouch,rotation)){
      footfall(Math.floor(steps.cycle/Math.PI)%2?.111:-.111,Math.max(speed/haste,Math.abs(steps.turn)),t)
    }
    squat=damp(squat,0,8,dt)
    bend=damp(bend,squat,26,dt)
    const knees=Math.min(1,crouch+bend)
    const air=smoothstep(lift,0,.22)
    const height=footing.height+lift
    const motion=(steps.weight+.39*steps.run)*(1-air)
    head.update(dt,t,camera.position.set(pos.x,height,pos.y),yaw,pitch,knees,motion,steps.cycle,strafe,yaw-aim)
    audio.position(pos.x,pos.y,yaw,height)
    if(time>=0) {
      const kick=.51*tremor(time,.68)+tremor(time,reveal)+1.26*tremor(time,collapse)
      const tide=transit.field.value.z
      camera.rotation.x+=.032*kick+.0026*tide*Math.sin(1.9*time)
      camera.rotation.y+=.009*kick*Math.cos(63*time)
      camera.rotation.z+=.019*kick+.014*tide*Math.cos(.79*time)
      camera.position.y+=.058*kick
    }
    return motion
  }
  return {
    update,
    get x(){return pos.x},
    get z(){return pos.y},
    // Nobody can arrive in the other era on the stairs, upstairs or in the
    // water. The automatic train event waits there too.
    get solid(){return footing.solid}
  }
}
