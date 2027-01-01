import { Group, type Material, type Object3D } from 'three'
import { hazardBand, roofing } from './canopy'
import { barrier, outOfUse } from './deck'
import { along, climb, girders, islands, lost, overhead, sobu, wingAt, type Flight, type Island, type Side } from './layout'
import { block, box, label, once, paint, panel, random, rod, slab, strut } from './parts'
import { columnSign, upSign, type Upper } from './sobuArt'
import { rect, sheet, txt, white } from './stationArt'

const wall = paint(0xd3d3ca, .56, .08)
const trim = paint(0x8f9492, .42, .5)
const steel = paint(0xa4a8a6, .28, .8)
const tread = paint(0x7e7c74, .82, .03)
const riser = paint(0xe2b21c, .58, .04)
const rubber = paint(0x2b2b2a, .8, .05)
const ceiling = paint(0xc9cac3, .7, .03)
const beam = paint(0xb9ad97, .58, .24)
const plate = paint(0xa89c86, .62, .3)
const base = paint(0x8c8a82, .93, .03)
const tube = paint(0xe6fcff, .29, .07, 6.7)
const dark = paint(0x3d4142, .7, .3)
const door = paint(0x9fb0b0, .5, .3)
const glass = paint(0xc4d4d6, .2, .1, .25)

const {half, rise, tread: depth, lower, upper, turn, landing, foot, shaft, arrival, side, back: lane} = climb
const {deck} = sobu
const thick = .12, inner = half + .02, outer = inner + thick

// Height of the floor under a distance u on the first flight, and under a position
// along the second one. Both pass through the middle of every tread.
export const lowerSlope = (u: number) =>
  Math.min(landing, Math.max(0, ((foot - u) / depth + .5) * rise))
export const upperSlope = (x: number) =>
  Math.min(deck, Math.max(landing, landing + ((turn - x) / depth + .5) * rise))
export const shaftCeiling = (u: number) => u > shaft ? 4.2 : 4.45 + (shaft - u) / (shaft - side) * 2.2

function handrails(g: Group, at: (d: number) => number[], length: number) {
  for (const h of [.65, .86]) {
    const [x1, y1, u1] = at(0), [x2, y2, u2] = at(length)
    rod(g, steel, x1, y1 + h, u1, x2, y2 + h, u2, .022, 10)
  }
  const n = Math.round(length / 1.5)
  for (let i = 0; i <= n; i++) {
    const [x, y, u, dx, du] = at(length * (.03 + .94 * i / n))
    rod(g, steel, x, y + .86, u, x, y + .58, u, .012, 6)
    rod(g, steel, x, y + .58, u, x + dx * .09, y + .58, u + du * .09, .012, 6)
  }
}

// One step, whose riser stands at a distance d along the flight on a floor at
// height y. Its parts meet edge to edge: surfaces that share a plane would
// flicker as the viewer walks past.
const strip = .045, lip = .014
function step(add: (mat: Material, d1: number, d2: number, y1: number, y2: number) => void, d: number, y: number) {
  const top = y + rise
  add(riser, d, d + .016, y - .012, top - .05)
  add(rubber, d - lip, d - lip + strip, top - .05, top + .003)
  add(tread, d - lip + strip, d + depth, top - .05, top)
}

// How a flight ends above: in an opening in the floor, in a housing of its own
// that leads through the wall of the building at x, or, if nobody can get up
// there, just below the floor.
type End = {kind: 'open'} | {kind: 'housed', x: number} | {kind: 'shut'}
const hidden = 18
// Underside of the roof over a flight that stands outside
export const roofLine = (x: number) => shaftCeiling(side) + .1 + Math.max(0, turn - x) * rise / depth

// Local coordinates: u runs from behind the landing to the foot. The group turns
// it into the direction in which the flight really climbs.
function flights(g: Group, end: End) {
  const first = new Group(), second = new Group()
  first.name = 'lower flight'
  second.name = 'upper flight'
  g.add(first, second)
  for (let i = 0; i < lower; i++) {
    const last = i === lower - 1
    step((mat, d1, d2, y1, y2) => {
      // The landing takes the place of the uppermost tread.
      if (last && mat === tread) return
      box(first, mat, 0, (y1 + y2) / 2, foot - (d1 + d2) / 2, 2 * inner, y2 - y1, d2 - d1)
    }, depth * i, rise * i)
  }
  for (const s of [-1, 1]) {
    handrails(first, d => [s * (inner - .1), d * rise / depth + rise / 2, foot - d, s, 0], lower * depth)
  }

  // Landing, with the second flight leaving towards the neighbouring tracks.
  const front = side + depth - strip + lip
  box(g, tread, (turn + inner) / 2, landing - .06, (front + lane) / 2, inner - turn, .12, front - lane)
  const treads = end.kind === 'shut' ? hidden : upper
  const last = turn - treads * depth, top = landing + treads * rise
  for (let i = 0; i < treads; i++) {
    step((mat, d1, d2, y1, y2) => box(second, mat, turn - (d1 + d2) / 2, (y1 + y2) / 2, (side + lane) / 2, d2 - d1, y2 - y1, side - lane),
      depth * i, landing + rise * i)
  }
  for (const [u, s] of [[side - .16, 1], [lane + .1, -1]]) {
    handrails(second, d => [turn - d, landing + d * rise / depth + rise / 2, u, 0, s], treads * depth)
  }
  const run = turn - last, pitch = Math.atan2(top - landing, run)
  const soffit = Math.hypot(run, top - landing)
  box(second, ceiling, (turn + last) / 2, (landing + top) / 2 - .3, (side + lane) / 2, soffit + .1, .06, side - lane - .03, 0, 0, -pitch)
  for (const u of [side - .3, lane + .3]) {
    box(second, beam, (turn + last) / 2, (landing + top) / 2 - .44, u, soffit, .24, .14, 0, 0, -pitch)
    box(second, plate, (turn + last) / 2, (landing + top) / 2 - .57, u, soffit, .03, .24, 0, 0, -pitch)
  }

  // Side walls of the first flight: a parapet at its foot, then up to the roof
  // of the well where it passes through the canopy.
  const wing = [[foot + .12, 0], [foot + .12, 1.02], [foot - .3, 1.08], [shaft, lowerSlope(shaft) + 1.02],
    [shaft, shaftCeiling(shaft - .01) + .12], [side, shaftCeiling(side) + .12]]
  panel(first, wall, [...wing, [side, 0]], -(inner + thick / 2), thick, 'x')
  panel(first, wall, [...wing, [side, 0]], inner + thick / 2, thick, 'x')
  const high = end.kind === 'shut' ? 7.05 : end.kind === 'open' ? deck + .1 : roofLine(0) + .06
  box(g, wall, inner + thick / 2, high / 2, (side + lane) / 2 - .02, thick, high, side - lane + .04)
  // A second skin above head height. The low sun would otherwise leak past the
  // shadow of the thin wall into the corner of the landing.
  box(g, wall, outer + .06, (landing - .7 + high) / 2, (side + lane) / 2, .12, high - landing + .7, side - lane - .02)
  const below = landing - .12
  box(g, wall, -(inner + thick / 2), below / 2, (side + lane) / 2, thick, below, side - lane)
  box(g, wall, 0, below / 2, lane + .06, 2 * outer - .01, below, thick)
  for (const s of [-1, 1]) {
    const cap = [[foot + .12, 1.04], [foot - .3, 1.1], [shaft, lowerSlope(shaft) + 1.04]]
    for (let i = 0; i < 2; i++) {
      const [u1, y1] = cap[i], [u2, y2] = cap[i + 1]
      box(first, trim, s * (inner + thick / 2), (y1 + y2) / 2, (u1 + u2) / 2, .15, .04,
        Math.hypot(u2 - u1, y2 - y1) + .01, Math.atan2(y1 - y2, u1 - u2) * -1)
    }
    box(first, trim, s * (outer + .004), .1, (foot + lane) / 2, .012, .2, foot - lane - .02)
    // Panel joints and a guard strip along the outside.
    for (let u = lane + 1.2; u < foot; u += 1.2) {
      const top = u > shaft ? lowerSlope(u) + 1 : 3.75
      box(first, trim, s * (outer + .002), top / 2, u, .006, top, .012)
    }
  }
  const roofLength = Math.hypot(shaft - side, 2.2)
  box(first, ceiling, 0, (shaftCeiling(shaft - .01) + shaftCeiling(side)) / 2 + .06, (shaft + side) / 2,
    2 * outer + .1, .1, roofLength + .12, Math.atan2(2.2, shaft - side))
  box(first, wall, 0, 4.33, shaft + .02, 2 * outer, .55, .08)
  for (const t of [.22, .5, .78]) {
    const u = shaft + (side - shaft) * t
    box(first, trim, .9, shaftCeiling(u) - .06, u, .16, .07, 1.32, Math.atan2(2.2, shaft - side))
    box(first, tube, .9, shaftCeiling(u) - .11, u, .05, .035, 1.24, Math.atan2(2.2, shaft - side))
  }

  // Outer wall of the second flight and the panel on the side of the tracks:
  // up to a parapet in the hall, the floor above, or a roof.
  const h = (x: number) => landing + (turn - x) * rise / depth
  const inside = shaftCeiling(side) + .01
  if (end.kind === 'open') {
    panel(second, wall, [[turn, landing - .42], [arrival, deck - .42],
      [arrival, deck + 1.05], [outer - .01, deck + 1.05], [outer - .01, inside], [turn, inside]],
    side + thick / 2, thick, 'z')
    box(second, trim, (arrival + outer) / 2, deck + 1.07, side + thick / 2, outer - arrival + .04, .04, .16)
    panel(second, wall, [[inner + .05, landing - .1], [turn, landing - .1], [arrival, deck - .35], [arrival, deck - .02],
      [inner + .05, deck - .02]], lane - .02, .05, 'z')
  } else if (end.kind === 'shut') {
    for (const [u, w, low] of [[side + thick / 2, thick, inside], [lane - .02, .05, landing - .1]]) {
      panel(second, wall, [[turn, landing - .42], [last, top - .42], [last, high], [outer - .01, high], [outer - .01, low], [turn, low]], u, w, 'z')
    }
    box(second, wall, last - .03, (top - .42 + high) / 2, (side + lane) / 2, .06, high - top + .42, side - lane)
  } else housing(g, second, end.x)
  // Further up, the tubes above the platform light the steps as well.
  for (const t of [.12, .4, ...end.kind === 'housed' ? [.68] : []]) {
    const x = turn + (last - turn) * t, y = end.kind === 'housed' ? h(x) + 2.3 : Math.min(h(x) + 2.42, high - .5)
    box(second, trim, x, y, lane + .06, 1.3, .1, .09, 0, 0, -pitch)
    box(second, tube, x, y - .02, lane + .13, 1.2, .045, .04, 0, 0, -pitch)
  }
}

// Walls with a ribbon of wired glass and a roof over a second flight that
// crosses the tracks on its own
function housing(g: Group, second: Group, to: number) {
  const shelter = new Group()
  shelter.name = 'housing'
  g.add(shelter)
  const inside = shaftCeiling(side) + .01, h = (x: number) => landing + (turn - x) * rise / depth
  for (const [u, low, out] of [[side + thick / 2, inside, 1], [lane - thick / 2, landing - .1, -1]]) {
    panel(second, wall, [[turn, landing - .42], [to, h(to) - .42], [to, roofLine(to) + .05], [turn, roofLine(turn) + .05],
      [outer - .01, roofLine(0) + .05], [outer - .01, low], [turn, low]], u, thick, 'z')
    const n = Math.round((turn - .2 - to) / 1.15), w = (turn - .2 - to) / n
    for (let i = 0; i < n; i++) {
      const a = turn - .2 - i * w - .05, b = a - w + .1
      const pane = [[a, h(a) + 1.12], [b, h(b) + 1.12], [b, h(b) + 1.95], [a, h(a) + 1.95]]
      panel(second, glass, pane, u, thick + .024, 'z')
      box(second, trim, a + .05, h(a) + 1.56, u, .05, 1, thick + .05)
    }
    // A gutter runs along the eaves.
    const run = turn - to, rise = roofLine(to) - roofLine(turn), pitch = -Math.atan2(rise, run)
    box(shelter, trim, (turn + to) / 2, (roofLine(turn) + roofLine(to)) / 2 + .1, u + out * .12, Math.hypot(run, rise), .1, .12, 0, 0, pitch)
  }
  const middle = (side + lane) / 2, wide = side - lane + 2 * thick + .16
  const flat = outer + .24 - turn
  box(shelter, ceiling, turn + flat / 2 - .12, roofLine(0) + .05, middle, flat + .1, .08, wide)
  box(shelter, roofing(), turn + flat / 2 - .1, roofLine(0) + .12, middle, flat + .16, .05, wide + .1)
  const run = turn - to, up = roofLine(to) - roofLine(turn), pitch = -Math.atan2(up, run), long = Math.hypot(run, up)
  box(shelter, ceiling, (turn + to) / 2, (roofLine(turn) + roofLine(to)) / 2 + .05, middle, long, .08, wide, 0, 0, pitch)
  box(shelter, roofing(), (turn + to) / 2, (roofLine(turn) + roofLine(to)) / 2 + .12, middle, long + .05, .05, wide + .1, 0, 0, pitch)
}

function serviceDoor() {
  return label(512, 1040, c => {
    rect(c, '#aebcbb', 0, 0, 512, 1040)
    rect(c, '#8b9b9b', 0, 0, 512, 10)
    rect(c, '#f4f4ec', 116, 176, 280, 118, 6)
    txt(c, '駅務室', 256, 220, 66)
    txt(c, 'STAFF ONLY', 256, 268, 32)
    rect(c, '#6f7a7a', 424, 520, 40, 130, 8)
    rect(c, '#d5d8d3', 434, 548, 20, 74, 8)
    for (let i = 0; i < 9; i++) rect(c, '#7e8b8b', 130, 846 + i * 14, 252, 6)
  })
}

// Riveted steel piers carry the line overhead. They stand in pairs on each
// platform, just clear of the stairs, and spread into heavy cross girders.
export const pierX = 1.9
export function pier(root: Group, x: number, z: number, band: Material) {
  block(x, z, .86, .86)
  rod(root, base, x, 0, z, x, .16, z, .5, 24)
  rod(root, beam, x, .16, z, x, 4.5, z, .36, 24)
  rod(root, plate, x, .16, z, x, .5, z, .385, 24)
  rod(root, band, x, 2.42, z, x, 2.76, z, .368, 24)
  for (const y of [.5, 1.9, 3.4, 4.42]) rod(root, plate, x, y, z, x, y + .06, z, .384, 24)
  // Flared head
  for (let i = 0; i < 4; i++) {
    rod(root, i % 2 ? plate : beam, x, 4.5 + i * .12, z, x, 4.62 + i * .12, z, .4 + i * .045, 24)
  }
  box(root, beam, x, 5.12, z, 1.7, .36, .56)
  for (const s of [-1, 1]) {
    box(root, plate, x, 5.31, z + s * .02, 1.9, .05, .62)
    strut(root, beam, x + s * .5, 4.76, x + s * 1.2, 5.3, z, .2, .4)
    for (let i = 0; i < 6; i++) {
      rod(root, plate, x - .7 + i * .28, 5.12, z + s * .27, x - .7 + i * .28, 5.12, z + s * .3, .026, 6)
    }
  }
}

// An illuminated sign: a case as deep as its tubes with a frame around both prints.
export function lightbox(g: Group, print: Material, y: number, z: number, w: number, h: number, thickness: number) {
  slab(g, dark, 0, y, z, w + .1, h + .1, thickness, .018)
  for (const side of [-1, 1]) {
    sheet(g, print, 0, y, z + side * (thickness / 2 + .004), w, h, side < 0 ? Math.PI : 0)
    for (const t of [-1, 1]) {
      box(g, steel, 0, y + t * (h / 2 + .02), z + side * (thickness / 2 + .006), w + .08, .035, .016)
      box(g, steel, t * (w / 2 + .02), y, z + side * (thickness / 2 + .006), .035, h + .005, .016)
    }
  }
}

// What a flight leads to. Above platform 3/4 in the south it is the floor of a large hall.
function ending(island: Island, {number, dir, open}: Flight): End {
  if (!open) return {kind: 'shut'}
  if (number === 5 && island !== islands[0]) return {kind: 'open'}
  const wing = wingAt(-dir as Side, island.x + arrival)!
  return {kind: 'housed', x: Math.max(arrival, wing.x[1] - island.x)}
}

export function buildClimb(root: Group, island: Island) {
  const g = new Group()
  g.name = 'climb'
  root.add(g)
  const band = hazardBand()
  for (const s of [-1, 1]) for (const u of girders) for (const x of [-pierX, pierX]) pier(g, x, sobu.z + s * u, band)
  for (const flight of island.flights) {
    const {number, dir, open} = flight
    const part = new Group()
    part.name = 'flight'
    part.userData.flight = flight
    part.position.z = along(flight, 0)
    part.scale.z = -dir
    g.add(part)
    flights(part, ending(island, flight))
    // The front of a sign faces whoever walks towards the foot.
    const face = dir > 0 ? Math.PI : 0, at = (u: number) => along(flight, u)
    const z = at(foot + .55)
    const guide = new Group()
    guide.name = 'guide'
    guide.userData.at = z
    g.add(guide)
    lightbox(guide, upSign(number), 2.86, z, 2.56, .4, .24)
    for (const x of [-.42, .42]) rod(guide, steel, x, 3.09, z, x, overhead(island, x, z) - .1, z, .02, 8)
    for (const x of [-1, 1]) {
      const board = columnSign(number, '↑')
      slab(g, dark, x * (outer + .035), 2.05, at(foot - 6.2), .09, 1.08, .28, .01)
      sheet(g, board, x * (outer + .085), 2.05, at(foot - 6.2), .23, 1.02, x * Math.PI / 2)
      // Walls either side of the flight and across its back.
      const u1 = lane, u2 = foot + .12
      if (open) block(x * (inner + thick / 2), at((u1 + u2) / 2), thick + .02, u2 - u1, 4)
    }
    if (open) block(0, at(lane + .06), 2 * outer, .16, 4)
    else {
      block(0, at((lane + foot + .4) / 2), 2 * outer, foot + .4 - lane, 4)
      barrier(g, at(foot + .28), dir, once('closed/stairs', () => outOfUse('階段閉鎖中', 'Stairs closed')), 1.2)
    }
    // The store below the landing opens towards the middle of the platform.
    const back = at(lane - .004)
    sheet(g, once('staff door', serviceDoor), -.62, 1.04, back, .98, 2.02, face + Math.PI)
    for (const x of [-1.13, -.11]) box(g, door, x, 1.05, back, .05, 2.1, .05)
    box(g, door, -.62, 2.09, back, 1.07, .05, .05)
    slab(g, paint(0xc22a1c, .4, .1), .5, .42, at(lane - .09), .34, .62, .17, .02)
    sheet(g, once('hydrant', () => label(256, 128, c => {
      rect(c, '#c22a1c', 0, 0, 256, 128)
      txt(c, '消火器', 128, 66, 72, white)
    })), .5, .56, at(lane - .179), .26, .13, face + Math.PI)
  }
}

// By 2126 the second flights have fallen onto the tracks and rubble has slid
// down the first. Neither leads anywhere any more.
export function ruinClimb(root: Group, island: Island) {
  const g = root.children.find(o => o.name === 'climb')
  if (!(g instanceof Group)) return
  const rand = random(7717 + island.seed)
  const range = (a: number, b: number) => a + (b - a) * rand()
  const rust = paint(0x6b3f27, .88, .38), iron = paint(0x4d4238, .84, .4)
  const stones = [0x6d6a5f, 0x8b8272, 0x57554b].map(c => paint(c, .96, .01))
  for (const part of g.children) {
    // The signs below the halls came down with them.
    if (part.name === 'guide' && lost(island, part.userData.at)) part.visible = false
    if (part.name !== 'flight') continue
    const u = (o: Object3D) => o.position.z
    for (const flight of part.children) {
      if (flight.name === 'housing') flight.visible = false
      if (flight.name === 'upper flight') {
        for (const o of flight.children) {
          // A few treads still cling to the landing.
          if (o.position.x < turn - 1.1 || o.scale.x > 3 || o.type === 'Mesh' && o.position.x === 0) o.visible = false
        }
      }
      if (flight.name === 'lower flight') {
        for (const o of flight.children) if (o.scale.y < .07 && u(o) < foot - 1 && rand() < .16) o.visible = false
      }
    }
    for (const s of [-1, 1]) for (const u of [lane + .35, side - .35]) {
      rod(part as Group, rust, turn - .9, landing + .2, u, turn - 1.5 - rand(), landing - .4 - rand(), u + s * .1, .05, 6)
    }
    // Slabs of the deck overhead lie where they slid to a stop.
    for (let i = 0; i < 46; i++) {
      const at = range(side + .5, foot + .3), size = range(.1, .52)
      const y = lowerSlope(at) + size * .22
      box(part as Group, stones[i % 3], range(-inner + .25, inner - .25), y, at,
        size * range(.8, 1.9), size * range(.25, .6), size * range(.7, 1.5), range(-.5, .2), range(0, 3), range(-.35, .35))
    }
    for (let i = 0; i < 9; i++) {
      const at = range(side + 1, foot - .6), x = range(-1, 1)
      rod(part as Group, i % 3 ? iron : rust, x, lowerSlope(at) + .12, at, x + range(-.7, .7),
        lowerSlope(at - 1.4) + range(.3, 1.1), at - range(.6, 1.7), .022, 5)
    }
    // A girder blocks the foot at waist height.
    const drop = part.userData.flight.dir
    box(part as Group, rust, 0, .78, foot - .2, 2.75, .22, .16, .1, 0, drop * .17)
    box(part as Group, iron, 0, 1.24, foot - .55, 2.8, .08, .3, -.3, 0, drop * -.11)
  }
}
