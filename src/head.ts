import { MathUtils, type PerspectiveCamera, type Vector3 } from 'three'
import { footing } from './footing'
import { trackLevel } from './waterline'

const {clamp,damp}=MathUtils

// The eyes of the viewer: breathing, the bob and sway of each step, and a slight
// lean into turns and side steps.
export function headCamera(camera:PerspectiveCamera){
  let height=1.563,roll=0
  return {
    restart(){
      height=1.563
      roll=0
    },
    // `at` is the position of the feet and becomes that of the eyes.
    update(dt:number,t:number,at:Vector3,yaw:number,pitch:number,crouch:number,
           walk:number,cycle:number,strafe:number,turn:number){
      const shift=Math.sin(cycle),bob=-Math.cos(cycle*2),beat=Math.sin(cycle*4)
      const breath=.0039*Math.sin(t*1.74)
      height=damp(height,1.563-.603*crouch+walk*(bob*.026+beat*.004)+breath,39,dt)
      roll=damp(roll,clamp(turn*.087,-.048,.048)-.013*strafe-.014*walk*shift,12,dt)
      at.y+=height
      // The eyes never go under water.
      if(footing.area==='track')at.y=Math.max(at.y,trackLevel+.3)
      camera.rotation.set(pitch+.134+walk*(bob*.005+.0037*beat)+breath*.41,
        yaw+(.007*shift*walk+.0014*Math.sin(t*1.22)),roll+.0018*Math.cos(t*.84),'YXZ')
      const sway=walk*.04*shift+.002*Math.sin(t*1.4)
      at.x+=Math.cos(yaw)*sway
      at.z-=Math.sin(yaw)*sway
    }
  }
}
