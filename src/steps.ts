import { MathUtils } from 'three'

const {clamp,damp,smoothstep}=MathUtils
const {PI,abs}=Math
// The platforms are long, so the viewer covers them faster than a person would.
// The strides grow with it and keep their rhythm.
export const haste=2
export const walkSpeed=1.69*haste,runSpeed=3.12*haste

export class StepCycle {
  cycle=PI/2
  stride=.77*haste
  weight=0
  run=0
  turn=0
  pivot=0

  reset(){
    this.cycle=PI/2
    this.weight=this.run=this.turn=this.pivot=0
  }

  // The inside foot opens first when setting off sideways. A reversal
  // takes several short steps even if there's very little translation.
  steer(dt:number,angle:number){
    if(!this.weight && !this.turn && angle>.3)this.cycle=1.5*PI
    // Integrate a critically damped spring on the remaining yaw. Limit
    // its input for large turns so a reversal starts with the same ease
    // as a quarter turn and settles without swinging back.
    const frequency=14,maxRate=6.25
    const limit=2*maxRate/frequency
    const offset=clamp(angle,-limit,limit)
    const rate=this.turn*maxRate
    const change=(frequency*offset-rate)*dt
    const decay=Math.exp(-frequency*dt)
    this.turn=(rate+frequency*change)*decay/maxRate
    // Keep short steps through a change of turn direction.
    this.pivot=damp(this.pivot,abs(this.turn),15,dt)
    return offset-(offset+change)*decay
  }

  advance(dt:number,distance:number,speed:number,crouch:number,rotation:number){
    this.weight=damp(this.weight,Math.min(speed/walkSpeed,1),14,dt)
    // Keep the running posture through a cut, even as the player brakes.
    this.run=damp(this.run,smoothstep(speed,walkSpeed,runSpeed),10-9.5*abs(this.turn),dt)
    const step=(.77+.29*this.run)*haste
    this.stride=step*(1-.38*crouch)
    if(this.weight<.001 && this.pivot<.001 && abs(this.turn)<.001)this.reset()
    const old=Math.floor(this.cycle/PI)
    // Use the faster of the linear and angular cadences, never add them.
    this.cycle+=PI*Math.max(distance/this.stride,abs(rotation)/1.68)
    return Math.floor(this.cycle/PI)!==old
  }

  // In the air the legs stay apart, in the widest part of the stride. Stop
  // just past the footfall, which is heard on landing.
  fly(dt:number,speed:number,crouch:number){
    this.advance(dt,0,speed,crouch,0)
    if(this.weight>.2)this.cycle=damp(this.cycle,PI*Math.round((this.cycle-.25)/PI)+.25,9,dt)
  }
}
