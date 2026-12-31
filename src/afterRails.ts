import { Box3, CylinderGeometry, Group, Mesh, Vector3, type Object3D } from 'three'
import { deckEdge, islands, swept, trackX, wreckFront, type Island } from './layout'
import { box, paint, random, rod, sunken } from './parts'
import { opening, seam } from './railsGates'
import { group } from './stationArt'
import { wreck } from './wreck'

const cable = paint(0x352820, .84, .21)
const oxide = paint(0x884926, .84, .21)
const dead = paint(0x263031, .63, .36)
const bounds = new Box3()

// The edge of the paving, seen from a door that stands beside it
const kerb = 3.9 - deckEdge
const casing = (opening + seam) / 2

// Turn a part standing at the origin of its group towards the track, so that
// the point at the given height and depth comes to rest on y, z.
function lay(part: Object3D, lean: number, height: number, depth: number, y: number, z: number) {
  const c = Math.cos(lean), s = Math.sin(lean)
  part.rotation.x = -lean
  part.position.y = y - height * c - depth * s
  part.position.z = z + height * s - depth * c
}
// Still bolted down, but tilting on the outer edge of its plinth
const tilt = (part: Object3D, lean: number) => lay(part, lean, 0, -.155, 0, -.155)
// Tipped over with the kerb underneath and the far end in the water
function topple(part: Object3D, hold: number, reach: number) {
  const steep = Math.asin(reach / (1.3 - hold))
  lay(part, Math.PI / 2 + steep, hold, -.18, 0, kerb)
  return (1.3 - hold) * Math.cos(steep) + .36 * Math.sin(steep)
}
// Bolts left in the paving
function anchor(g: Group, x: number, z = 0) {
  box(g, oxide, x, .027, z, .281, .053, .224)
  rod(g, dead, x, .05, z, x, .102, z, .021)
}

// The unbatched gate modules have a local +Z axis facing the platform.
// Pivot a whole subassembly so its screws, printed faces and seals stay put.
// Whatever remains has to stand on the platform, lie across the kerb or hang
// from something that does.
function gates(g: Group, dice: () => number, wreck: boolean, kept: boolean) {
  const besideCar = wreck && g.position.x < 0 && g.position.z <= wreckFront + 2.5
  const end = Math.abs(g.position.z) >= 50
  const failure = dice()
  const collapse = !end && failure < .22
  // Beside the abandoned train there is only room to lean against it.
  const fallen = collapse && !besideCar
  const lean = collapse ? .24 : dice() ** 2 * .14
  const hold = .3 + dice() * .1, reach = .58 + dice() * .16
  const original = g.children.slice()
  // What reaches out over the water is in the way of anybody wading below.
  const overhang = (x: number, width: number, reach: number, height: number) => {
    if (!kept) return
    const side = Math.sign(g.position.x)
    sunken.push({x: g.parent!.position.x + side * (deckEdge + reach / 2), z: g.position.z + side * x,
      w: reach / 2, d: width / 2, height})
  }
  let flat = false
  for (const d of [-1, 1]) {
    const free = dice()
    const missing = collapse ? free < .61 : free < .27
    const loose = !collapse && free < .64
    const stripped = missing && dice() < .36
    const shattered = missing || loose || dice() < .74
    const leaf = group(g, d * opening, .15, 0)
    const post = group(g, d * casing, 0, 0)
    for (const o of original) {
      const x = d * o.position.x
      if (o.parent !== g || x <= 0 || x >= seam || !(o instanceof Mesh)) continue
      const door = x < opening
      if (o.material.emissiveIntensity > 0) o.material = dead
      if (door && shattered && (o.material.transparent || o.geometry.type === 'PlaneGeometry')) {
        o.visible = false
      }
      // Only the plinth is left where the casing has been torn off.
      if (!door && stripped && bounds.setFromObject(o).max.y > .1) o.visible = false
      const sub = door ? leaf : post
      o.position.sub(sub.position)
      sub.add(o)
    }
    leaf.visible = !missing
    if (stripped) {
      for (let i = 0; i < 5; i++) {
        const x = d * (1.158 + dice() * .45)
        rod(g, oxide, x, .05, .054, x + .081 * dice(), .14 + .25 * dice(), -.095, .017, 6)
      }
      continue
    }
    if (missing) {
      // The foot of the leaf has stayed in its slot.
      box(post, oxide, d * (.96 - casing), .159, 0, .155, .087, .063)
      for (let i = 0; i < 3; i++) {
        const x = d * (.98 - .56 * dice() - casing)
        rod(post, oxide, d * (opening - casing), .171, 0, x, .046 + .173 * dice(), -.157 * dice(), .013, 5)
      }
    }
    if (fallen) {
      const out = topple(post, hold, reach + d * .03)
      overhang(d * casing, seam - opening, out, .5)
      if (!missing) overhang(d * opening / 2, opening, out, .5)
      anchor(g, d * casing)
    } else tilt(post, lean)
    post.updateMatrix()
    // An intact leaf moves with the casing that holds it.
    leaf.position.set(d * (opening - casing), .15, 0).applyMatrix4(post.matrix)
    leaf.rotation.set(post.rotation.x, 0, d * .007)
    if (loose) {
      if (besideCar || flat || dice() < .5) {
        // Its far corner has dropped onto the threshold.
        leaf.rotation.z = d * .15
      } else {
        // It has fallen out and lies across the kerb.
        flat = true
        leaf.position.set(d * opening, .06, .2)
        leaf.rotation.set(-Math.PI / 2, d * .12 * dice(), 0, 'YXZ')
        overhang(d * .5, 1.1, .5, .08)
      }
    }
    if (missing || loose) {
      const a = new Vector3(d * (opening - casing), fallen ? .06 : .519, 0).applyMatrix4(post.matrix)
      const c = new Vector3(d * (.9 - .66 * dice()), .012, fallen ? .06 : -.23)
      const b = a.clone().lerp(c, .4 + .3 * dice())
      b.y = Math.max(.012, b.y - .09)
      rod(g, cable, a.x, a.y, a.z, b.x, b.y, b.z, .012)
      rod(g, cable, b.x, b.y, b.z, c.x, c.y, c.z, .012)
    }
  }

  if (end) return
  const middle = group(g, 2.5, 0, 0)
  for (const o of original) {
    if (o.position.x < seam || o.parent !== g) continue
    o.position.sub(middle.position)
    middle.add(o)
  }
  if (failure > .91) {
    middle.visible = false
    for (const d of [-1, 1]) anchor(g, 2.5 + d * .5)
  } else if (fallen) {
    overhang(2.5, 1.5, topple(middle, hold, reach), .5)
    for (const d of [-1, 1]) anchor(g, 2.5 + d * .5)
  } else tilt(middle, Math.min(.27, lean + dice() ** 3 * (besideCar ? .094 : .3)))
}

// Replace selected spans, leaving the attachment points at each portal intact.
// On the occupied side, the messenger dips only as far as the wreck's roof.
function droppedSpan(root: Group, side: number, start: number, wreck: boolean) {
  const wreckBelow = wreck && side < 0 && start < 0
  const offset = start % 60 ? .152 : -.152
  const centre = trackX * side
  function point(t: number, upper: boolean) {
    const bow = 4 * t * (1 - t)
    const drift = Math.sin(start * .41 + side) * .51
    const y = upper ? 5.04 - (wreckBelow ? 1.42 : 2.24) * bow
      : 4 - (wreckBelow ? 1.21 : 2.06) * bow
    return new Vector3(centre + offset * (1 - 2 * t) + drift * bow, y, start + t * 30)
  }
  function span(a: Vector3, b: Vector3, r: number) {
    rod(root, cable, a.x, a.y, a.z, b.x, b.y, b.z, r, 6)
  }
  for (let i = 0; i < 24; i++) {
    const t = i / 24, u = t + 1 / 24
    span(point(t, true), point(u, true), .022)
    if (i % 4 === 0 && i > 0) {
      const bottom = point(t, false)
      if (i === 12 && !wreckBelow) bottom.y += .46
      span(point(t, true), bottom, .011)
      box(root, oxide, bottom.x, bottom.y, bottom.z, .055, .066, .095)
    }
    if (wreckBelow || i < 8 || i >= 16) span(point(t, false), point(u, false), .017)
  }
  if (wreckBelow) return
  // Free ends twist as they drop. A second, thinner strand has unwound.
  for (const direction of [-1, 1]) {
    const joint = point(.5 - direction / 6, false)
    for (let strand = 0; strand < 2; strand++) {
      let prev = joint
      const h = direction === 1 ? 3.26 : 2.29
      for (let i = 1; i <= 14; i++) {
        const t = i / 14
        const next = new Vector3(joint.x + Math.sin(t * (strand ? 8 : 4)) * t * .214,
          joint.y - h * t ** 1.49 + strand * t * .39,
          joint.z + direction * (1 - Math.exp(-4 * t)) * (1.42 - strand * .31))
        span(prev, next, strand ? .009 : .017)
        prev = next
      }
    }
  }
}

export function afterRails(root: Group, island: Island) {
  const dice = random(49166 + island.seed)
  const open = swept[islands.indexOf(island)]
  const removed = new Set<string>()
  for (const o of root.children) {
    const { x, y, z } = o.position
    if (o instanceof Group && Math.abs(x) === 3.9 && y === 0 &&
        z % 5 === 0 && Math.abs(o.rotation.y) === Math.PI / 2) {
      gates(o, dice, island.wreck, !open[x > 0 ? 0 : 1].includes(z))
      // Entire runs have washed away. Bolt plates still mark the edge
      // of the island, leaving a long view down the submerged rails.
      if(open[x>0 ? 0 : 1].includes(z)){
        o.visible=false
        for(const d of [-1,1]){
          box(root,oxide,x,.027,z+d*1.39,.224,.053,.281)
          rod(root,dead,x,.05,z+d*1.39,x,.102,z+d*1.39,.021)
        }
      }
    }
    if (!(o instanceof Mesh) || !(o.geometry instanceof CylinderGeometry)) continue
    // The contact, messenger, and dropper wires are the three thin conductors
    // in this vertical strip. Exclude the mast fittings and urban power lines.
    if (Math.abs(Math.abs(x) - trackX) > .16 || y < 4 || y > 5.04) continue
    if (![.008, .012, .018].includes(o.scale.x)) continue
    const side = Math.sign(x), start = 30 * Math.floor(z / 30)
    if (start < -60 || start > 30 || (side < 0 && start === 30)) continue
    o.visible = false
    removed.add(side + '/' + start)
  }
  for (const key of removed) {
    const [side, start] = key.split('/').map(Number)
    droppedSpan(root, side, start, island.wreck)
  }
  if (island.wreck) wreck(root)
}
