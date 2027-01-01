import { BoxGeometry, CircleGeometry, ExtrudeGeometry, Mesh, PlaneGeometry, Shape, ShapeGeometry, type Group, type Material } from 'three'
import { roofing } from './canopy'
import { roofLine } from './climb'
import { haunch } from './pier'
import { arrivals, climb, hallDepth, hallLines, islands, shellLines, sobu, wallDepth, wingAt, type Side } from './layout'
import { board, clock, departureBoard } from './departures'
import { ball, box, label, obstacles, once, paint, rod, slab, upperObstacles } from './parts'
import { columnBand, columnStop, downSign, endSign, guideBoard, liftDoors, lockers, milkBanner, milkCase, milkStand, restroom, restroomSign, shelves, shopShelves, shopTitle,
  siding, slit, stationPlan, stopMark, trackBoard, upperDepartures, upperName, waysOut, wrapTop, wrapFront, type Upper } from './sobuArt'
import { curb } from './sobuGates'
import { seating, shell as seatShell } from './station'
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
// around the crossing, a hall as deep again. The stairs come up in rooms behind
// those halls. Distances u are measured from halfway between the tracks, s is the
// side of the line.
const {deck, edge, lane, underside, west, east, narrow, halls, annexes, wings, shell: hall} = sobu
export const bay = 5.75
export const row = lane - .32
export const first = 5.7
// Shops in the rooms at the back: [side, x, width]
const stands = [[1, 1.125, 5.5], [-1, 6.9, 4.6]] as const
const store = {x: 16.6, wide: 7.4, deep: 3.1}
const fronts: Record<Side, [number, number][]> = {
  1: [[stands[0][1] - 2.83, stands[0][1] + 2.83]],
  [-1]: [[stands[1][1] - 2.38, stands[1][1] + 2.38], [store.x - store.wide / 2, store.x + store.wide / 2]],
}
const lintel = 3.12
// Openings in the floor over the stairs, with their distances from the line
export const wells = arrivals.map(a => ({...a, u: a.z.map(z => a.side * (z - sobu.z)).sort((p, q) => p - q)}))
const openings = wells.filter(({x: [a, b]}) => b > a + .1)
// Height of the ceiling in the rooms behind the halls
type Wing = typeof wings[number]
export const ceilingOf = (wing: Wing) => deck + (wing.side < 0 ? 3.3 : 2.95)

const cream = paint(0xc6c6b9, .6, .24)
const web = paint(0xb3b4aa, .68, .29)
const pale = paint(0xc9c8bd, .72, .08)
// The floors and their steel are dark from below.
export const shade = paint(0x4d4841, .9, .04)
export const iron = paint(0x726a5e, .62, .24)
export const flange = paint(0x696155, .66, .28)
export const stiffener = paint(0x575148, .7, .3)
const wall = paint(0xcfcec4, .7, .06)
const steel = paint(0x8b8f8d, .45, .55)
const bright = paint(0xa4a8a6, .28, .8)
const dark = paint(0x3c4242, .74, .3)
const frame = paint(0x23282a, .5, .3)
const milk = paint(0xe0e3dd, .53, .02)
const tube = paint(0xe6fcff, .29, .07, 6.7)
const joint = paint(0x5c605e, .42, .6)
const pipe = paint(0xb9b7a9, .5, .2)
const wired = paint(0xc4d4d6, .2, .1, .25)
const skylight = paint(0xd2dade, .55, .05, .4)
const eaveSheet = paint(0xb7cbd6, .6, .15)
const yellowCase = paint(0xe4b21c, .45, .1)

// Whatever is only a fitting of the columns or walls is gone a century later.
const dressing = (o: {name: string}) => { o.name = 'dressing' }

// The ends of the corrugated sheets stand up like saw teeth behind the fascia.
const teeth = () => once('sobu/teeth', () => {
  const n = 24, shape = new Shape()
  shape.moveTo(-bay / 2, 0)
  for (let i = 0; i < n; i++) {
    shape.lineTo(-bay / 2 + (i + .5) * bay / n, .11)
    shape.lineTo(-bay / 2 + (i + 1) * bay / n, .015)
  }
  shape.lineTo(bay / 2, 0)
  return new ExtrudeGeometry(shape, {depth: .012, bevelEnabled: false})
})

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

function chord(part: Group, mat: Material, x: number, s: Side, u1: number, y1: number, u2: number, y2: number, h = .07, w = .13) {
  return box(part, mat, x, (y1 + y2) / 2, s * (u1 + u2) / 2, w, h, Math.hypot(u2 - u1, y2 - y1) + .03, -s * Math.atan2(y2 - y1, u2 - u1))
}

function columns(part: Group, s: Side, i: number, x0: number) {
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
    box(part, columnBand(), x, deck + 2.32, s * u, .3, .32, .3)
    // Knee braces to the girder that runs along the platform
    const girderFoot = roofY(u, s) - .55
    for (const t of [-1, 1]) {
      if (t < 0 && x0 - bay < east) continue
      haunch(part, cream, web, 'z', s * u, x + t * .13, x + t * 1.5, deck + 2.62, girderFoot + .03, .18, .1).forEach(dressing)
    }
    // The plate of the stop button sticks out beside the band.
    const out = d * s, at = s * u + out * .25
    dressing(box(part, milk, x, deck + 2.32, at, .012, .3, .21))
    for (const e of [-1, 1]) dressing(sheet(part, columnStop(), x + e * .011, deck + 2.32, at, .19, .28, e * Math.PI / 2))
    if ((i + (d > 0 ? 1 : 0)) % 2) continue
    dressing(slab(part, yellowCase, x, deck + 1.3, s * u - out * .19, .24, .34, .11, .015))
    dressing(rod(part, paint(0xc4161c, .4, .1), x, deck + 1.3, s * u - out * .24, x, deck + 1.3, s * u - out * .262, .05, 14))
    dressing(rod(part, frame, x, deck + 1.47, s * u - out * .152, x, deck + 2.2, s * u - out * .152, .016, 6))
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
  box(part, shade, 0, deck - .16, s * (edge + lane) / 2, bay, .3, lane - edge).name = 'slab'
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
  columns(part, s, i, x0)
  // A fascia with the sheet ends above it closes the eaves, and a pipe hangs behind.
  const edgeSheet = new Mesh(teeth(), eaveSheet)
  edgeSheet.position.set(0, roofY(2.8, s) + .1, s * 2.765 - .006)
  dressing(edgeSheet)
  part.add(edgeSheet)
  dressing(rod(part, pipe, -bay / 2, roofY(3.1, s) - .24, s * 3.1, bay / 2, roofY(3.1, s) - .24, s * 3.1, .065, 8))
  for (const e of [-1.9, 1.9]) dressing(box(part, dark, e, roofY(3.1, s) - .15, s * 3.1, .04, .1, .15))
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
  // Thick pipes under the deck, hung between the ladders and the signs
  for (const [u, y, r, mat] of [[7.12, 3.8, .11, pale], [8.55, 3.65, .07, pipe]] as const) {
    dressing(rod(part, mat, -bay / 2, deck + y, s * u, bay / 2, deck + y, s * u, r, 10))
    for (const e of [-1.6, 2.3]) dressing(rod(part, dark, e, deck + y, s * u, e, roofY(u, s) - .05, s * u, .012, 4))
  }
  // Now and then a branch crosses over and climbs through the deck.
  if (i % 3 === 1) {
    dressing(rod(part, pale, 1.9, deck + 3.8, s * 7.12, 1.9, deck + 3.86, s * 9.1, .08, 10))
    dressing(ball(part, pale, 1.9, deck + 3.86, s * 9.1, .095, .095, .095))
    dressing(rod(part, pale, 1.9, deck + 3.86, s * 9.1, 1.9, roofY(9.1, s), s * 9.1, .08, 10))
  }
}

// Yellow steps up the side of the platform, for whoever has fallen onto the tracks
export function ladder(part: Group, s: Side) {
  const u = s * (edge - .11), low = sobu.rail - .06
  for (const e of [-.22, .22]) {
    rod(part, yellowCase, e, low, u, e, deck - .04, u, .024, 6)
    for (const y of [deck - .14, deck - .74]) rod(part, frame, e, y, u, e, y, s * (edge + .02), .016, 5)
  }
  for (let y = low + .14; y < deck - .1; y += .22) rod(part, y % .44 < .22 ? frame : yellowCase, -.22, y, u, .22, y, u, .018, 5)
}

// Everything behind the second row of columns.
export function rearBay(part: Group, s: Side, i: number, x0: number, floor: Material) {
  const depth = hallDepth(s, x0), deep = depth > narrow, wing = wingAt(s, x0)
  // Nobody sees what lies above the rooms at the back and behind their shops.
  const close = wallDepth(s, x0), open = deep && close === depth
  const within = deep && !open ? narrow + store.deep + .05 : depth
  const name = (o: {name: string}, kind: string) => { o.name = 'rear ' + kind }
  name(box(part, shade, 0, deck - .16, s * (lane + depth) / 2, bay, .3, depth - lane), 'slab')
  name(paving(part, floor, 0, s * (lane + within) / 2, bay, within - lane, 3.54, deck), 'floor')
  const {west: hallWest, east: hallEast} = halls[s]
  if (deep) {
    for (const u of [12.5, depth - .25]) {
      name(box(part, iron, 0, 7.32, s * u, bay, .66, .06), 'girder')
      for (const y of [6.98, 7.66]) name(box(part, flange, 0, y, s * u, bay, .05, .34), 'girder')
      for (let k = 0; k < 4; k++) name(box(part, stiffener, (k - 1.5) * bay / 4, 7.32, s * u, .03, .62, .28), 'girder')
    }
    for (const at of [-bay / 2 + .1, 0]) {
      const from = lane - .1
      name(box(part, stiffener, at, 7.4, s * (from + depth) / 2, .14, .56, depth - from), 'joist')
    }
    const slopes = s < 0 ? [[narrow, back], [back, depth + .35]] : [[narrow, depth + .35]]
    for (const [a, b] of slopes) {
      name(sheeting(part, s, 0, bay, a, b), 'roof')
      if (open) for (const t of [0, 1 / 3, 2 / 3]) {
        const u = a + (b - a) * t
        name(box(part, web, 0, roofY(u + .001, s) - .06, s * u, bay, .12, .07), 'roof')
      }
    }
  }
  if (open) {
    // A narrow roof light far from the tracks in every other bay
    if (i % 2 === 0) {
      const [a, b] = s < 0 ? [15, 17.8] : [13.9, 16.5]
      name(chord(part, skylight, 1.4, s, a, roofY(a, s) - .004, b, roofY(b, s) - .004, .016, .5), 'roof')
    }
    // Pipes under the deck
    for (const [u, y, r] of s < 0 ? [[11.9, 3.75, .09], [14.24, 3.8, .065]] : [[10.9, 3.8, .09]]) {
      dressing(rod(part, pale, -bay / 2, deck + y, s * u, bay / 2, deck + y, s * u, r, 10))
      for (const e of [-1.6, 2.3]) dressing(rod(part, dark, e, deck + y, s * u, e, roofY(u, s) - .05, s * u, .012, 4))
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

  // Back wall. On the sunny side it stops below a strip of open windows. Rooms
  // behind it leave only the part above their ceiling.
  const top = roofY(depth - .001, s) + .02, solid = s < 0 && close === depth ? deck + 2.45 : top
  if (deep && !open) {
    box(part, wall, 0, (deck - .3 + top) / 2, s * (depth + .07), bay, top - deck + .3, .13)
    box(part, cladding(), 0, deck - .1, s * (depth + .175), bay, 2.5, .07)
    shopfront(part, s, x0)
  } else if (wing) {
    const low = ceilingOf(wing)
    box(part, wall, 0, (low + .02 + top) / 2, s * (depth + .07), bay, top - low - .02, .13)
    sheet(part, siding(), 0, (low + top) / 2, s * depth, bay, top - low, s > 0 ? Math.PI : 0)
    box(part, steel, 0, low + .03, s * (depth - .03), bay, .12, .1)
    wingBay(part, wing, x0, floor)
  } else {
    box(part, wall, 0, (deck - .3 + solid) / 2, s * (depth + .07), bay, solid - deck + .3, .13)
    sheet(part, siding(), 0, (deck + solid) / 2, s * depth, bay, solid - deck, s > 0 ? Math.PI : 0)
    box(part, cladding(), 0, deck - .1, s * (depth + .175), bay, 2.5, .07)
    if (s > 0) for (let k = 0; k < 4; k++) dressing(sheet(part, slit(), (k - 1.5) * bay / 4, deck + 2.7, depth - .008, .34, .86, Math.PI))
    if (s < 0) {
      box(part, steel, 0, solid + .02, s * (depth + .06), bay, .05, .2)
      box(part, wall, 0, (deck + 3.5 + top) / 2, s * (depth + .07), bay, top - deck - 3.5, .12)
      for (let k = 0; k < 4; k++) box(part, steel, (k - 1.5) * bay / 4, deck + 2.98, s * (depth + .07), .06, 1.04, .08)
      box(part, steel, 0, deck + 2.98, s * (depth + .07), bay, .03, .05)
    }
  }
  // Columns of the wall, and the walls that close the hall at both ends.
  const head = roofY(close - .001, s) + .02, post = x0 - bay / 2
  if (open || !deep || !fronts[s].some(([a, b]) => post > a - .12 && post < b + .12)) {
    box(part, cream, -bay / 2, (deck + head) / 2, s * (close - .08), .22, head - deck, .16)
  }
  // The side of the rooms at the back, up to the slope of the roof
  const [end] = annexes[s]
  if (open && Math.abs(end - bay / 2 - x0) < .01) {
    const shape = new Shape(), corners = [[narrow, deck], [depth, deck], [depth, roofY(depth - .001, s)], ...s < 0 ? [[back, roofY(back, s)]] : [], [narrow, valley]]
    for (const [i, [u, y]] of corners.entries()) i ? shape.lineTo(s * u, y) : shape.moveTo(s * u, y)
    const side = new ShapeGeometry(shape), uv = side.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (Math.abs(uv.getX(i)) - narrow) / (depth - narrow), (uv.getY(i) - deck) / (top - deck))
    // Its position tells the ruined version where it stands.
    const centre = s * (narrow + depth) / 2, m = new Mesh(side.translate(-centre, 0, 0), siding())
    m.position.set(bay / 2 - .004, 0, centre)
    m.rotation.y = -Math.PI / 2
    part.add(m)
  }
  if (deep) for (const [at, turn] of [[hallWest, -1], [hallEast, 1]]) {
    if (Math.abs(at - x0) > bay * .51) continue
    const x = at - x0, high = roofY(depth - .1, s), long = depth - narrow
    box(part, wall, x - turn * .07, (deck - .3 + high) / 2, s * (narrow + depth + .2) / 2, .13, high - deck + .3, long + .1)
    if (open) sheet(part, siding(), x + turn * .008, (deck + high) / 2, s * (narrow + depth) / 2, long, high - deck, turn * Math.PI / 2)
    box(part, cladding(), x - turn * .175, deck - .1, s * (narrow + depth + .3) / 2, .07, 2.5, long - .1)
  }
}

// The wall in front of the rooms at the back, open where there are shops
function shopfront(part: Group, s: Side, x0: number) {
  const top = roofY(narrow - .001, s) + .02, [from, to] = [x0 - bay / 2, x0 + bay / 2]
  const piece = (a: number, b: number, low: number) => {
    if (b - a < .02) return
    const x = (a + b) / 2 - x0, y = (low + top) / 2
    box(part, wall, x, y, s * (narrow + .07), b - a, top - low, .13)
    const boards = sheet(part, siding(), x, y, s * narrow, b - a, top - low, s > 0 ? Math.PI : 0)
    boards.geometry = new PlaneGeometry(b - a, top - low)
    const uv = boards.geometry.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, ((s > 0 ? to - b : a - from) + uv.getX(i) * (b - a)) / bay, (low - deck + uv.getY(i) * (top - low)) / (top - deck))
  }
  let at = from
  for (const [a, b] of fronts[s]) {
    const start = Math.max(a, from), stop = Math.min(b, to)
    if (stop - start < .02) continue
    piece(at, start, deck)
    piece(start, stop, deck + lintel)
    at = stop
  }
  piece(at, to, deck)
}

// A wall across the line between two distances, with the openings of the stairs in it
function sideWall(part: Group, s: Side, x: number, turn: number, u1: number, u2: number, low: number, high: number, holes: number[][]) {
  const piece = (a: number, b: number, y1: number, y2: number) => {
    if (b - a < .02 || y2 - y1 < .02) return
    box(part, wall, x - turn * .07, (y1 + y2) / 2, s * (a + b) / 2, .13, y2 - y1, b - a)
    const from = Math.max(y1, deck), to = Math.min(y2, high - .3)
    if (to > from) sheet(part, siding(), x + turn * .008, (from + to) / 2, s * (a + b) / 2, b - a, to - from, turn * Math.PI / 2)
  }
  let at = u1
  for (const [a, b, y1, y2] of holes) {
    piece(at, a, low, high)
    piece(a, b, low, y1)
    piece(a, b, y2, high)
    at = b
  }
  piece(at, u2, low, high)
  const ends = [u1, ...holes.flatMap(([a, b]) => [a, b]), u2]
  for (let i = 0; i < ends.length; i += 2) {
    box(part, cladding(), x - turn * .175, deck - .1, s * (ends[i] + ends[i + 1]) / 2, .07, 2.5, ends[i + 1] - ends[i])
  }
  // A ribbon of wired glass, seen from both sides
  const n = Math.round((u2 - u1) / 2.6), w = (u2 - u1) / n
  for (let i = 0; i < n; i++) {
    const u = u1 + (i + .5) * w
    if (holes.some(([a, b]) => u + .9 > a && u - .9 < b)) continue
    box(part, wired, x - turn * .07, deck + 2.6, s * u, .2, .5, 1.7)
    for (const t of [-.88, 0, .88]) box(part, steel, x - turn * .07, deck + 2.6, s * (u + t), .22, .56, .05)
  }
}

// One bay of the rooms behind a hall: floor, ceiling, outer walls and the wall
// that shuts off what lies further back.
function wingBay(part: Group, wing: Wing, x0: number, floor: Material) {
  const {side: s, x: [x1, x2], shut, to} = wing, depth = halls[s].depth
  const name = (o: {name: string}, kind: string) => { o.name = 'rear ' + kind }
  const ceiling = ceilingOf(wing), a = x0 - bay / 2, b = x0 + bay / 2
  // Strips of floor beside and between the openings over the stairs
  const cuts = [a, ...openings.flatMap(w => w.side === s ? w.x : []).filter(x => x > a + .01 && x < b - .01).sort((p, q) => p - q), b]
  for (let i = 1; i < cuts.length; i++) {
    const [p, q] = [cuts[i - 1], cuts[i]], middle = (p + q) / 2
    let at = depth
    const gaps = openings.filter(w => w.side === s && middle > w.x[0] && middle < w.x[1]).map(w => w.u).sort((m, n) => m[0] - n[0])
    for (const [u1, u2] of [...gaps, [to, to]]) {
      if (u1 > at) {
        name(box(part, shade, middle - x0, deck - .16, s * (at + u1) / 2, q - p, .3, u1 - at), 'slab')
        const end = Math.min(u1, shut)
        if (end > at) name(paving(part, floor, middle - x0, s * (at + end) / 2, q - p, end - at, 3.54, deck), 'floor')
      }
      at = u2 + (u1 < to ? .12 : 0)
    }
  }
  name(box(part, pale, 0, ceiling + .05, s * (depth + .02 + to) / 2, bay, .1, to - depth - .02), 'ceiling')
  name(box(part, roofing(), 0, ceiling + .5, s * (depth + to) / 2, bay, .06, to - depth + .2), 'roof')
  for (let u = depth + 1.6, k = 0; u < shut - .8; u += 3.2, k++) {
    box(part, web, 0, ceiling - .03, s * u, 2.7, .06, .3)
    box(part, k % 4 === 2 ? milk : tube, 0, ceiling - .07, s * u, 2.56, .03, .2)
  }
  // Joists below the floor, where they don't meet the stairs
  for (const at of [-bay / 2 + .1, 0]) {
    const x = x0 + at, gap = openings.find(w => w.side === s && x > w.x[0] - .2 && x < w.x[1] + .2)
    for (const [u1, u2] of gap ? [[depth, gap.u[0] - .2], [gap.u[1] + .3, to]] : [[depth, to]]) {
      name(box(part, stiffener, at, 7.4, s * (u1 + u2) / 2, .14, .56, u2 - u1), 'joist')
    }
  }
  if (s < 0) for (const z of hallLines) girder(part, z - sobu.z)
  // Walls on both sides. The passages meet the entrance hall at their end.
  const holes = (x: number) => wells.filter(w => w.side === s && w.wing === wing && Math.abs(w.wing.x[1] - x) < .01)
    .map(w => [w.u[0] - .03, w.u[1] + .03, Math.min(deck, upperFloor(w.island.x, x)) - .5, Math.min(ceiling, roofLine(x - w.island.x))])
  for (const [x, turn] of [[x1, 1], [x2, -1]]) {
    if (Math.abs(x - x0) < bay * .51) sideWall(part, s, x - x0, turn, depth + .15, to, deck - .3, ceiling + .5, turn < 0 ? holes(x) : [])
  }
  box(part, wall, 0, deck + 1.6, s * (shut + .07), bay, 3.3, .13)
  sheet(part, siding(), 0, (deck + ceiling) / 2, s * shut, bay, ceiling - deck, s > 0 ? Math.PI : 0)
  if (s < 0) {
    box(part, wall, 0, (deck - .3 + ceiling + .5) / 2, s * (to + .07), bay, ceiling - deck + .8, .13)
    box(part, cladding(), 0, deck - .1, s * (to + .175), bay, 2.5, .07)
    for (const e of [-1.4, 1.4]) box(part, wired, e, deck + 1.95, s * (to + .07), 1.9, .9, .2)
  }
}
// Height of the second flight of a platform where it passes a wall
const upperFloor = (island: number, x: number) => climb.landing + (climb.turn - x + island) * climb.rise / climb.tread

// Cross girders carried by the piers on the platforms below
function girder(part: Group, z: number) {
  const name = (o: {name: string}) => { o.name = 'rear girder' }
  name(box(part, iron, 0, underside + .65, z, bay, 1.24, .06))
  for (const y of [.025, 1.275]) name(box(part, flange, 0, underside + y, z, bay, .05, .46))
  for (let j = 0; j < 4; j++) name(box(part, stiffener, (j - 1.5) * bay / 4, underside + .65, z, .035, 1.2, .4))
  // Posts up to the joists
  for (const x of [-bay / 2 + .1, 0]) name(box(part, stiffener, x, 6.91, z, .2, .42, .3))
}

// The northern entrance hall, seen only from below and from outside
export function shellBay(part: Group, x0: number) {
  const {from, to, x: [x1, x2]} = hall, high = 12.1, middle = (from + to) / 2
  const name = (o: {name: string}, kind: string) => { o.name = 'rear ' + kind }
  name(box(part, shade, 0, deck - .16, middle, bay, .3, to - from), 'slab')
  name(box(part, roofing(), 0, high, middle, bay, .08, to - from + .3), 'roof')
  for (const at of [-bay / 2 + .1, 0]) name(box(part, stiffener, at, 7.4, middle, .14, .56, to - from), 'joist')
  for (const z of shellLines) girder(part, z - sobu.z)
  for (const [u, out] of [[from, -1], [to, 1]]) {
    box(part, wall, 0, (deck - .3 + high) / 2, u + out * .07, bay, high - deck + .3, .13)
    box(part, cladding(), 0, deck - .1, u + out * .175, bay, 2.5, .07)
    for (const e of [-1.4, 1.4]) {
      box(part, wired, e, deck + 2.3, u + out * .07, 2.2, 1.3, .2)
      for (const t of [-1.085, 0, 1.085]) box(part, steel, e + t, deck + 2.3, u + out * .07, .05, 1.36, .22)
    }
  }
  for (const [x, turn] of [[x1, 1], [x2, -1]]) if (Math.abs(x - x0) < bay * .51) {
    sideWall(part, 1, x - x0, turn, from, to, deck - .3, high, [])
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
  const seat = once('seat', seatShell)
  const art = once('vending', machineGraphics)
  const face = (s: Side) => s > 0 ? Math.PI : 0
  for (const s of [-1, 1] as Side[]) {
    const number: Upper = s < 0 ? 5 : 6
    const at = (x: number) => wallDepth(s, x)
    for (const {island, side, wing, x: [a, b], u: [u1, u2]} of wells) {
      if (side !== s) continue
      const middle = (u1 + u2) / 2
      if (b > a + .1) {
        // Railings around the opening. The wall of the stairs takes the place of one.
        const parapet = b - a > 5
        railing(g, a, s * (u1 - .04), b, s * (u1 - .04))
        if (parapet) railing(g, b, s * (u1 - .04), b, s * u2)
        else railing(g, a, s * (u2 + .04), b, s * (u2 + .04))
      }
      // Over the head of the stairs: from the ceiling, or on the wall above the opening
      const sign = downSign(island), hung = b - a > 5
      const y = hung ? deck + 2.6 : b - a > .1 ? deck + 2.28 : deck + 2.5
      const header = group(g, hung ? a + .06 : b - (b - a > .1 ? .12 : .18), y, s * middle, -Math.PI / 2)
      slab(header, frame, 0, 0, 0, 2.12, .4, .2, .015)
      sheet(header, sign, 0, 0, .104, 2.04, .32)
      if (hung) for (const e of [-1, 1]) box(header, dark, e * .8, (.2 + ceilingOf(wing) - y) / 2, 0, .04, ceilingOf(wing) - y - .2, .04)
      // Guidance from the edge through the hall to the head of the stairs.
      const line = Math.min(a - 1.1, wing.x[1] - 2.9), from = edge + curb
      const strip = (x: number, z: number, long: number, turn: number) =>
        sheet(g, tactileLine(), x, deck + .005, z, long - .002, .3, turn, -Math.PI / 2)
      const n = Math.round((middle - from) / 1.2), long = (middle - from) / n
      for (let k = 0; k < n; k++) strip(line, s * (from + (k + .5) * long), long, Math.PI / 2)
      if (a - .6 - line > .6) strip((line + .15 + a - .5) / 2, s * middle, a - .65 - line, 0)
      // The same board in the way into the room, and along the platform beside it
      const guide = (way: 'on' | 'back') => guideBoard(island, way)
      hang(g, s, Math.max(wing.x[0] + 2.875, Math.min(wing.x[1] - 2.875, line)), hallDepth(s, line) - .9, 4.6, .467, guide('on'), guide('back'), face(-s as Side), deck + 2.72)
      const west = island === islands[0]
      hang(g, s, west ? -4.4 : -33.6, 7.3, 4.6, .467, guide(west ? 'back' : 'on'), guide(west ? 'on' : 'back'), -Math.PI / 2, deck + 2.86)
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
    for (const [x, n] of [[27.2, 5], [9.6, 4], [-11.6, 5], [-32, 4], [-49.8, 5], [-63, 4]]) furnish(g, x, s * 7.8, o => seating(o, 0, n, seat))
    for (const x of columnLines) {
      stand(x, s * first, .4, .4, 3)
      stand(x, s * row, .4, .4, 3)
    }
    // Wide joints between the sections of the floor.
    for (const [i, x] of columnLines.entries()) if (i % 2) {
      const end = at(x + .1), from = edge + curb
      box(g, joint, x + 1.1, deck + .001, s * (from + end) / 2, .13, .003, end - from)
    }

    // Rows of machines with their bins along the back walls, and advertisements between them.
    const vending = s < 0 ? [2.9, 1.4, -.1, -42.1, -43.6, -45.1] : [-2.5, -3.75, -5, -20.5, -22, -23.5, -34]
    for (const [i, x] of vending.entries()) {
      furnish(g, x, s * (at(x) - .62), o => {
        const sign = s < 0 ? -1 : 1
        machine(o, art, 0, sign, i % 3 === 0)
        // The one beside the milk stand of platform 6 is wrapped in print.
        if (s < 0 || i) return
        sheet(o, wrapFront(), .732, .48, 0, 1.2, .8, Math.PI / 2)
        sheet(o, wrapTop(), .746, 1.793, 0, 1.2, .135, Math.PI / 2)
      })
    }
    for (const x of s < 0 ? [-1.25, -40.85] : [-6.15, -24.75]) {
      const u = at(x) - .4
      box(g, milk, x, deck + .55, s * u, .96, 1.1, .46)
      box(g, steel, x, deck + 1.12, s * u, 1, .05, .5)
      for (const e of [-.22, .22]) rod(g, frame, x + e, deck + .82, s * (u - .22), x + e, deck + .82, s * (u - .238), .1, 14)
      stand(x, s * u, .96, .46, 1.2)
    }
    const bills = s < 0 ? [-3.4, -5.2, -32.2, -33.6, 11.3, 24, 34.4, -56, -58] : [-15.4, -17.2, -32.2, 29.9, 36, -38.4, -40.2, -60]
    for (const [i, x] of bills.entries()) {
      box(g, steel, x, deck + 1.45, s * (at(x) - .02), 1.02, 1.38, .05)
      sheet(g, prints[(i + (s > 0 ? 1 : 0)) % prints.length], x, deck + 1.45, s * (at(x) - .048), .94, 1.29, face(s))
    }

    // The guide for the blind runs along the platform, behind the inner columns.
    const along = Math.round((west - east - 2) / 1.2), piece = (west - east - 2) / along
    for (let k = 0; k < along; k++) {
      sheet(g, tactileLine(), east + 1 + (k + .5) * piece, deck + .0095, s * 6.55, piece - .002, .3, 0, -Math.PI / 2)
    }
    // Discs over the edge mark where the trains stop.
    for (const x of s < 0 ? [12.4, -46] : [-12.4, 31.8]) {
      const disc = group(g, x, deck + 2.68, s * 4)
      rod(disc, frame, -.025, 0, 0, .025, 0, 0, .25, 24)
      for (const e of [-1, 1]) {
        const face = new Mesh(once('sobu/disc', () => new CircleGeometry(.235, 24)), stopMark())
        face.position.x = e * .029
        face.rotation.y = e * Math.PI / 2
        disc.add(face)
      }
      const high = roofY(4, s) - deck - 2.68
      rod(disc, frame, 0, .24, 0, 0, high, 0, .018, 6)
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

  // Platform 6, as on the plan of the station: toilets with a map and the ways out
  // between them, and a door for the staff beside the shops
  for (const [x, women] of [[13.6, false], [6.8, true]] as const) {
    slab(g, paint(women ? 0xc4212d : 0x1c56a8, .42, .05), x, deck + 1.32, narrow - .05, 2.42, 2.76, .2, .02)
    sheet(g, restroom(women), x, deck + 1.3, narrow - .153, 2.28, 2.6, Math.PI)
  }
  for (const [x, w, art] of [[11.44, 1.36, stationPlan()], [10.3, .8, waysOut()]] as const) {
    box(g, frame, x, deck + 1.55, narrow - .03, w + .08, 1.18, .06)
    sheet(g, art, x, deck + 1.55, narrow - .064, w, 1.1, Math.PI)
  }
  box(g, frame, 9.1, deck + 1.52, narrow - .03, .5, .34, .06)
  for (const [x, color] of [[9.21, 0x1c56a8], [8.99, 0xc4212d]] as const) box(g, paint(color, .4, .05), x, deck + 1.52, narrow - .062, .2, .26, .008)
  box(g, steel, 4.75, deck + 1.05, narrow - .015, 1, 2.1, .05)
  box(g, paint(0xb9bcba, .4, .45), 4.75, deck + 1.03, narrow - .045, .86, 2, .02)
  rod(g, steel, 5.06, deck + .96, narrow - .09, 5.06, deck + 1.12, narrow - .09, .013, 8)
  for (const y of [.98, 1.1]) rod(g, steel, 5.06, deck + y, narrow - .05, 5.06, deck + y, narrow - .09, .01, 6)
  hang(g, 1, 15.9, 8.3, 1.1, .45, restroomSign(true), restroomSign(false), Math.PI, deck + 2.62)
  // Stairs down to the gate in the west, shut like the others
  for (const [s, x] of [[1, 24.125], [-1, 29.875]] as const) {
    box(g, frame, x, deck + 1.3, s * (narrow - .1), 4.5, 2.62, .2)
    sheet(g, once('sobu/shut2', () => shutter('電気街口', 'Electric Town Gate')), x, deck + 1.28, s * (narrow - .206), 4.3, 2.5, s > 0 ? Math.PI : 0)
  }
  // A milk stand on either platform
  for (const [s, x, wide] of stands) {
    const u = narrow + 1.72, turn = s > 0 ? Math.PI : 0
    // Each group goes as a whole in 2126.
    const counter = group(g, x, deck, s * (u - 1.7))
    box(counter, paint(0x1d5b9c, .5, .06), 0, .5, 0, wide, 1, .1)
    sheet(counter, milkCase(), 0, .55, -s * .056, wide - .16, .84, turn)
    box(g, milk, x, deck + 1.03, s * (u - 1.62), wide + .1, .06, .5)
    box(g, frame, x, deck + 2.62, s * (u - 1.62), wide + .1, .82, .22)
    sheet(g, milkStand(), x, deck + 2.62, s * (u - 1.735), wide, .76, turn)
    for (const e of [-1, 1]) {
      box(g, wall, x + e * (wide / 2 + .02), deck + 1.5, s * (u - .84), .08, 3, 1.76)
      sheet(g, shelves(), x + e * wide / 4, deck + 1.72, s * (u - .03), wide / 2 - .04, 1.5, turn)
    }
    box(g, wall, x, deck + 3.02, s * (u - .84), wide + .12, .06, 1.8)
    box(g, wall, x, deck + 1.5, s * (u + .03), wide + .12, 3, .06)
    box(g, tube, x, deck + 2.94, s * (u - .8), wide - .8, .03, .06)
    // A banner hangs from the fascia.
    const banner = group(g, x - wide / 2 + .34, deck + 2.21, s * (u - 1.7))
    for (const e of [-1, 1]) sheet(banner, milkBanner(), 0, -.4, s * e * .003, .3, .8, e * s > 0 ? 0 : Math.PI)
    for (let i = 0; i * .33 < wide - 1; i++) {
      const at = x - wide / 2 + .5 + i * .33, z = s * (u - 1.6 + (i % 2) * .1)
      rod(g, i % 3 ? milk : paint(0xb98550, .3), at, deck + 1.06, z, at, deck + 1.2, z, .03, 10)
    }
    stand(x, s * (u - .85), wide + .2, 2.1, 3)
  }
  // An advertisement in a lit case hangs in the hall of platform 6.
  {
    const ad = group(g, -17.6, deck + 2.94, 11.8, Math.PI / 2)
    slab(ad, frame, 0, 0, 0, .8, 1.06, .14, .015)
    for (const e of [-1, 1]) sheet(ad, prints[0], 0, 0, e * .074, .72, .99, e < 0 ? Math.PI : 0)
    strap(ad, .8, 1.06, roofY(11.8, 1) - .1 - deck - 2.94)
  }

  // Platform 5: shop, lift, lockers and a second way down that is closed.
  {
    const {x, wide, deep: deepness} = store, u = narrow + deepness + .02, rear = halls[-1].depth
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
    stand(x, -(u - deepness / 2), wide, deepness, 3.1)
    const shut = once('sobu/shut', () => shutter('昭和通り口', 'Shōwa-dōri Gate'))
    box(g, frame, -39.6, deck + 1.3, -(rear - .1), 4.5, 2.62, .2)
    sheet(g, shut, -39.6, deck + 1.28, -(rear - .206), 4.3, 2.5, 0)
    box(g, steel, -50, deck + .99, -(rear - .28), 4.2, 1.96, .54)
    sheet(g, lockers(), -50, deck + 1, -(rear - .556), 4.12, 1.86, 0)
    stand(-50, -(rear - .28), 4.2, .54, 2)
    // Free-standing lift shaft
    const lx = -34.6, lu = 14.9, half = 1.25, high = 3.5
    box(g, paint(0xaebcc2, .3, .3), lx, deck + high / 2, -lu, 2 * half - .1, high, 2 * half - .1)
    for (const ex of [-1, 1]) for (const eu of [-1, 1]) box(g, steel, lx + ex * half, deck + high / 2, -(lu + eu * half), .12, high, .12)
    for (const y of [.12, 1.2, 2.4, high]) box(g, steel, lx, deck + y, -lu, 2 * half + .08, .09, 2 * half + .08)
    box(g, frame, lx, deck + 1.36, -(lu - half - .02), 1.94, 2.72, .1)
    sheet(g, liftDoors(), lx, deck + 1.35, -(lu - half - .076), 1.76, 2.64, 0)
    stand(lx, -lu, 2 * half + .1, 2 * half + .1, high)
  }

  // Rooms behind the halls: everything beyond them is shut for the works as well.
  const shut = once('sobu/shut', () => shutter('昭和通り口', 'Shōwa-dōri Gate'))
  const other = once('sobu/shut2', () => shutter('電気街口', 'Electric Town Gate'))
  for (const wing of wings) {
    const {side: s, x: [x1, x2], shut: u} = wing, x = (x1 + x2) / 2
    const from = halls[s].depth
    box(g, frame, x, deck + 1.3, s * (u - .1), 4.5, 2.62, .2)
    sheet(g, s < 0 ? shut : other, x, deck + 1.28, s * (u - .206), 4.3, 2.5, face(s))
    // The columns of the back wall stand free in the opening.
    for (let at = x1; at <= x2; at += bay) stand(at, s * (from - .08), .26, .2, 3)
    if (s > 0) continue
    for (const [i, at] of [-11.4, -12.9, -26.2].entries()) furnish(g, at, s * (u - .62), o => machine(o, art, 0, -1, i % 2 === 0))
    for (const [i, [at, turn]] of ([[22.4, 1], [25.2, 1], [30.6, 1], [22.4, -1], [25.2, -1], [30.6, -1]] as const).entries()) {
      const wallX = turn > 0 ? x1 : x2
      box(g, steel, wallX + turn * .03, deck + 1.45, s * at, .05, 1.38, 1.02)
      sheet(g, prints[i % prints.length], wallX + turn * .058, deck + 1.45, s * at, .94, 1.29, turn * Math.PI / 2)
    }
    for (const at of [-14.6, -23.4]) furnish(g, at, s * 27, o => seating(o, 0, 5, seat))
  }
  // Railings and parapets around the openings
  for (const {side: s, x: [a, b], u: [u1, u2]} of openings) {
    stand((a + b) / 2, s * (u1 - .04), b - a, .1, 1.1)
    stand((a + b) / 2, s * (u2 + .06), b - a, .14, 1.1)
  }
}
