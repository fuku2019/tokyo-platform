import { Group, type Material } from 'three'
import { roofing } from './canopy'
import { barrier, outOfUse } from './deck'
import { casing, pier, pierX, post } from './pier'
import { along, climb, climbed, girders, headroom, inFlight, lost, overhead, sobu, type Flight, type Island } from './layout'
import { block, box, label, once, paint, panel, random, rod, slab } from './parts'
import { columnSign, upSign, upSignSize } from './sobuArt'
import { downSign } from './sobuShops'
import { rect, sheet, txt, white } from './stationArt'

const wall = paint(0xd3d3ca, .56, .08)
const trim = paint(0x8f9492, .42, .5)
const steel = paint(0xa4a8a6, .28, .8)
const tread = paint(0x7e7c74, .82, .03)
const riser = paint(0xe2b21c, .58, .04)
const rubber = paint(0x2b2b2a, .8, .05)
const ceiling = paint(0xc9cac3, .7, .03)
const tube = paint(0xe6fcff, .29, .07, 6.7)
const dark = paint(0x3d4142, .7, .3)
const plain = paint(0x5b6164, .5, .3)
const door = paint(0x9fb0b0, .5, .3)

const {half, rise, tread: depth, lower, landing, foot, shaft, side, back: lane} = climb
const thick = .12, inner = half + .02, outer = inner + thick

// Height of the floor under a distance u on the flight. It passes through the middle
// of every tread.
export const lowerSlope = (u: number) =>
  Math.min(landing, Math.max(0, ((foot - u) / depth + .5) * rise))
// Ceiling of the well that leads up through the canopy to the corridor, which is `high`
// above its head
const mouth = 3.86
export const shaftCeiling = (u: number, high: number) => u > shaft ? 3.5 : mouth + (shaft - u) / (shaft - side) * (high - mouth)

function handrails(g: Group, at: (d: number) => number[], length: number) {
  for (const h of [.65, .86]) {
    const [x1, y1, u1] = at(0), [x2, y2, u2] = at(length)
    rod(g, steel, x1, y1 + h, u1, x2, y2 + h, u2, .022, 10)
  }
  const n = Math.round(length / 1.5)
  for (let i = 0; i <= n; i++) {
    const [x, y, u, dx, du] = at(length * (.03 + .94 * i / n))
    rod(g, steel, x, y + .86, u, x, y + .58, u, .012, 6).name = 'bracket'
    rod(g, steel, x, y + .58, u, x + dx * .09, y + .58, u + du * .09, .012, 6).name = 'bracket'
  }
}

// A rail on posts from the corridor down to `end`
function posts(g: Group, x: number, heights: number[], end = foot + .3) {
  const level = (u: number) => u < side ? landing : u > foot ? 0 : lowerSlope(u)
  const marks = [side - .8, side, ...end > foot ? [foot] : [], end]
  for (const h of heights) for (let i = 1; i < marks.length; i++) {
    const [a, b] = [marks[i - 1], marks[i]]
    rod(g, steel, x, level(a) + h, a, x, level(b) + h, b, .022, 10)
  }
  const long = end - marks[0], n = Math.round(long / 1.5)
  for (let i = 0; i <= n; i++) {
    const u = marks[0] + long * i / n
    rod(g, steel, x, level(u) - .05, u, x, level(u) + .86, u, .022, 10)
  }
}

// One step, whose riser stands at a distance d along the flight on a floor at
// height y. Its parts meet edge to edge: surfaces that share a plane would
// flicker as the viewer walks past.
const strip = .045, lip = .014, ends = .45
function step(add: (mat: Material, d1: number, d2: number, y1: number, y2: number) => void, d: number, y: number) {
  const top = y + rise
  add(riser, d, d + .016, y - .012, top - .05)
  add(rubber, d - lip, d - lip + strip, top - .05, top + .003)
  add(tread, d - lip + strip, d + depth, top - .05, top)
}

// Local coordinates: u runs from behind the head to the foot. The group turns
// it into the direction in which the flight really climbs.
function flight(g: Group, way: Flight) {
  const {number, open, rail} = way, high = headroom(way), rising = high - mouth
  const first = new Group()
  first.name = 'lower flight'
  g.add(first)
  for (let i = 0; i < lower; i++) {
    const last = i === lower - 1
    step((mat, d1, d2, y1, y2) => {
      // The floor of the corridor takes the place of the uppermost tread.
      if (last && mat === tread) return
      const y = (y1 + y2) / 2, u = foot - (d1 + d2) / 2, size = [y2 - y1, d2 - d1] as const
      if (mat !== rubber) box(first, mat, 0, y, u, 2 * inner, ...size)
      else {
        // Yellow ends mark the nosings for whoever walks down.
        box(first, mat, 0, y, u, 2 * (inner - ends), ...size)
        for (const s of [-1, 1]) box(first, riser, s * (inner - ends / 2), y, u, ends, ...size)
      }
    }, depth * i, rise * i)
  }
  for (const s of [-1, 1]) {
    // The flights in the north to platform 5 have rails on posts, which end before the piers
    // at the foot.
    if (!open && number === 5) {
      posts(first, s * (inner - .27), [.62, .86], foot - .4)
      continue
    }
    handrails(first, d => [s * (inner - .1), d * rise / depth + rise / 2, foot - d, s, 0], lower * depth)
    // They reach out into the corridor, where both are joined.
    const x = s * (inner - .1), y = landing + rise / 2
    for (const h of [.65, .86]) rod(first, steel, x, y + h, side, x, landing + h + .04, side - .85, .022, 10)
    rod(first, steel, x, landing + .69, side - .85, x, landing + .9, side - .85, .022, 10)
  }
  if (rail !== undefined) posts(first, rail, [.86])
  // Side walls: a parapet at the foot, then up to the roof of the well where the
  // flight passes through the canopy.
  const wing = [[foot + .12, 0], [foot + .12, 1.02], [foot - .3, 1.08], [shaft, lowerSlope(shaft) + 1.02],
    [shaft, shaftCeiling(shaft - .01, high) + .12], [side, high + .12]]
  for (const s of [-1, 1]) {
    panel(first, wall, [...wing, [side, 0]], s * (inner + thick / 2), thick, 'x')
    // The store below the head
    const below = landing - .15
    box(g, wall, s * (inner + thick / 2), below / 2, (side + lane) / 2, thick, below, side - lane)
    const cap = [[foot + .12, 1.04], [foot - .3, 1.1], [shaft, lowerSlope(shaft) + 1.04]]
    for (let i = 0; i < 2; i++) {
      const [u1, y1] = cap[i], [u2, y2] = cap[i + 1]
      box(first, trim, s * (inner + thick / 2), (y1 + y2) / 2, (u1 + u2) / 2, .15, .04,
        Math.hypot(u2 - u1, y2 - y1) + .01, Math.atan2(y1 - y2, u1 - u2) * -1)
    }
    box(first, trim, s * (outer + .004), .1, (foot + lane) / 2, .012, .2, foot - lane - .02)
    // Panel joints and a guard strip along the outside.
    for (let u = lane + 1.2; u < foot; u += 1.2) {
      const top = u > shaft ? lowerSlope(u) + 1 : 3.35
      box(first, trim, s * (outer + .002), top / 2, u, .006, top, .012)
    }
  }
  box(g, wall, 0, (landing - .15) / 2, lane + .06, 2 * outer - .01, landing - .15, thick)
  const roofLength = Math.hypot(shaft - side, rising), pitch = Math.atan2(rising, shaft - side)
  box(first, ceiling, 0, (mouth + high) / 2 + .06, (shaft + side) / 2,
    2 * outer + .1, .1, roofLength + .12, pitch)
  // Sheets above it, where the sun reaches the roof
  if (high === climb.roof) box(first, roofing(), 0, (mouth + high) / 2 + .3, (shaft + side) / 2, 2 * outer + .44, .06, roofLength + .2, pitch)
  box(first, wall, 0, 3.74, shaft + .02, 2 * outer, .6, .08)
  for (const t of [.22, .5, .78]) {
    const u = shaft + (side - shaft) * t
    box(first, trim, 0, shaftCeiling(u, high) - .06, u, .16, .07, 1.32, pitch)
    box(first, tube, 0, shaftCeiling(u, high) - .11, u, .05, .035, 1.24, pitch)
  }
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

// An illuminated sign: a case as deep as its tubes with a frame around both prints.
// `rear` is the one that faces -z, if it differs.
export function lightbox(g: Group, print: Material, y: number, z: number, w: number, h: number, thickness: number, rear = print) {
  slab(g, dark, 0, y, z, w + .1, h + .1, thickness, .018)
  for (const side of [-1, 1]) {
    sheet(g, side < 0 ? rear : print, 0, y, z + side * (thickness / 2 + .004), w, h, side < 0 ? Math.PI : 0)
    for (const t of [-1, 1]) {
      box(g, steel, 0, y + t * (h / 2 + .02), z + side * (thickness / 2 + .006), w + .08, .035, .016)
      box(g, steel, t * (w / 2 + .02), y, z + side * (thickness / 2 + .006), .035, h + .005, .016)
    }
  }
}

export function buildClimb(root: Group, island: Island) {
  const g = new Group()
  g.name = 'climb'
  root.add(g)
  for (const z of girders.flatMap(u => [sobu.z - u, sobu.z + u])) {
    const way = inFlight(island, z) && island.flights.find(f => inFlight({...island, flights: [f]}, z))
    for (const s of [-1, 1]) way ? post(g, s, z, sobu.underside) : pier(g, s * pierX, z)
    if (way) casing(g, z, shaftCeiling(climbed(way, z), headroom(way)) + .1)
  }
  for (const way of island.flights) {
    const {number, dir, open} = way
    const part = new Group()
    part.name = 'flight'
    part.userData.flight = way
    part.position.z = along(way, 0)
    part.scale.z = -dir
    g.add(part)
    flight(part, way)
    // The front of a sign faces whoever walks towards the foot.
    const face = dir > 0 ? Math.PI : 0, at = (u: number) => along(way, u)
    const z = at(foot + .55)
    const guide = new Group()
    guide.name = 'guide'
    guide.userData.at = z
    g.add(guide)
    // Those who come down the longer way from platform 6 read on its other side which
    // track lies where. Elsewhere a sign hangs further up, and this one has a plain back.
    const prints = [upSign(number), number === 6 && open ? downSign(island) : plain]
    if (dir > 0) prints.reverse()
    lightbox(guide, prints[0], 2.58, z, ...upSignSize, .2, prints[1])
    for (const x of [-.42, .42]) rod(guide, steel, x, 2.76, z, x, overhead(island, x, z) - .1, z, .02, 8)
    for (const x of [-1, 1]) {
      const board = columnSign(number, '↑')
      slab(g, dark, x * (outer + .035), 2.05, at(foot - 6.2), .09, 1.08, .28, .01)
      sheet(g, board, x * (outer + .085), 2.05, at(foot - 6.2), .23, 1.02, x * Math.PI / 2)
      // Walls either side of the flight and across its back.
      const u1 = lane, u2 = foot + .12
      if (open) block(x * (inner + thick / 2), at((u1 + u2) / 2), thick + .02, u2 - u1, 4)
    }
    if (open) {
      block(0, at(lane + .06), 2 * outer, .16, 4)
      if (way.rail !== undefined) block(way.rail, at(foot + .2), .05, .3)
    }
    else {
      block(0, at((lane + foot + .4) / 2), 2 * outer, foot + .4 - lane, 4)
      barrier(g, at(foot + .28), dir, once('closed/stairs', () => outOfUse('階段閉鎖中', 'Stairs closed')), half - .15)
    }
    // The store below the head opens towards the middle of the platform.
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

// By 2126 rubble has slid down the flights. They don't lead anywhere any more.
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
    for (const first of part.children) if (first.name === 'lower flight') {
      for (const o of first.children) if (o.scale.y < .07 && o.position.z < foot - 1 && rand() < .16) o.visible = false
    }
    // Slabs of the deck overhead lie where they slid to a stop.
    for (let i = 0; i < 74; i++) {
      const at = range(side + .5, foot + .3), size = range(.1, .52)
      const y = lowerSlope(at) + size * .22
      box(part as Group, stones[i % 3], range(-inner + .25, inner - .25), y, at,
        size * range(.8, 1.9), size * range(.25, .6), size * range(.7, 1.5), range(-.5, .2), range(0, 3), range(-.35, .35))
    }
    for (let i = 0; i < 13; i++) {
      const at = range(side + 1, foot - .6), x = range(-1.7, 1.7)
      rod(part as Group, i % 3 ? iron : rust, x, lowerSlope(at) + .12, at, x + range(-.7, .7),
        lowerSlope(at - 1.4) + range(.3, 1.1), at - range(.6, 1.7), .022, 5)
    }
    // A girder blocks the foot at waist height.
    const drop = part.userData.flight.dir
    box(part as Group, rust, 0, .78, foot - .2, 2 * inner + .03, .22, .16, .1, 0, drop * .17)
    box(part as Group, iron, 0, 1.24, foot - .55, 2 * inner + .08, .08, .3, -.3, 0, drop * -.11)
  }
}
