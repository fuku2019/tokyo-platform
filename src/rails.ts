import { Group } from 'three'
import { bend, girders, hallLines, islandSpan, midline, northEnd, railNorth, railSouth, shellLines, sobu, southEnd, trackX, type Island, type Side } from './layout'
import { box, label, once, paint, rod, slab, sunken } from './parts'
import { face } from './railsArt'
import { buildGates } from './railsGates'
import { buildTrack } from './railsTrack'

const shell = paint(0x898a81, .65, .36)
const angleIron = paint(0x59554d, .72, .44)
const alloy = paint(0x85867e, .42, .64)
const pole = paint(0x858177, .84, .05)
const conductor = paint(0x302823, .46, .53)
const cable = paint(0x222421, .82, .14)
const enamel = paint(0xcac8ae, .29, .04)
const rust = paint(0x7b4530, .88, .25)
const dark = paint(0x1f201f, .72, .29)

const mast = 8.03
// About 30 m apart, clear of the stairs and girders around the line overhead
export const portals = [...Array.from({length: 7}, (_, i) => railSouth + 30 * i), -6.5, 34, ...Array.from({length: 8}, (_, i) => 60 + 30 * i)]
const isNear = (z: number) => z > southEnd - 26 && z < northEnd + 26
// Girders that the feeders pass below
const low = [...girders.flatMap(u => [sobu.z - u, sobu.z + u]), ...hallLines, ...shellLines]

// Open truss joining the concrete poles outside tracks 1 and 4. A slimmer
// mast between tracks 2 and 3 carries the arms of both Yamanote wires.
function portal(g: Group, z: number, near: boolean) {
  // The poles follow the outer tracks.
  const west = bend(mast, z), east = bend(-islandSpan - mast, z), centre = (west + east) / 2
  const width = west - east + .06, n = 2 * Math.round(width / 1.22)
  for (const y of [5.62, 6.21]) {
    box(g, angleIron, centre, y, z, width, .106, .292)
    if (!near) continue
    for (const sign of [-1, 1]) box(g, shell, centre, y, z + sign * .132, width, .135, .034)
  }
  for (let i = 0; i < n; i++) {
    const x = centre + (i - (n - 1) / 2) * (width - .14) / n
    box(g, alloy, x, 5.916, z, .058, .847, .22, 0, 0, i % 2 ? .802 : -.802)
    if (i % 2 === 0) box(g, shell, x - .305, 5.916, z, .069, .602, .252)
  }
  box(g, angleIron, midline, 5.58, z, .31, .06, .34)
  rod(g, alloy, midline, -1.55, z, midline, 5.62, z, .105, 12)
  box(g, pole, midline, -1.2, z, .46, .52, .5)
  if (near) {
    sunken.push({x: midline, z, w: .23, d: .25, height: 5.6})
    box(g, angleIron, midline, -.925, z, .31, .03, .31)
    for (const y of [.4, 2.1, 3.27, 4.39]) rod(g, angleIron, midline, y, z, midline, y + .06, z, .122, 12)
    rod(g, dark, midline + .118, -.9, z, midline + .118, 4.3, z, .017, 6)
  }
  for (const side of [-1, 1]) rod(g, angleIron, midline, 4.74, z, midline + side * .74, 5.6, z, .034)
  for (const [side, x] of [[1, west], [-1, east]]) {
    rod(g, pole, x, -1.55, z, x, 6.82, z, .147, 12)
    box(g, pole, x, -1.17, z, .438, .613, .484)
    box(g, angleIron, x, 5.924, z, .408, .723, .459)
    rod(g, angleIron, x, 4.32, z, x - 1.16 * side, 5.62, z, .054)
    for (const h of [5.15, 6.52]) rod(g, alloy, x, h, z, x, h + .062, z, .17, 12)
    box(g, shell, x - .689 * side, 6.562, z, 1.624, .108, .098)
    rod(g, alloy, x, 5.914, z, x - 1.379 * side, 6.562, z, .021)
    for (const offset of [1.307, .45]) {
      const lx = x - offset * side
      rod(g, enamel, lx, 6.6, z, lx, 6.843, z, .046)
      if (near) {
        for (const y of [6.664, 6.75, 6.8]) {
          rod(g, enamel, lx, y, z, lx, y + .033, z, .089, 9)
        }
      }
    }
    if (!near) continue
    box(g, rust, x, -.845, z, .342, .07, .344)
    for (const y of [-.62, 1.82, 3.45, 4.31]) {
      rod(g, angleIron, x, y, z, x, y + .052, z, .166, 12)
    }
    rod(g, dark, x - side * .164, -.86, z, x - side * .164, 4.312, z, .026)
    for (let k = 0; k < 15; k++) {
      const h = .853 + k * .303, outer = x + (k % 2 ? .284 : -.284)
      rod(g, angleIron, x, h, z, outer, h, z, .014)
      rod(g, angleIron, outer, h - .026, z, outer, h + .031, z, .022)
    }
    box(g, dark, x - side * .151, .198, z, .067, .831, .319)
    box(g, shell, x - side * .206, .205, z, .094, .807, .284)
    box(g, alloy, x - side * .228, .607, z, .183, .034, .376)
  }
}

function suspension(g: Group, x: number, side: number, z: number, near: boolean, inner: boolean) {
  const mx = (inner ? -midline : mast) * side
  rod(g, alloy, x, 5.028, z, x, 5.631, z, .028)
  rod(g, enamel, x, 5.152, z, x, 5.484, z, .054)
  if (near) {
    for (let i = 0; i < 5; i++) {
      const y = 5.172 + i * .065
      rod(g, enamel, x, y, z, x, y + .026, z, .105, 10)
    }
  }
  rod(g, alloy, mx, 4.42, z, x + side * .385, 4.13, z, .038)
  rod(g, alloy, mx, 3.3, z, x + side * .785, 4.2, z, .027)
  rod(g, angleIron, x + side * .422, 4.139, z, x, 4, z, .023)
  box(g, angleIron, x, 4.021, z, .074, .049, .116)
  if (near) {
    for (let i = 0; i < 4; i++) {
      const j = .244 + i * .073
      rod(g, enamel, mx - side * j, 4.42 - j * .171, z, mx - side * (j + .04),
        4.42 - (j + .04) * .171, z, .089)
    }
  }
}

// The wire touching the pantograph stays level and alternates sideways at
// successive portals. Hangers follow the sag of the upper messenger wire.
function span(g: Group, x: number, to: number, side: number, z: number, end: number, inner: boolean) {
  const long = end - z
  rod(g, conductor, x, 4, z, to, 4, end, .012, 6)
  const sag = (s: number) => 4 * s * (1 - s)
  // The feeders dip below the girders and stairs around the line overhead.
  const under = z > -40 && end < 100
  const feeder = (s: number) => under && s > 0 && s < 1 ? 5.14 : 6.85 - (under ? 0 : .417 * sag(s))
  for (let i = 0; i < 6; i++) {
    const s = i / 6, t = (i + 1) / 6
    const x1 = x + (to - x) * s, x2 = x + (to - x) * t
    const y1 = 5.04 - .53 * sag(s), y2 = 5.04 - .53 * sag(t)
    const z1 = z + i * long / 6, z2 = z1 + long / 6
    rod(g, conductor, x1, y1, z1, x2, y2, z2, .018, 6)
    if (i) rod(g, conductor, x1, 4, z1, x1, y1, z1, .008, 4)
    if (inner) continue
    for (const lx of [6.723, 7.58]) {
      rod(g, cable, side * lx, feeder(s), z1, side * lx, feeder(t), z2, .023, 6)
    }
    const u = 8.178 * side
    rod(g, cable, u, 3.473 - .369 * sag(s), z1, u, 3.473 - .369 * sag(t), z2, .019, 6)
  }
  if (under && !inner) for (const at of low) if (at > z + long / 6 && at < end - long / 6) {
    for (const lx of [6.723, 7.58]) rod(g, cable, side * lx, 5.14, at, side * lx, 5.4, at, .045, 8)
  }
}

// Starting signals stand past the departure end of each track, facing the
// trains. The Yamanote train has the road.
const signalsFor = ({tracks, range}: Island) => ([1, -1] as Side[]).flatMap(side => {
  const {line, toward, number} = tracks[side]
  const end = range[toward > 0 ? 1 : 0]
  return [
    [4.086 * side, end + 3 * toward, -toward, line === 'yamanote' ? 2 : 0, 2 * number],
    [7.89 * side, end + 21 * toward, -toward, 0, 2 * number + 1],
    [4.086 * side, end + 75 * toward, -toward, 0, 8 + number],
  ]
})

function signal(group: Group, plates: ReturnType<typeof label>, signals: number[][], index: number) {
  const [x, z, toward, on] = signals[index]
  const g = new Group()
  g.userData.rigid = true
  group.add(g)
  g.position.set(x, 0, z)
  g.rotation.y = toward > 0 ? 0 : Math.PI
  const lamps = [
    paint(0xff2411, .2, .08, 10),
    paint(0xffac17, .2, .08, 8),
    paint(0x2ff2a3, .2, .08, 6),
  ]
  const unlit = paint(0x151c1d, .17, .36)
  box(g, pole, 0, -1.147, 0, .528, .672, .537)
  rod(g, shell, 0, -.992, 0, 0, 2.702, 0, .084, 12)
  rod(g, dark, -.09, -1.24, 0, -.09, 2.417, 0, .025)
  for (const y of [-.62, .521, 1.42, 2.491]) {
    rod(g, angleIron, 0, y, 0, 0, y + .065, 0, .143)
  }
  for (const s of [-1, 1]) {
    box(g, alloy, .204 * s, .751, -.297, .052, 3.339, .053)
    for (const y of [.362, 1.937]) {
      rod(g, angleIron, 0, y, 0, .204 * s, y, -.297, .026)
    }
  }
  for (let i = 0; i < 12; i++) {
    const h = -.756 + i * .279
    rod(g, angleIron, -.204, h, -.297, .204, h, -.297, .017)
  }

  slab(g, dark, 0, 2.235, .239, .566, 1.256, .361, .18)
  for (let i = 0; i < 3; i++) {
    const y = 1.878 + i * .356
    rod(g, shell, 0, y, .405, 0, y, .452, .161, 20)
    rod(g, dark, 0, y, .446, 0, y, .478, .146, 20)
    rod(g, i === on ? lamps[i] : unlit, 0, y, .469, 0, y, .487, .109, 20)
    for (let j = -3; j <= 3; j++) {
      const theta = j * .368
      box(g, dark, Math.sin(theta) * .161, y + Math.cos(theta) * .156, .569,
        .064, .013, .28, 0, 0, -theta)
    }
  }
  box(g, dark, 0, 1.416, .101, .309, .251, .053)
  face(g, plates, 0, 1.416, .129, .303, .247, index, signals.length, 1)
}

export function buildPortals(scene: Group) {
  for (const z of portals) portal(scene, z, isNear(z))
}

export function buildRails(scene: Group, island: Island) {
  buildGates(scene, island)
  buildTrack(scene, island)
  for (const [i, z] of portals.entries()) {
    const near = isNear(z)
    for (const side of [-1, 1]) {
      const offset = i % 2 ? .152 : -.152
      const x = trackX * side + offset
      const inner = side === island.inner
      suspension(scene, x, side, z, near, inner)
      if (i < portals.length - 1) span(scene, x, x - 2 * offset, side, z, portals[i + 1], inner)
    }
  }
  const signals = signalsFor(island)
  const plates = once('signals/' + island.x, () => label(192 * signals.length, 156, ctx => {
    ctx.fillStyle = '#21231f'
    ctx.fillRect(0, 0, 192 * signals.length, 156)
    ctx.fillStyle = '#e5e3d3'
    ctx.font = 'bold 112px Arial'
    ctx.textAlign = 'center'
    signals.forEach((s, i) => ctx.fillText(String(s[4]), 96 + 192 * i, 120))
  }))
  signals.forEach((_, i) => signal(scene, plates, signals, i))
}
