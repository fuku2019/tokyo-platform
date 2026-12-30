import { CylinderGeometry, Group, Mesh, Vector3 } from 'three'
import { bridge, trackX, type Island } from './layout'
import { box, paint, random, rod } from './parts'
import { group } from './stationArt'
import { wreck } from './wreck'

const cable = paint(0x352820, .84, .21)
const oxide = paint(0x884926, .84, .21)
const dead = paint(0x263031, .63, .36)

// The unbatched gate modules have a local +Z axis facing the platform.
// Pivot a whole subassembly so its screws, printed faces and seals stay put.
function gates(g: Group, dice: () => number, wreck: boolean) {
  const besideCar = wreck && g.position.x < 0 && g.position.z <= 0
  const end = Math.abs(g.position.z) >= 50
  const failure = dice()
  const collapse = !end && failure < .22
  const lean = collapse ? (besideCar ? .24 : 1.14 + dice() * .38) : dice() ** 2 * .14
  const original = g.children.slice()
  for (const d of [-1, 1]) {
    const free = dice()
    const missing = collapse ? free < .61 : free < .27
    const leaf = group(g, d * 1.087, .124, 0)
    const post = group(g, d * 1.385, .041, 0)
    const loose = !collapse && free < .64
    const stripped = missing && dice() < .36
    const shattered = missing || loose || dice() < .74
    for (const o of original) {
      const x = d * o.position.x
      if (o.parent !== g || x <= 0 || x > 1.69 || !(o instanceof Mesh)) continue
      const door = x < 1.091
      if (o.material.emissiveIntensity > 0) o.material = dead
      if (door && shattered && (o.material.transparent || o.geometry.type === 'PlaneGeometry')) {
        o.visible = false
      }
      if (!door && stripped && o.position.y > .092) o.visible = false
      const sub = door ? leaf : post
      o.position.sub(sub.position)
      sub.add(o)
    }
    post.rotation.x = -lean
    // Support a toppled cabinet on its outer bottom edge.
    const rise = .142 * Math.sin(lean)
    post.position.y += rise
    leaf.visible = !missing
    if (missing) {
      box(g, oxide, d * 1.062, .159, 0, .155, .087, .063)
      for (let i = 0; i < 3; i++) {
        const x = d * (1.09 - .63 * dice())
        rod(g, oxide, d * 1.1, .171, 0, x, .046 + .173 * dice(), -.157 * dice(), .013, 5)
      }
    } else {
      const fall = loose ? dice() * (besideCar ? .22 : 1.32) : 0
      leaf.position.y += rise - .083 * (1 - Math.cos(lean))
      leaf.position.z -= Math.sin(lean) * .083
      leaf.rotation.set(-lean - fall, -d * (loose ? .12 * dice() : 0),
        d * (.007 + (loose ? .093 : .008) * dice()), 'YXZ')
    }
    if (stripped) {
      for (let i = 0; i < 5; i++) {
        const x = d * (1.158 + dice() * .45)
        rod(g, oxide, x, .066, .054, x + .081 * dice(), .14 + .25 * dice(), -.095, .017, 6)
      }
    } else if (missing || loose) {
      const a = new Vector3(d * 1.12, .041 + rise + .478 * Math.cos(lean), -.478 * Math.sin(lean))
      const b = new Vector3(d * (1.1 - .23 * dice()), .16, -.113)
      const c = new Vector3(d * (1 - .74 * dice()), .035, -.23)
      rod(g, cable, a.x, a.y, a.z, b.x, b.y, b.z, .012)
      rod(g, cable, b.x, b.y, b.z, c.x, c.y, c.z, .012)
    }
  }

  if (end) return
  const truss = group(g, 2.5, .085, 0)
  for (const o of original) {
    if (o.position.x <= 1.69 || o.parent !== g) continue
    o.position.sub(truss.position)
    truss.add(o)
    if (o.scale.y === .69 && o.scale.x < .05 && dice() < .32) {
      o.visible = dice() > .52
      o.rotation.z = (dice() - .5) * .58
    }
  }
  truss.rotation.x = -Math.min(1.5, lean + dice() ** 3 * (besideCar ? .094 : .56))
  if (collapse) truss.position.y += .06
  if (failure > .91) truss.visible = false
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

// Runs of platform doors swept into the water, listed as [west, east]. The
// wreckage between the platforms crosses where both edges stand open.
const gaps = [
  [[-40, -35, -20, 0, 5, 10, 25, 30, 35], [-35, -15, 0, 5, 10, 25, 30, 45]],
  [[-45, -30, -10, -5, 10, 25, 30, 40], [-40, -25, -20, 0, 15, 20, 35]],
]

// A lattice beam from the overhead line has come down across tracks 2 and 3.
// Chequer plates from the walkway above it have settled into a crossing.
function crossing(root: Group) {
  const dice = random(7703)
  const {z, west, east} = bridge
  const length = west - east + 1.1, x = (west + east) / 2
  for (const s of [-1, 1]) {
    box(root, oxide, x, -.115, z + s * .57, length, .19, .11, 0, 0, .006 * s)
    box(root, cable, x, -.42, z + s * .57, length, .07, .13, 0, 0, .006 * s)
    for (let i = 0; i < 16; i++) {
      const t = east - .3 + (i + .5) * length / 16.5
      box(root, dead, t, -.27, z + s * .57, .045, .4, .06, 0, 0, i % 2 ? .82 : -.82)
    }
  }
  for (let i = 0; i < 9; i++) {
    const t = east - .28 + (i + .5) * length / 9
    box(root, i % 3 === 1 ? dead : oxide, t, -.012 + (i % 2) * .012, z + (dice() - .5) * .09,
      length / 9 + .07, .018, 1.52 + dice() * .16, (dice() - .5) * .012, (dice() - .5) * .05, (dice() - .5) * .01)
    for (const s of [-1, 1]) rod(root, dead, t, -.005, z + s * .66, t, .019, z + s * .66, .017, 6)
  }
  // The bent end of the beam still leans on the far kerb.
  for (const s of [-1, 1]) rod(root, oxide, east - .5, -.05, z + s * .57, east - 1.5, .34 + .1 * s, z + s * .73, .045, 6)
}

export function afterRails(root: Group, island: Island) {
  const dice = random(49166 + island.seed)
  const open = gaps[island.seed ? 1 : 0]
  const removed = new Set<string>()
  for (const o of root.children) {
    const { x, y, z } = o.position
    if (o instanceof Group && Math.abs(x) === 3.9 && y === 0 &&
        z % 5 === 0 && Math.abs(o.rotation.y) === Math.PI / 2) {
      gates(o, dice, island.wreck)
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
  if (island.wreck) {
    wreck(root)
    crossing(root)
  }
}
