import { BoxGeometry, type Group, type Material } from 'three'
import { hazardBand, roofing } from './canopy'
import { climb, hallDepth, islands, sobu, type Side } from './layout'
import { board, clock, departureBoard } from './departures'
import { box, label, obstacles, once, paint, rod, slab, upperObstacles } from './parts'
import { downSign, endSign, guideBoard, liftDoors, lockers, milkStand, restroom, restroomSign, shelves, shopShelves, shopTitle, siding,
  trackBoard, upperDepartures, upperName, type Upper } from './sobuArt'
import { curb } from './sobuGates'
import { seating, shell } from './station'
import { group, rect, sheet, txt, white } from './stationArt'
import { machine, machineGraphics } from './stationDrinks'
import { posters } from './stationPrint'
import { paving } from './surface'

// The way out of the hall is shut for the works.
function shutter(ja: string, en: string) {
  return label(1536, 1230, c => {
    rect(c, '#9da19d', 0, 0, 1536, 1230)
    for (let y = 214; y < 1230; y += 17) {
      rect(c, '#c4c7c0', 0, y, 1536, 6)
      rect(c, '#6d716e', 0, y + 12, 1536, 5)
    }
    rect(c, '#ffc400', 0, 0, 1536, 198)
    rect(c, '#1b1b18', 0, 198, 1536, 16)
    txt(c, ja, 768, 82, 112, '#1b1b18', 800)
    txt(c, en, 768, 164, 42, '#1b1b18')
    rect(c, '#fbfaf2', 448, 520, 640, 372, 8)
    rect(c, '#c7331f', 448, 520, 640, 74, 8)
    txt(c, '改良工事中', 768, 559, 50, white, 800)
    txt(c, 'この先 通り抜けできません', 768, 667, 46)
    txt(c, 'Closed for construction', 768, 735, 38)
    txt(c, 'のりかえは階段をご利用ください', 768, 827, 32, '#4c4c48')
  })
}

// Platforms 5 and 6: an open strip along the tracks below the main roof and,
// around the crossing, a hall as deep again behind the stairs. Distances u are
// measured from halfway between the tracks, s is the side of the line.
const {deck, edge, lane, side, west, east, narrow, halls} = sobu
export const bay = 5.75
// The second row of columns stands just in front of the stairs.
export const row = lane - .32
export const first = 5.7
// Openings in the floor over the stairs, as [x, x].
export const wells = islands.map(({x}) => [x + climb.arrival, x + climb.half + .14])

const cream = paint(0xc6c6b9, .6, .24)
const web = paint(0xb3b4aa, .68, .29)
const beam = paint(0xb9ad97, .58, .24)
const plate = paint(0xa89c86, .62, .3)
const rib = paint(0x8f8674, .64, .32)
const pale = paint(0xc9c8bd, .72, .08)
const wall = paint(0xcfcec4, .7, .06)
const steel = paint(0x8b8f8d, .45, .55)
const bright = paint(0xa4a8a6, .28, .8)
const dark = paint(0x3c4242, .74, .3)
const frame = paint(0x23282a, .5, .3)
const milk = paint(0xe0e3dd, .53, .02)
const tube = paint(0xe6fcff, .29, .07, 6.7)
const joint = paint(0x5c605e, .42, .6)
const pipe = paint(0xb9b7a9, .5, .2)

const ridge = 7.2, back = 14.6
const main = (u: number) => u < ridge ? 11.62 + (u - 2.8) * .2 : 12.5 - (u - ridge) * .14
const valley = main(narrow)
// Underside of the roof. The hall of platform 5 has a second gable, the one of
// platform 6 only a lean-to.
export const roofY = (u: number, s: Side) => u < narrow ? main(u) : s > 0 ? valley - (u - narrow) * .1
  : u < back ? valley + (u - narrow) * .17 : valley + (back - narrow) * .17 - (u - back) * .15

// Corrugated sheets between two distances from the line. Texture coordinates in
// metres keep the ribs the same width on every piece.
function sheeting(part: Group, s: Side, x: number, w: number, a: number, b: number) {
  const y1 = roofY(a + .001, s), y2 = roofY(b - .001, s), length = Math.hypot(b - a, y2 - y1)
  const g = new BoxGeometry(length, .05, w)
  const uv = g.attributes.uv, p = g.attributes.position
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + p.getZ(i)) / 4.4, p.getX(i) / 5.75)
  const m = box(part, roofing(), x, (y1 + y2) / 2 + .04, s * (a + b) / 2, 1, 1, 1)
  m.geometry = g
  m.rotation.set(0, Math.PI / 2, -s * Math.atan2(y2 - y1, b - a), 'YXZ')
  return m
}

const cladding = () => once('sobu/cladding', () => label(1024, 384, c => {
  rect(c, '#c9cac1', 0, 0, 1024, 384)
  for (let x = 0; x < 1024; x += 16) {
    rect(c, '#dadbd2', x, 0, 5, 384)
    rect(c, '#a7aba4', x + 11, 0, 3, 384)
  }
  rect(c, '#f3c81b', 0, 246, 1024, 40)
  rect(c, '#2a2320', 0, 372, 1024, 12)
}, .02))

// Parts of the floor between two positions along the platform, clear of the
// stairs: [x, x, u, u].
function pieces(s: Side, x1: number, x2: number) {
  const depth = hallDepth(s, (x1 + x2) / 2)
  const cuts = [x1, ...wells.flat().filter(x => x > x1 && x < x2).sort((a, b) => a - b), x2]
  const found: number[][] = []
  for (let i = 1; i < cuts.length; i++) {
    const [a, b] = [cuts[i - 1], cuts[i]], middle = (a + b) / 2
    const open = wells.some(([from, to]) => middle > from && middle < to)
    if (!open) found.push([a, b, lane, depth])
    else if (depth > side) found.push([a, b, side + .12, depth])
  }
  return found
}

function chord(part: Group, mat: Material, x: number, s: Side, u1: number, y1: number, u2: number, y2: number, h = .07, w = .13) {
  return box(part, mat, x, (y1 + y2) / 2, s * (u1 + u2) / 2, w, h, Math.hypot(u2 - u1, y2 - y1) + .03, -s * Math.atan2(y2 - y1, u2 - u1))
}

function columns(part: Group, s: Side) {
  const x = -bay / 2
  for (const [u, d] of [[first, -1], [row, 1]]) {
    const top = roofY(u, s)
    // Curved brackets towards both sides.
    for (const t of [d, -d]) for (let k = 0; k < 4; k++) {
      const long = t === d ? 2.1 : 1.1
      const at = (q: number) => [u + t * long * (1 - Math.cos(q * Math.PI / 2)), deck + 2.72 + .78 * Math.sin(q * Math.PI / 2)]
      const [u1, y1] = at(k / 4), [u2, y2] = at((k + 1) / 4)
      chord(part, cream, x, s, u1, y1, u2, y2, .07, .12)
    }
    // Two channels tied by a web, riveted along the flanges.
    const middle = (deck + top) / 2 - .1, h = top - deck - .2
    for (const t of [-1, 1]) box(part, cream, x, middle, s * u + t * .125, .27, h, .035)
    box(part, web, x, middle, s * u, .2, h, .215)
    for (const t of [-1, 1]) for (const e of [-1, 1]) for (let k = 0; k < 11; k++) {
      const y = deck + .42 + k * .3
      rod(part, cream, x + e * .1, y, s * u + t * .142, x + e * .1, y, s * u + t * .152, .014, 5)
    }
    slab(part, paint(0x6f6e69, .9, .04), x, deck + .1, s * u, .5, .2, .5, .05)
    box(part, hazardBand(), x, deck + 2.32, s * u, .3, .32, .3)
  }
}

function lampRow(part: Group, s: Side, u: number, lit: boolean) {
  box(part, web, 0, deck + 3.32, s * u, 2.7, .09, .13)
  for (const e of [-1, 1]) rod(part, dark, e * 1.05, deck + 3.34, s * u, e * 1.05, roofY(u, s) - .05, s * u, .012)
  rod(part, lit ? tube : milk, -1.28, deck + 3.25, s * u, 1.28, deck + 3.25, s * u, .022, 8)
}

// The strip along the tracks, the same in every bay of the station.
export function stripBay(part: Group, s: Side, i: number, x0: number) {
  const x = -bay / 2
  box(part, pale, 0, deck - .16, s * (edge + lane) / 2, bay, .3, lane - edge).name = 'slab'
  const eave = hallDepth(s, x0) > narrow ? narrow : narrow + .4
  sheeting(part, s, 0, bay, 2.8, ridge).name = 'roof'
  sheeting(part, s, 0, bay, ridge, narrow).name = 'roof'
  if (eave > narrow) box(part, web, 0, valley + .02, s * (narrow + .2), bay, .06, .42).name = 'roof'
  for (const u of [3.1, 5, ridge, 8.6]) box(part, web, 0, roofY(u, s) - .06, s * u, bay, .12, .07).name = 'roof'
  box(part, cream, 0, roofY(2.8, s) - .02, s * 2.8, bay, .26, .05).name = 'roof'
  // Riveted girders over both rows of columns and a gutter in the valley.
  for (const u of [first, row]) {
    box(part, web, 0, roofY(u, s) - .42, s * u, bay, .24, .04)
    for (const y of [.3, .54]) box(part, cream, 0, roofY(u, s) - y, s * u, bay, .03, .16)
    for (let k = 0; k < 12; k++) for (const y of [.36, .48]) {
      const at = (k - 5.5) * bay / 12
      rod(part, cream, at, roofY(u, s) - y, s * u - s * .02, at, roofY(u, s) - y, s * u - s * .032, .014, 5)
    }
  }
  box(part, steel, 0, valley - .1, s * narrow, bay, .16, .2)
  chord(part, cream, x, s, 2.8, roofY(2.8, s) - .14, ridge, roofY(ridge, s) - .16)
  chord(part, cream, x, s, ridge, roofY(ridge, s) - .16, narrow, valley - .16)
  // Lattice between the columns.
  const tie = deck + 3.52
  chord(part, cream, x, s, 3.4, tie + .12, first, tie)
  chord(part, cream, x, s, first, tie, row, tie, .08)
  for (let k = 0; k < 5; k++) {
    const a = first + k * (row - first) / 5, b = a + (row - first) / 5
    if (k % 2) chord(part, web, x, s, a, tie, b, roofY(b, s) - .16, .055, .06)
    else chord(part, web, x, s, a, roofY(a, s) - .16, b, tie, .055, .06)
  }
  columns(part, s)
  for (const u of [4.7, 8.1]) lampRow(part, s, u, i % 5 !== 2 || u < 5)
  // Cable ladders and pipes run the whole length of the platform.
  for (const u of [6.7, 9.05]) {
    const y = roofY(u, s) - .74
    for (const t of [-1, 1]) box(part, dark, 0, y, s * (u + t * .17), bay, .07, .02)
    for (let k = 0; k < 16; k++) box(part, dark, (k - 7.5) * bay / 16, y - .01, s * u, .03, .025, .34)
    rod(part, frame, -bay / 2, y + .03, s * (u - .06), bay / 2, y + .03, s * (u - .06), .035, 6)
    rod(part, frame, -bay / 2, y + .03, s * (u + .05), bay / 2, y + .03, s * (u + .05), .025, 6)
    for (const e of [-1.4, 1.4]) rod(part, dark, e, y, s * (u + .17), e, roofY(u, s) - .05, s * (u + .17), .01, 4)
  }
  rod(part, pipe, -bay / 2, deck + 3.42, s * (first + .3), bay / 2, deck + 3.42, s * (first + .3), .045, 8)
  rod(part, pipe, -bay / 2, deck + 3.62, s * (row - .32), bay / 2, deck + 3.62, s * (row - .32), .06, 8)
}

// Everything behind the second row of columns.
export function rearBay(part: Group, s: Side, i: number, x0: number, floor: Material) {
  const depth = hallDepth(s, x0), deep = depth > narrow
  const name = (o: {name: string}, kind: string) => { o.name = 'rear ' + kind }
  for (const [a, b, u1, u2] of pieces(s, x0 - bay / 2, x0 + bay / 2)) {
    name(box(part, pale, (a + b) / 2 - x0, deck - .16, s * (u1 + u2) / 2, b - a, .3, u2 - u1), 'slab')
    if (u2 - u1 > .1) {
      const m = paving(part, floor, (a + b) / 2 - x0, s * (u1 + u2) / 2, b - a, u2 - u1, 3.54, deck)
      name(m, 'floor')
    }
  }
  const {west: hallWest, east: hallEast} = halls[s]
  if (deep) {
    for (const u of [12.5, depth - .25]) {
      name(box(part, beam, 0, 7.32, s * u, bay, .66, .06), 'girder')
      for (const y of [6.98, 7.66]) name(box(part, plate, 0, y, s * u, bay, .05, .34), 'girder')
      for (let k = 0; k < 4; k++) name(box(part, rib, (k - 1.5) * bay / 4, 7.32, s * u, .03, .62, .28), 'girder')
    }
    for (const at of [-bay / 2 + .1, 0]) {
      const open = wells.some(([a, b]) => x0 + at > a - .1 && x0 + at < b + .1)
      const from = open ? side + .26 : lane - .1
      name(box(part, rib, at, 7.4, s * (from + depth) / 2, .14, .56, depth - from), 'joist')
    }
    // Two roof lights in each bay, open to the sky between their glazing bars.
    const slopes = s < 0 ? [[narrow, back], [back, depth + .35]] : [[narrow, depth + .35]]
    for (const [a, b] of slopes) {
      const low = a + (a === narrow ? .5 : .55), high = Math.min(b - .5, depth - .35)
      name(sheeting(part, s, 0, bay, a, low), 'roof')
      name(sheeting(part, s, 0, bay, high, b), 'roof')
      for (const [x, w] of [[0, 1.425], [-bay / 2 + .3563, .7126], [bay / 2 - .3563, .7126]]) name(sheeting(part, s, x, w, low, high), 'roof')
      for (const x of [-1.4375, 1.4375]) {
        for (const t of [-.72, 0, .72]) chord(part, pale, x + t, s, low, roofY(low, s) + .05, high, roofY(high - .001, s) + .05, .06, t ? .05 : .03)
        for (let k = 1; k < 4; k++) {
          const u = low + (high - low) * k / 4
          box(part, pale, x, roofY(u, s) + .05, s * u, 1.44, .035, .03)
        }
      }
      for (const u of [low, high]) name(box(part, web, 0, roofY(u, s) - .06, s * u, bay, .13, .08), 'roof')
    }
    const x = -bay / 2
    const tops = s < 0 ? [narrow, back, depth] : [narrow, depth]
    for (let k = 1; k < tops.length; k++) {
      chord(part, cream, x, s, tops[k - 1], roofY(tops[k - 1] + .001, s) - .13, tops[k], roofY(tops[k] - .001, s) - .13, .11, .14)
    }
    // The truss spans the hall without columns.
    const tie = deck + 3.52, n = s < 0 ? 8 : 4
    chord(part, cream, x, s, row, tie, depth, tie, .1, .14)
    for (let k = 0; k < n; k++) {
      const a = row + k * (depth - row) / n, b = a + (depth - row) / n
      if (k % 2) chord(part, web, x, s, a, tie, b, roofY(b - .01, s) - .16, .06, .07)
      else chord(part, web, x, s, a, roofY(a + .01, s) - .16, b, tie, .06, .07)
    }
    lampRow(part, s, 13.2, true)
    if (s < 0) lampRow(part, s, 16.5, i % 4 !== 1)
    rod(part, pipe, -bay / 2, deck + 3.7, s * (depth - .5), bay / 2, deck + 3.7, s * (depth - .5), .05, 8)
  }

  // Back wall. On the sunny side it stops below a strip of open windows.
  const top = roofY(depth - .001, s) + .02, solid = s < 0 ? deck + 2.45 : top
  box(part, wall, 0, (deck - .3 + solid) / 2, s * (depth + .07), bay, solid - deck + .3, .13)
  sheet(part, siding(), 0, (deck + solid) / 2, s * depth, bay, solid - deck, s > 0 ? Math.PI : 0)
  box(part, cladding(), 0, deck - .1, s * (depth + .175), bay, 2.5, .07)
  if (s < 0) {
    box(part, steel, 0, solid + .02, s * (depth + .06), bay, .05, .2)
    box(part, wall, 0, (deck + 3.5 + top) / 2, s * (depth + .07), bay, top - deck - 3.5, .12)
    for (let k = 0; k < 4; k++) box(part, steel, (k - 1.5) * bay / 4, deck + 2.98, s * (depth + .07), .06, 1.04, .08)
    box(part, steel, 0, deck + 2.98, s * (depth + .07), bay, .03, .05)
  }
  // Columns of the wall, and the walls that close the hall at both ends.
  box(part, cream, -bay / 2, (deck + top) / 2, s * (depth - .08), .22, top - deck, .16)
  if (deep) for (const [at, turn] of [[hallWest, -1], [hallEast, 1]]) {
    if (Math.abs(at - x0) > bay * .51) continue
    const x = at - x0, high = roofY(depth - .1, s), long = depth - narrow
    box(part, wall, x - turn * .07, (deck - .3 + high) / 2, s * (narrow + depth + .2) / 2, .13, high - deck + .3, long + .1)
    sheet(part, siding(), x + turn * .008, (deck + high) / 2, s * (narrow + depth) / 2, long, high - deck, turn * Math.PI / 2)
    box(part, cladding(), x - turn * .175, deck - .1, s * (narrow + depth + .3) / 2, .07, 2.5, long - .1)
  }
}

export function stripFloor(part: Group, floor: Material) {
  for (const s of [-1, 1]) {
    const from = edge + curb
    paving(part, floor, 0, s * (from + lane) / 2, bay, lane - from, 3.54, deck).name = 'floor'
  }
}

function hang(g: Group, s: Side, x: number, u: number, w: number, h: number, front: Material, rear: Material, ry: number, y = deck + 2.55) {
  const sign = group(g, x, y, s * u, ry)
  strap(sign, w, h, roofY(u, s) - .1 - y)
  slab(sign, frame, 0, 0, 0, w + .07, h + .07, .2, .015)
  sheet(sign, front, 0, 0, .104, w, h)
  sheet(sign, rear, 0, 0, -.104, w, h, Math.PI)
}
function strap(sign: Group, w: number, h: number, top: number) {
  for (const e of [-1, 1]) box(sign, dark, e * w * .36, (h / 2 + top) / 2, 0, .04, top - h / 2, .04)
}

// Railings around the openings in the floor.
function railing(g: Group, x1: number, z1: number, x2: number, z2: number) {
  for (const y of [.12, .56, 1.08]) rod(g, bright, x1, deck + y, z1, x2, deck + y, z2, y > 1 ? .036 : .02, 8)
  const n = Math.max(1, Math.round(Math.hypot(x2 - x1, z2 - z1) / .125))
  for (let i = 0; i <= n; i++) {
    const x = x1 + (x2 - x1) * i / n, z = z1 + (z2 - z1) * i / n
    rod(g, bright, x, deck, z, x, deck + 1.08, z, i % 10 ? .012 : .028, 6)
  }
}

// Platform furniture is assembled by the same code as below. Move its
// obstacles to the list for the upper level.
function furnish(g: Group, x: number, z: number, build: (at: Group) => void) {
  const from = obstacles.length
  const at = group(g, x, deck, z, Math.PI / 2)
  build(at)
  for (const {x: ox, z: oz, w, d, height} of obstacles.splice(from)) {
    // A quarter turn swaps the axes.
    upperObstacles.push({x: x + oz, z: sobu.z + z - ox, w: d, d: w, height})
  }
}
const stand = (x: number, z: number, w: number, d: number, height: number) =>
  upperObstacles.push({x, z: sobu.z + z, w: w / 2, d: d / 2, height})

const tactileLine = () => once('sobu/guide line', () => label(512, 128, c => {
  rect(c, '#d9a51f', 0, 0, 512, 128)
  for (let i = 0; i < 5; i++) {
    rect(c, '#a37710', i * 102.4, 0, 2, 128)
    for (let k = 0; k < 4; k++) {
      rect(c, '#a27510', i * 102.4 + 8, 14 + k * 28, 88, 15, 7)
      rect(c, '#f0c247', i * 102.4 + 7, 12 + k * 28, 88, 13, 6)
    }
  }
}))

export async function furnishHalls(g: Group, columnLines: number[]) {
  const prints = await posters()
  const seat = once('seat', shell), tint = paint(0xcead79, .4, .055)
  const art = once('vending', machineGraphics)
  const face = (s: Side) => s > 0 ? Math.PI : 0
  for (const s of [-1, 1] as Side[]) {
    const number: Upper = s < 0 ? 5 : 6
    const at = (x: number) => hallDepth(s, x)
    for (const [i, [a, b]] of wells.entries()) {
      railing(g, a, s * (lane + .02), b, s * (lane + .02))
      railing(g, b, s * (lane + .02), b, s * (side - .02))
      const sign = downSign(islands[i])
      const header = group(g, a + .06, deck + 2.62, s * (lane + side) / 2, -Math.PI / 2)
      slab(header, frame, 0, 0, 0, 2.12, .4, .2, .015)
      sheet(header, sign, 0, 0, .104, 2.04, .32)
      for (const e of [-1, 1]) box(header, dark, e * .8, .62, 0, .04, .9, .04)
      // Guidance from the edge to the head of the stairs.
      const from = edge + curb, to = lane + 1
      for (let k = 0; k < 4; k++) {
        const long = (to - from) / 4
        sheet(g, tactileLine(), a - 1.1, deck + .005, s * (from + (k + .5) * long), long - .002, .3, Math.PI / 2, -Math.PI / 2)
      }
      const guide = (way: 'on' | 'back') => guideBoard(islands[i], way)
      hang(g, s, a - 3.6, 7.3, 4.6, .467, guide('on'), guide('back'), -Math.PI / 2, deck + 2.86)
    }
    // As in photographs of the station: the number of the track outside the
    // columns, departures and a clock side by side within them, a few metres
    // behind the guide to the stairs. The front looks west, with north on its left.
    const facing = <A>(art: (n: Upper, right: boolean) => A) => [art(number, s > 0), art(number, s < 0)]
    const [track, trackBack] = facing(trackBoard), trains = upperDepartures(number, s > 0)
    for (const x of [26.6, 9.35, -7.1, -24.35, -41.6, -64.6]) {
      hang(g, s, x, 4.75, 1.3, .439, track, trackBack, Math.PI / 2, deck + 2.75)
    }
    for (const x of [17.6, 2.2, -16.2, -32.6, -56.4]) {
      const y = deck + 2.75
      const led = group(g, x, y, s * 6.47, Math.PI / 2), time = group(g, x, y, s * 7.6, Math.PI / 2)
      departureBoard(led, trains)
      strap(led, board.w, board.h, roofY(6.47, s) - .1 - y)
      clock(time, false, roofY(7.6, s) - .1 - y)
    }
    for (const x of [29.9, 6.9, -4.6, -21.9, -44.9, -62.1]) {
      hang(g, s, x, 6.7, 2.3, .715, upperName(number, true), upperName(number, false), 0, deck + 2.62)
    }
    for (const [x, n] of [[27.2, 5], [9.6, 4], [-11.6, 5], [-32, 4], [-49.8, 5], [-63, 4]]) furnish(g, x, s * 7.8, o => seating(o, 0, n, seat, tint))
    for (const x of columnLines) {
      stand(x, s * first, .4, .4, 3)
      stand(x, s * row, .4, .4, 3)
    }
    // Wide joints between the sections of the floor.
    for (const [i, x] of columnLines.entries()) if (i % 2) {
      const clear = !wells.some(([a, b]) => x > a - .2 && x < b + .2)
      const end = clear ? at(x + .1) : lane, from = edge + curb
      box(g, joint, x + 1.1, deck + .001, s * (from + end) / 2, .13, .003, end - from)
    }

    // Machines along the back walls, and advertisements between them.
    const vending = s < 0 ? [17.4, 15.9, -8, -9.5, -31, -45] : [12.9, -5, -20.5, -22, -34]
    for (const [i, x] of vending.entries()) {
      furnish(g, x, s * (at(x) - .62), o => machine(o, art, 0, s < 0 ? -1 : 1, i % 2 === 0))
    }
    const bills = s < 0 ? [1.5, -.2, -14, -15.7, -17.4, -28.2, 23.6, 25.4, -56, -58] : [2.4, .6, -8.6, -10.4, -15.4, -29, -32.2, 36, -38.4, -40.2, -60]
    for (const [i, x] of bills.entries()) {
      box(g, steel, x, deck + 1.45, s * (at(x) - .02), 1.02, 1.38, .05)
      sheet(g, prints[(i + (s > 0 ? 1 : 0)) % prints.length], x, deck + 1.45, s * (at(x) - .048), .94, 1.29, face(s))
    }

    // A fence with a gate for the staff at both ends.
    for (const [x, turn] of [[west - .3, -1], [east + .3, 1]]) {
      const from = edge + .3, wide = narrow - from
      for (const y of [.1, 1, 1.9]) rod(g, bright, x, deck + y, s * from, x, deck + y, s * narrow, .028, 8)
      for (let k = 0; k <= 56; k++) {
        const u = from + wide * k / 56
        rod(g, bright, x, deck + .02, s * u, x, deck + 1.9, s * u, k % 14 ? .01 : .035, 6)
      }
      const sign = endSign()
      for (const u of [5.2, 8.4]) {
        box(g, steel, x + turn * .03, deck + 1.3, s * u, .03, .52, 1)
        sheet(g, sign, x + turn * .048, deck + 1.3, s * u, .96, .48, turn * Math.PI / 2)
      }
    }
  }

  // Platform 6: toilets in the narrow part, a milk stand further along.
  const north = hallDepth(1, 24.2)
  for (const [x, women] of [[24.2, false], [30, true]] as const) {
    slab(g, paint(women ? 0xc4212d : 0x1c56a8, .42, .05), x, deck + 1.32, north - .05, 2.42, 2.76, .2, .02)
    sheet(g, restroom(women), x, deck + 1.3, north - .153, 2.28, 2.6, Math.PI)
  }
  for (const [x, way] of [[21.9, 'on'], [33.6, 'back']] as const) {
    hang(g, 1, x, 8.3, 1.3, .38, restroomSign(way === 'on' ? 'on' : 'back'), restroomSign(way === 'on' ? 'back' : 'on'), -Math.PI / 2, deck + 2.6)
  }
  {
    const x = 7.6, u = halls[1].depth, wide = 6
    box(g, paint(0x1d5b9c, .5, .06), x, deck + .5, u - 1.7, wide, 1, .1)
    box(g, milk, x, deck + 1.03, u - 1.62, wide + .1, .06, .5)
    box(g, frame, x, deck + 2.62, u - 1.62, wide + .1, .82, .22)
    sheet(g, milkStand(), x, deck + 2.62, u - 1.735, wide, .76, Math.PI)
    for (const e of [-1, 1]) {
      box(g, wall, x + e * (wide / 2 + .02), deck + 1.5, u - .84, .08, 3, 1.76)
      sheet(g, shelves(), x + e * wide / 4, deck + 1.72, u - .03, wide / 2 - .04, 1.5, Math.PI)
    }
    box(g, wall, x, deck + 3.02, u - .84, wide + .12, .06, 1.8)
    box(g, tube, x, deck + 2.94, u - .8, wide - .8, .03, .06)
    for (let i = 0; i < 16; i++) {
      const at = x - wide / 2 + .5 + i * .33
      rod(g, i % 3 ? milk : paint(0xb98550, .3), at, deck + 1.06, u - 1.6 + (i % 2) * .1, at, deck + 1.2, u - 1.6 + (i % 2) * .1, .03, 10)
    }
    stand(x, u - .85, wide + .2, 2.1, 3)
  }

  // Platform 5: shop, lift, lockers and a second way down that is closed.
  {
    const x = 9.6, u = halls[-1].depth, wide = 7.4, deepness = 3.1
    const green = paint(0x2c4b3b, .5, .08), front = u - deepness
    for (const e of [-1, 1]) box(g, green, x + e * (wide / 2 - .05), deck + 1.55, -(u - deepness / 2), .1, 3.1, deepness)
    box(g, frame, x, deck + 3.14, -(u - deepness / 2), wide + .16, .08, deepness + .2)
    // The shelves stand in the depth of the shop, behind a row of racks.
    const [shop, title] = [shopShelves(), shopTitle()]
    box(g, green, x, deck + 2.78, -(front + .12), wide, .68, .24)
    sheet(g, title, x, deck + 2.78, -(front - .006), wide - .16, .6, 0)
    sheet(g, shop, x, deck + 1.24, -(front + 1.5), wide - .2, 2.46, 0)
    box(g, milk, x, deck + 2.46, -(front + .8), wide - .2, .05, 1.4)
    for (const t of [-2.2, 0, 2.2]) box(g, tube, x + t, deck + 2.42, -(front + .7), 1.6, .03, .1)
    box(g, milk, x + 2.2, deck + .5, -(front + .35), 2.2, 1, .55)
    box(g, frame, x + 1.8, deck + 1.13, -(front + .35), .42, .26, .3)
    const goods = [0xc8382b, 0x2b6cae, 0xefc12f, 0x3c8f55, 0xf0ede1, 0xe88632].map(c => paint(c, .5, .02))
    for (let k = 0; k < 3; k++) {
      const rx = x - 2.8 + k * 1.25
      box(g, steel, rx, deck + .36, -(front + .3), 1.1, .72, .5)
      for (let row = 0; row < 3; row++) for (let i = 0; i < 6; i++) {
        box(g, goods[(k * 5 + row * 2 + i) % 6], rx - .45 + i * .18, deck + .82 + row * .13, -(front + .16 + row * .14), .15, .2, .05, .4)
      }
    }
    for (const e of [-1, 1]) {
      box(g, steel, x + e * (wide / 2 + .01), deck + 1.5, -(u - 1.6), .03, 1.4, 1.1)
      sheet(g, prints[e > 0 ? 1 : 2], x + e * (wide / 2 + .03), deck + 1.5, -(u - 1.6), .96, 1.32, e * Math.PI / 2)
    }
    stand(x, -(u - deepness / 2), wide, deepness, 3.1)
    const shut = once('sobu/shut', () => shutter('昭和通り口', 'Shōwa-dōri Gate'))
    box(g, frame, -39.6, deck + 1.3, -(u - .1), 4.5, 2.62, .2)
    sheet(g, shut, -39.6, deck + 1.28, -(u - .206), 4.3, 2.5, 0)
    box(g, steel, -24, deck + .99, -(u - .28), 4.2, 1.96, .54)
    sheet(g, lockers(), -24, deck + 1, -(u - .556), 4.12, 1.86, 0)
    stand(-24, -(u - .28), 4.2, .54, 2)
    // Free-standing lift shaft
    const lx = -34.6, lu = 14.9, half = 1.25, high = 3.5
    box(g, paint(0xaebcc2, .3, .3), lx, deck + high / 2, -lu, 2 * half - .1, high, 2 * half - .1)
    for (const ex of [-1, 1]) for (const eu of [-1, 1]) box(g, steel, lx + ex * half, deck + high / 2, -(lu + eu * half), .12, high, .12)
    for (const y of [.12, 1.2, 2.4, high]) box(g, steel, lx, deck + y, -lu, 2 * half + .08, .09, 2 * half + .08)
    box(g, frame, lx, deck + 1.36, -(lu - half - .02), 1.94, 2.72, .1)
    sheet(g, liftDoors(), lx, deck + 1.35, -(lu - half - .076), 1.76, 2.64, 0)
    stand(lx, -lu, 2 * half + .1, 2 * half + .1, high)
  }
}
