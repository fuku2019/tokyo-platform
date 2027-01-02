import { ExtrudeGeometry, Mesh, Shape, ShapeGeometry, Vector2, type Group, type Material } from 'three'
import { haunch } from './pier'
import { arrivals, besideCorridors, climb, hallDepth, hallLines, isFree, mezzanines, oblique, shellLines, type Side, sobu, wallDepth, wingAt } from './layout'
import { ball, box, label, once, paint, rod, slab } from './parts'
import { columnBand, columnStop, panelling } from './sobuArt'
import { curb } from './sobuGates'
import { group, rect, sheet } from './stationArt'
import { concrete, paving } from './surface'

// Platforms 5 and 6: an open strip along the tracks below the main roof and behind it
// halls of changing depth, in which the stairs come up. Distances u are measured from
// halfway between the tracks, s is the side of the line.
const {deck, edge, lane, west, east, narrow, wings, shell: hall} = sobu
export const bay = 5.75
export const row = lane - .32
export const first = 5.7
export const lintel = 3.12
// Shops behind the walls of platform 5: [west, east]
export const shops = {milk: [11.35, 7.15], green: [23.2, 18.3]} as const
// The concourse of platform 5 and the passage behind platform 6
export const [concourse, passage] = wings
// Ceiling of the passage
export const low = deck + 2.75
// The ways to the western gate are shut: that to its stairs on platform 5 and a door of
// the building beside platform 6. [west, east]
export const gate = [32.6, 30.2] as const
export const door = [22.5, 20.3] as const
// Where the escalators of platform 3/4 arrive at the far end of the concourse
export const gateway = [-14.1, -17.46] as const
// Behind the shop in its corner the concourse is narrower.
export const recess = 35.4
export const inner = -24.75
// The walls of the stairs stand inside these openings.
const openings = arrivals.map(w => ({side: w.side, x: w.x, u: [w.u[0] - .12, w.u[1] + .12]}))
// Girders stop short of the whole flight, down to where it turns off the corridor.
const flights = arrivals.map(w => ({side: w.side, x: [w.x[0] - .3, w.island.x + climb.turn + .1], u: [w.u[0] - .3, w.u[1] + .3]}))
// Shafts of the escalators to the ground floor, which begin near the eastern end
export const sinks = [{side: -1, x: [east, -67], u: [12.6, 15.8]}, {side: 1, x: [east, -64.3], u: [12.4, 15.6]}] as const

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
const dark = paint(0x3c4242, .74, .3)
const frame = paint(0x23282a, .5, .3)
const milk = paint(0xe0e3dd, .53, .02)
const tube = paint(0xe6fcff, .29, .07, 6.7)
const pipe = paint(0xb9b7a9, .5, .2)
const wired = paint(0xc4d4d6, .2, .1, .25)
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

// The roof over the tracks falls behind its ridge. In front of the stairs it reaches
// as far as a second line of columns, `eaves`. There the roofs of the halls begin,
// one step higher: a gable on platform 5 and a barrel vault on platform 6. The
// concourse behind platform 5 rises by another step.
const ridge = 7.2, hip = 17.4, crest = 15, far = 24.7
const main = (u: number) => u < ridge ? 11.62 + (u - 2.8) * .2 : 12.5 - (u - ridge) * .14
const valley = main(narrow)
export const eaves = 14
export const vault = {west: -1.75, east: -36.25, from: eaves, to: 22.6, middle: 18.3, half: 4.6, spring: 3, rise: 1.5}
export const vaulted = (s: Side, x: number) => s > 0 && x < vault.west && x > vault.east
const stepped = (s: Side, x: number) => s > 0 ? vaulted(s, x) : x < 4 && x > -36.25
const arched = (u: number) => deck + vault.spring + vault.rise * (1 - Math.min(1.12, Math.abs(u - vault.middle) / vault.half) ** 2.4)
export const roofY = (u: number, s: Side, x = west) => {
  const step = stepped(s, x)
  if (u < (step ? eaves : narrow)) return main(u)
  if (s > 0) return step ? arched(u) : main(u)
  if (!step) return valley + (Math.min(u, crest) - narrow) * .17 - Math.max(0, u - crest) * .1
  return deck + (u > far ? 5 - (u - far) * .085 : u < hip ? 4.65 - (hip - u) * .16 : 4.65 - (u - hip) * .165)
}
// Distances at which its slope changes between two others
const breaks = (s: Side, x: number, a: number, b: number) => {
  const marks = vaulted(s, x) ? Array.from({length: 13}, (_, i) => vault.from + (vault.to + .15 - vault.from) * i / 12)
    : s > 0 ? [] : stepped(s, x) ? [eaves, hip] : [crest]
  return [a, ...marks.filter(u => u > a + .05 && u < b - .05), b]
}

// Corrugated sheets between two distances from the line. Texture coordinates in
// metres keep the ribs the same width on every piece.
type Spot = readonly [x: number, u: number]
// The part of an outline between two distances
function clip(outline: Spot[], a: number, b: number) {
  const cut = (spots: Spot[], limit: number, keep: 1 | -1) => spots.flatMap((p, i) => {
    const q = spots[(i + 1) % spots.length], inside = (p[1] - limit) * keep >= 0, next = (q[1] - limit) * keep >= 0
    const t = (limit - p[1]) / (q[1] - p[1])
    return [...inside ? [p] : [], ...inside === next ? [] : [[p[0] + (q[0] - p[0]) * t, limit] as Spot]]
  })
  return cut(cut(outline, a, 1), b, -1)
}
// A plate with any outline, level or following a slope
function plate(part: Group, mat: Material, s: Side, outline: Spot[], thick: number, height: (u: number) => number) {
  const cx = outline.reduce((n, [x]) => n + x, 0) / outline.length, cu = outline.reduce((n, [, u]) => n + u, 0) / outline.length
  const shape = new Shape(outline.map(([x, u]) => new Vector2(x - cx, -s * (u - cu))))
  const g = new ExtrudeGeometry(shape, {depth: thick, bevelEnabled: false}), p = g.attributes.position, uv = g.attributes.uv
  const base = height(cu)
  for (let i = 0; i < p.count; i++) {
    const u = cu - s * p.getY(i)
    uv.setXY(i, (cx + p.getX(i)) / 4.4, u / 5.75)
    p.setZ(i, p.getZ(i) + height(u) - base)
  }
  g.computeVertexNormals()
  const m = new Mesh(g, mat)
  m.rotation.x = -Math.PI / 2
  m.position.set(cx, base, s * cu)
  part.add(m)
  return m
}
function sheeting(part: Group, s: Side, x: number, a: number, b: number) {
  return plate(part, sheets(), s, [[-bay / 2, a], [bay / 2, a], [bay / 2, b], [-bay / 2, b]], .05,
    u => roofY(Math.max(a + .001, Math.min(b - .001, u)), s, x) + .015)
}

// Corrugated sheets of the roofs, painted in a light colour
const sheets = () => once('sobu/sheets', () => {
  const m = concrete('corrugated_iron', 0xe2dabc, .8, .72)
  m.metalness = .06
  return m
})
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

// Riveted columns, where the panoramas show them. Both platforms have a line of them
// beside the tracks and in the east a second one. A third line before the stairs carries
// the eaves. Thinner round columns stand behind it and in the concourse.
const beside = [36.6, 27.4, 16.2, 10.2, -1.5, -13.9, -24.4, -34.2, -44.9, -55, -65.7]
const second = (x: number) => x < -34
export const inHall = {[-1]: [-1.5, -7.9, -14.1, -20.1, -24.4, -28.2, -34.2], 1: [-13.9, -23.4, -34.2]} as Record<Side, number[]>
export const round = [[-1.6, 19.5], [-14.2, 19.5], [-33, 19.5], [-41.9, 16.1], [-18.2, 27.2], [-24.2, 27.2], [-18.2, 34.8]] as const
// One of the second line is cased by a pillar that stands further back.
export const cased = {x: -55, u: 10.75}
// All of them between two places: [x, distance from the line]
export const riveted = (s: Side, from = east, to = west): Spot[] => [
  ...beside.flatMap((x): Spot[] => second(x) ? [[x, first], [x, s < 0 && x === cased.x ? cased.u : row]] : [[x, first]]),
  ...inHall[s].map((x): Spot => [x, eaves]),
].filter(([x]) => x >= from && x < to)
function columns(part: Group, s: Side, x0: number) {
  for (const [place, u] of riveted(s, x0 - bay / 2, x0 + bay / 2)) {
    const x = place - x0
    const top = roofY(u - .01, s, x0), d = u === first ? -1 : 1, deep = u > row + .1, foot = Math.min(deck + 2.72, top - 1.06)
    // Curved brackets towards both sides.
    for (const t of [d, -d]) for (let k = 0; k < 4; k++) {
      const long = t === d && !deep ? 2.1 : 1.1
      const at = (q: number) => [u + t * long * (1 - Math.cos(q * Math.PI / 2)), foot + .78 * Math.sin(q * Math.PI / 2)]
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
    if (!deep) box(part, columnBand(), x, deck + 2.32, s * u, .3, .32, .3)
    // Knee braces to the girder that runs along the platform
    const girderFoot = top - (deep ? .78 : .55)
    for (const t of [-1, 1]) {
      if (t < 0 && x0 - bay < east) continue
      haunch(part, cream, web, 'z', s * u, x + t * .13, x + t * (deep ? .9 : 1.5), deck + (deep ? 1.9 : 2.62), girderFoot + .03, .18, .1).forEach(dressing)
    }
    if (deep) continue
    // The plate of the stop button sticks out beside the band.
    const out = d * s, at = s * u + out * .25
    dressing(box(part, milk, x, deck + 2.32, at, .012, .3, .21))
    for (const e of [-1, 1]) dressing(sheet(part, columnStop(), x + e * .011, deck + 2.32, at, .19, .28, e * Math.PI / 2))
    dressing(slab(part, yellowCase, x, deck + 1.3, s * u - out * .19, .24, .34, .11, .015))
    dressing(rod(part, paint(0xc4161c, .4, .1), x, deck + 1.3, s * u - out * .24, x, deck + 1.3, s * u - out * .262, .05, 14))
    dressing(rod(part, frame, x, deck + 1.47, s * u - out * .152, x, deck + 2.2, s * u - out * .152, .016, 6))
  }
}

function lampRow(part: Group, s: Side, u: number, lit: boolean, x = west) {
  const roof = roofY(u, s, x), y = Math.min(deck + (u > far ? 3.9 : 3.32), roof - .28)
  box(part, web, 0, y, s * u, 2.7, .09, .13)
  for (const e of [-1, 1]) rod(part, dark, e * 1.05, y + .02, s * u, e * 1.05, roof - .05, s * u, .012)
  rod(part, lit ? tube : milk, -1.28, y - .07, s * u, 1.28, y - .07, s * u, .022, 8)
}

// The strip along the tracks, the same in every bay of the station.
export function stripBay(part: Group, s: Side, i: number, x0: number) {
  const x = -bay / 2
  box(part, shade, 0, deck - .16, s * (edge + lane) / 2, bay, .3, lane - edge).name = 'slab'
  const eave = hallDepth(s, x0) > narrow ? narrow : narrow + .4
  sheeting(part, s, x0, 2.8, ridge).name = 'roof'
  sheeting(part, s, x0, ridge, narrow).name = 'roof'
  if (eave > narrow) box(part, web, 0, valley + .02, s * (narrow + .2), bay, .06, .42).name = 'roof'
  const step = stepped(s, x0), rows = second(x0 - bay / 2) ? [first, row] : [first]
  for (const u of [3.1, 5, ridge, 8.6]) box(part, web, 0, roofY(u, s) - .06, s * u, bay, .12, .07).name = 'roof'
  box(part, cream, 0, roofY(2.8, s) - .02, s * 2.8, bay, .26, .05).name = 'roof'
  // Riveted girders over the rows of columns and a gutter in the valley.
  for (const u of rows) {
    box(part, web, 0, roofY(u, s) - .42, s * u, bay, .24, .04)
    for (const y of [.3, .54]) box(part, cream, 0, roofY(u, s) - y, s * u, bay, .03, .16)
    for (let k = 0; k < 12; k++) for (const y of [.36, .48]) {
      const at = (k - 5.5) * bay / 12
      rod(part, cream, at, roofY(u, s) - y, s * u - s * .02, at, roofY(u, s) - y, s * u - s * .032, .014, 5)
    }
  }
  if (!step) box(part, steel, 0, valley - .1, s * narrow, bay, .16, .2)
  chord(part, cream, x, s, 2.8, roofY(2.8, s) - .14, ridge, roofY(ridge, s) - .16)
  chord(part, cream, x, s, ridge, roofY(ridge, s) - .16, narrow, valley - .16)
  // Struts from the column to the rafters
  for (const [at, u] of riveted(s, x0 - bay / 2, x0 + bay / 2)) if (u === first) {
    for (const end of [3.5, 8.2]) chord(part, web, at - x0, s, first, deck + 3.3, end, roofY(end, s) - .2, .07, .07)
  }
  columns(part, s, x0)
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
    for (const t of [-1, 1]) box(part, web, 0, y, s * (u + t * .17), bay, .07, .02)
    for (let k = 0; k < 16; k++) box(part, web, (k - 7.5) * bay / 16, y - .01, s * u, .03, .025, .34)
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


// A wall between two places, seen from the left of the way from the first to the
// second. It reaches up to the roof. Holes are [from, to, low, high] along it.
type Hole = readonly [from: number, to: number, low: number, high: number]
type Finish = {holes?: Hole[], low?: number, inside?: boolean, outside?: boolean, face?: () => Material}
function partition(part: Group, [x1, z1]: Spot, [x2, z2]: Spot, roof: (x: number, z: number) => number,
    {holes = [], low = deck - .3, inside = true, outside = true, face = panelling}: Finish = {}) {
  const long = Math.hypot(x2 - x1, z2 - z1), at = group(part, (x1 + x2) / 2, deck, (z1 + z2) / 2, Math.atan2(z1 - z2, x2 - x1))
  const top = (d: number) => roof(x1 + (x2 - x1) * d / long, z1 + (z2 - z1) * d / long)
  const tiles = Math.max(1, Math.round(long / 2.7)), tile = long / tiles
  const marks = [...Array.from({length: tiles + 1}, (_, i) => i * tile), ...holes.flatMap(([a, b]) => [a, b])]
    .map(d => Math.max(0, Math.min(long, d))).sort((a, b) => a - b).filter((d, i, all) => !i || d - all[i - 1] > .01)
  const head = Math.max(...marks.map(top)) - deck
  for (let i = 1; i < marks.length; i++) {
    const [a, b] = [marks[i - 1], marks[i]], middle = (a + b) / 2, first = Math.floor(middle / tile) * tile
    let from = low
    const gaps = holes.filter(h => middle > h[0] && middle < h[1]).sort((p, q) => p[2] - q[2])
    for (const [stop, start] of [...gaps.map(h => [h[2], h[3]]), [Infinity, 0]]) {
      const ends = [0, .25, .5, .75, 1].map(t => a + (b - a) * t).map(d => [d, Math.min(stop - .006, top(d))])
      if (Math.max(...ends.map(([, y]) => y)) - from > .02) {
        const shape = new Shape([[a, from], [b, from], ...ends.reverse()].map(([d, y]) => new Vector2(d - long / 2, y - deck)))
        const solid = new Mesh(new ExtrudeGeometry(shape, {depth: .13, bevelEnabled: false}), wall)
        solid.position.z = -.135
        at.add(solid)
        if (inside) {
          const g = new ShapeGeometry(shape), p = g.attributes.position, uv = g.attributes.uv
          for (let k = 0; k < uv.count; k++) uv.setXY(k, Math.max(0, Math.min(1, (p.getX(k) + long / 2 - first) / tile)), Math.max(0, Math.min(1, p.getY(k) / head)))
          // Just in front of the ends of other walls that meet this one
          const sheet = new Mesh(g, face())
          sheet.position.z = .004
          at.add(sheet)
        }
        if (outside && from < deck) {
          // The sheets hang down below the floor, but not into the corridors that pass there.
          // Where one stands free, the roof over its stairs goes on beyond the head.
          const over = mezzanines.flatMap(m => {
            const {island, z} = m, reach = z.map(at => isFree(m, at) ? 4.2 : .3)
            // The part of the wall, from 0 to 1, that lies above the corridor
            let [p, q] = [0, 1]
            for (const [from, by, low, high] of [
              [part.position.x + x1, x2 - x1, island.x - climb.half - .3, island.x + climb.half + .3],
              [sobu.z + z1, z2 - z1, z[0] - reach[0], z[1] + reach[1]],
            ]) {
              const [c, d] = Math.abs(by) < .01 ? from > low && from < high ? [0, 1] : [1, 0] : [(low - from) / by, (high - from) / by].sort((u, v) => u - v)
              p = Math.max(p, c)
              q = Math.min(q, d)
            }
            // How far beyond the head of a flight
            const past = Math.max(0, z[0] - sobu.z - Math.max(z1, z2), sobu.z + Math.min(z1, z2) - z[1])
            return q > p ? [[p * long, q * long, past > .3 ? Math.max(-1.35, climb.roof + .22 - .58 * past - deck) : -.3]] : []
          })
          const cuts = [a, ...over.flatMap(([p, q]) => [p, q]).filter(d => d > a + .01 && d < b - .01), b].sort((p, q) => p - q)
          for (let k = 1; k < cuts.length; k++) {
            const [p, q] = [cuts[k - 1], cuts[k]], low = over.find(([c, d]) => (p + q) / 2 > c && (p + q) / 2 < d)?.[2] ?? -1.35
            box(at, cladding(), (p + q) / 2 - long / 2, (low + 1.15) / 2, -.175, q - p, 1.15 - low, .07)
          }
        }
      }
      from = start
    }
  }
  return at
}
// Runs along the line have the platform on the right side for either of them.
const facing = (s: Side, a: Spot, b: Spot): [Spot, Spot] => {
  const ends = [a, b].map(([x, u]) => [x, s * u] as Spot).sort((p, q) => s * (q[0] - p[0]))
  return [ends[0], ends[1]]
}
// Across the line, seen from the west (1) or the east (-1)
const across = (x: number, turn: number, z1: number, z2: number): [Spot, Spot] =>
  [[x, turn > 0 ? Math.max(z1, z2) : Math.min(z1, z2)], [x, turn > 0 ? Math.min(z1, z2) : Math.max(z1, z2)]]
// Where neighbouring bays differ in depth: [side, x, from, to, seen from]
const crossings: readonly [Side, number, number, number, 1 | -1][] = [
  [-1, 32.75, 9.6, narrow, 1], [-1, 21.25, 14, 17.05, -1], [-1, 15.5, 9.6, 11.2, -1], [-1, 4, 13.9, far, -1],
  [-1, east, narrow, 19.3, 1],
  [1, 21.25, 9.3, narrow, 1], [1, 15.5, narrow, 14, -1], [1, -1.75, 9.3, 22.6, -1], [1, -36.25, 16.5, 22.6, 1], [1, east, narrow, 16.5, 1],
]

const gables: readonly [Side, number, number, number][] = [[1, vault.east, vault.from, 16.6], [-1, -36.25, narrow, far], [-1, 4, narrow, 14]]

const beams = paint(0xbcae90, .6, .2)
const soffit = paint(0xcfccc0, .8, .04)
const boards = paint(0xddd6bd, .62, .03)
const ivory = paint(0xdcd8c8, .55, .12)
const column = paint(0xdcdcd4, .48, .14)

// Floor and slab of a stretch, with the openings over the stairs left out
function flooring(part: Group, s: Side, x0: number, x1: number, x2: number, from: number, to: number, floor: Material | null) {
  const name = (o: {name: string}, kind: string) => { o.name = 'rear ' + kind }
  const mine = [...openings, ...sinks].filter(w => w.side === s)
  const cuts = [x1, ...mine.flatMap(w => w.x).filter(x => x > x1 + .01 && x < x2 - .01), x2].sort((p, q) => p - q)
  for (let i = 1; i < cuts.length; i++) {
    const [p, q] = [cuts[i - 1], cuts[i]], middle = (p + q) / 2
    let at = from
    for (const [u1, u2] of [...mine.filter(w => middle > w.x[0] && middle < w.x[1]).map(w => w.u), [to, to]]) {
      if (u1 > at + .01) {
        name(box(part, soffit, middle - x0, deck - .16, s * (at + u1) / 2, q - p, .3, u1 - at), 'slab')
        if (floor) name(paving(part, floor, middle - x0, s * (at + u1) / 2, q - p, u1 - at, 3.54, deck), 'floor')
      }
      at = u2
    }
  }
}

// Joists below the floor and a frame around the openings
function joists(part: Group, s: Side, x0: number, from: number, to: number) {
  const name = (o: {name: string}) => { o.name = 'rear joist' }
  for (const at of [-bay / 2 + .1, 0]) {
    const x = x0 + at, gap = [...openings, ...sinks].find(w => w.side === s && x > w.x[0] - .2 && x < w.x[1] + .2)
    for (const [u1, u2] of gap && gap.u[0] < to && gap.u[1] > from ? [[from, gap.u[0] - .28], [gap.u[1] + .28, to]] : [[from, to]]) {
      // They rest on the ends of the corridors.
      const over = mezzanines.filter(m => m.side === s && Math.abs(x - m.island.x) < climb.half + .25).map(m => m.z.map(z => s * (z - sobu.z)).sort((a, b) => a - b))
      const pieces = over.reduce((list, [p, q]) => list.flatMap(([a, b]) => [[a, Math.min(b, p)], [Math.max(a, q), b]]), [[u1, u2]])
      for (const [a, b] of pieces) if (b - a > .1) name(box(part, beams, at, 7.4, s * (a + b) / 2, .14, .56, b - a))
    }
  }
  for (const w of [...openings, ...sinks]) {
    if (w.side !== s || w.u[0] > to || w.u[1] < from) continue
    const x1 = Math.max(w.x[0], x0 - bay / 2), x2 = Math.min(w.x[1], x0 + bay / 2)
    if (x2 - x1 < .1) continue
    for (const u of [w.u[0] - .22, w.u[1] + .22]) name(box(part, beams, (x1 + x2) / 2 - x0, 7.44, s * u, x2 - x1, .5, .12))
  }
}

// A plate girder along the line, above the corridors over the platforms
function girder(part: Group, z: number, x1 = -bay / 2, x2 = bay / 2) {
  const name = (o: {name: string}) => { o.name = 'rear girder' }
  const x0 = part.position.x, pieces = besideCorridors(sobu.z + z, x0 + x1, x0 + x2)
  for (const [p, q] of pieces) {
    const x = (p + q) / 2 - x0, w = q - p
    name(box(part, beams, x, 7.32, z, w, .66, .06))
    for (const y of [6.98, 7.66]) name(box(part, beams, x, y, z, w, .05, .34))
  }
  for (let k = 0; k < 4; k++) {
    const at = x0 + (k - 1.5) * bay / 4
    if (pieces.some(([p, q]) => at > p + .02 && at < q - .02)) name(box(part, web, at - x0, 7.32, z, .03, .62, .28))
  }
}

// Everything behind the second row of columns.
export function rearBay(part: Group, s: Side, i: number, x0: number, floor: Material) {
  const a = x0 + bay / 2, b = x0 - bay / 2, [deepWest, deepEast] = [hallDepth(s, a - .01), hallDepth(s, b + .01)]
  const depth = (deepWest + deepEast) / 2, slanted = Math.abs(deepWest - deepEast) > .1
  const close = wallDepth(s, x0), room = Math.abs(close - hallDepth(s, x0)) > .1, deep = depth > narrow + .1
  const wide = s < 0 && !!wingAt(s, x0), curved = vaulted(s, x0), step = stepped(s, x0), eave = eaves
  const name = (o: {name: string}, kind: string) => { o.name = 'rear ' + kind }
  const roof = (_: number, z: number) => roofY(Math.abs(z) - .001, s, x0) + .02
  // Beside the concourse the slanting wall begins within a bay.
  const corner = s < 0 && concourse.x[0] > b && concourse.x[0] < a - .1, reach = corner ? concourse.x[0] - b : bay
  const outline = (from: number, over = 0): Spot[] => [[-bay / 2, from], [bay / 2, from], [bay / 2, Math.max(from, deepWest + over)],
    ...corner ? [[reach - bay / 2, deepWest + over] as Spot] : [], [-bay / 2, Math.max(from, deepEast + over)]]

  if (slanted) {
    name(plate(part, soffit, s, outline(lane), .3, () => deck - .31), 'slab')
    name(plate(part, floor, s, outline(lane), .008, () => deck - .008), 'floor')
  } else flooring(part, s, x0, b, a, lane, depth, floor)
  if (deep) {
    for (const u of [11.6, ...depth > 16 ? [sobu.z - hallLines[2]] : [], ...slanted ? [] : [s > 0 && depth > 20 ? depth + .1 : depth - .25]]) {
      // Under a slanting wall they end early.
      const [d1, d2] = [deepEast, deepWest].map(d => d - u - .1), t = d1 / (d1 - d2)
      if (d1 < 0 && d2 < 0) continue
      const pit = sinks.find(k => k.side === s && u > k.u[0] - .2 && u < k.u[1] + .2 && k.x[1] > b)
      let x1 = pit ? pit.x[1] + .3 - x0 : d1 < 0 ? -bay / 2 + reach * t : -bay / 2
      const x2 = d2 < 0 ? -bay / 2 + reach * t : bay / 2
      for (const w of flights.filter(w => w.side === s && u > w.u[0] && u < w.u[1]).sort((p, q) => p.x[0] - q.x[0])) {
        const [w1, w2] = w.x.map(x => x - x0)
        if (w1 > x2 || w2 < x1) continue
        if (w1 > x1 + .1) girder(part, s * u, x1, w1)
        x1 = w2
      }
      if (x2 > x1 + .1) girder(part, s * u, x1, x2)
    }
    joists(part, s, x0, lane - .1, Math.min(deepWest, deepEast))
  }

  // Roof, with beams along it
  if (deep) {
    const from = narrow, over = wide ? 0 : .35, last = Math.max(deepWest, deepEast) + over
    const bands = breaks(s, x0, from, last)
    for (let k = 1; k < bands.length; k++) {
      const [u1, u2] = [bands[k - 1], bands[k]], piece = clip(outline(from, over), u1, u2)
      if (piece.length < 3) continue
      // Boards line the vault. In every other bay its crown is left open.
      const arch = curved && u1 > eave - .01, planked = arch && !(Math.abs((u1 + u2) / 2 - vault.middle) < 1.4 && i % 2)
      const y = (u: number) => roofY(Math.max(u1 + .001, Math.min(u2 - .001, u, last - over)), s, x0) + (planked || !arch ? .015 : .085)
      name(plate(part, planked ? boards : sheets(), s, piece, planked ? .09 : .05, y), 'roof')
      if (room) continue
      const n = arch ? 1 : Math.max(1, Math.round((u2 - u1) / 1.5))
      for (let t = 0; t < n; t++) {
        const u = u1 + (u2 - u1) * t / n, [d1, d2] = [deepEast, deepWest].map(d => d - u), q = d1 / (d1 - d2)
        if (d1 < .1 && d2 < .1) continue
        const x1 = d1 < 0 ? -bay / 2 + reach * q : -bay / 2, x2 = d2 < 0 ? -bay / 2 + reach * q : bay / 2
        name(box(part, arch ? ivory : web, (x1 + x2) / 2, roofY(u + .001, s, x0) - (arch ? .03 : .06), s * u, x2 - x1, arch ? .06 : .12, .07), 'roof')
      }
    }
    if (!room) {
      const x = -bay / 2, ends = breaks(s, x0, narrow, curved ? eave + .06 : deepEast).slice(0, curved ? 2 : undefined)
      if (curved) {
        // Ribs bend down into the posts of the wall.
        for (const at of [x, 0]) {
          const spots = Array.from({length: 25}, (_, k) => vault.from + .116 + (vault.to - .14 - vault.from) * k / 24)
          const rib = new Shape([...spots.map(u => [u, arched(u) - .02]), ...spots.reverse().map(u => [u, arched(u) - .2 - .5 * Math.max(0, (Math.abs(u - vault.middle) - 3.6) / 1.5) ** 2])]
            .map(([u, y]) => new Vector2(-s * u, y)))
          const m = new Mesh(new ExtrudeGeometry(rib, {depth: .14, bevelEnabled: false}), ivory)
          m.rotation.y = Math.PI / 2
          const holder = group(part, at - .07, 0, 0)
          holder.add(m)
          holder.position.y = deck + 3
          m.position.y = -deck - 3
          holder.position.z = s * vault.middle
          m.position.z = -s * vault.middle
        }
      }
      for (let k = 1; k < ends.length; k++) {
        chord(part, cream, x, s, ends[k - 1], roofY(ends[k - 1] + .001, s, x0) - .2, ends[k], roofY(ends[k] - .001, s, x0) - .2, .22, .16)
      }
      // Flat bars brace the beams against each other.
      if (!curved && !slanted) for (let u = step ? eave : narrow; u < depth - 2; u += 5.8) {
        const end = Math.min(depth, u + 5.8), y1 = roofY(u + .001, s, x0) - .15, y2 = roofY(end - .001, s, x0) - .15
        for (const t of [-1, 1]) dressing(rod(part, web, t * bay / 2, y1, s * u, -t * bay / 2, y2, s * end, .022, 5))
      }
      for (const u of s < 0 ? [12.2, 17.3, 21.4] : curved ? [12.1, 18.3] : [13.4]) {
        if (u < Math.min(deepWest, deepEast) - .6) lampRow(part, s, u, (i + Math.round(u)) % 6 !== 1, x0)
      }
      for (const [u, y, r] of step ? [[eave - 2.6, 3.24, .09], [eave - .7, 2.98, .11], [eave - .42, 2.94, .05]] : s < 0 ? [[11.9, 3.62, .09], [14.3, 3.7, .065]] : [[10.9, 3.5, .09]]) {
        if (u > Math.min(deepWest, deepEast) - .3) continue
        dressing(rod(part, pale, -bay / 2, deck + y, s * u, bay / 2, deck + y, s * u, r, 10))
        for (const e of [-1.6, 2.3]) dressing(rod(part, dark, e, deck + y, s * u, e, roofY(u, s, x0) - .05, s * u, .012, 4))
      }
      if (s < 0) posts(part, x0, Math.min(deepWest, deepEast))
    }
    // The step at the eaves: a girder on the columns and above it the upright sheets
    // below the higher roof
    if (step) {
      const [d1, d2] = [deepEast, deepWest].map(d => d - eave), cut = -bay / 2 + bay * d1 / (d1 - d2)
      const x1 = d1 < 0 ? cut : -bay / 2, x2 = d2 < 0 ? cut : bay / 2, x = (x1 + x2) / 2, w = x2 - x1
      const low = main(eave), high = roofY(eave + .001, s, x0), z = s * eave
      box(part, web, x, low - .44, z, w, .5, .04)
      for (const y of [.18, .7]) box(part, cream, x, low - y, z, w, .035, .2)
      for (let k = 0; k < 9; k++) for (const e of [-1, 1]) for (const y of [.25, .63]) {
        rod(part, cream, x1 + (k + .5) * w / 9, low - y, z + e * .02, x1 + (k + .5) * w / 9, low - y, z + e * .032, .014, 5)
      }
      name(box(part, s < 0 ? cladding() : ivory, x, (Math.min(low, high) + Math.max(low, high)) / 2 + .02, z + s * .02, w, Math.abs(high - low) + .2, .05), 'roof')
      if (s < 0) for (const t of [x1 + .06, x, x2 - .06]) box(part, cream, t, (low + high) / 2, z - s * .05, .1, high - low, .1)
    }
  }

  // Back wall. Rooms behind it have one of their own further out.
  const spot = (x: number, u: number): Spot => [x, u]
  if (room) {
    partition(part, ...facing(s, spot(-bay / 2, deepEast), spot(bay / 2, deepWest)), roof, {inside: false})
    // Openings for shops and doors. The wall of the office gives way to machines.
    const [[, [q]], [[p]]] = [oblique[1], oblique[1]], none = 99
    const gaps: readonly (readonly [number, number, number, number])[] = s > 0 ? [[...door, deck, deck + 3.24]]
      : [...[...Object.values(shops), gate].map(([x1, x2]) => [x1, x2, deck, deck + lintel] as const), [q, p, -none, none]]
    const holes: Hole[] = gaps.flatMap(([x1, x2, low, high]) => {
      const [from, to] = [Math.max(b, x2), Math.min(a, x1)]
      return to < from + .05 ? [] : [s < 0 ? [from - b, to - b, low, high] : [a - to, a - from, low, high]]
    })
    partition(part, ...facing(s, spot(-bay / 2, close), spot(bay / 2, close)), roof, {holes, low: deck, outside: false})
  } else if (!wide) {
    // The passage leaves platform 6 through the wall.
    const [from, to] = passage.x, hole: Hole[] = s > 0 && from < a && to > b ? [[Math.max(0, a - to), Math.min(bay, a - from), deck, low]] : []
    partition(part, ...facing(s, spot(-bay / 2, deepEast), spot(reach - bay / 2, deepWest)), roof, {holes: hole, outside: deepWest < 20 || !curved})
  } else wideBay(part, x0, floor)
  for (const [side, x, u1, u2, turn] of crossings) {
    if (side !== s || (turn > 0 ? x < b - .01 || x > a - .1 : x > a + .01 || x < b + .1)) continue
    const under = s > 0 && x === vault.west, [well] = openings.filter(w => w.side === s && w.x[1] === x)
    const holes: Hole[] = under && well ? [[well.u[0] - u1, well.u[1] - u1, deck - 3, 6.9]] : s > 0 && x === 21.25 ? [[0, u2 - u1, deck - 1, deck + 3.24]] : []
    const top = (_: number, z: number) => Math.max(roof(0, z), under ? roofY(Math.abs(z), s, west) : 0)
    partition(part, ...across(x - x0, turn, s * u1, s * u2), top, {holes})
  }
  for (const [[p, u], [q, v]] of oblique.slice(0, 2)) if (s < 0 && p > b - .01 && q < a + .01) {
    partition(part, [p - x0, -u], [q - x0, -v], roof, {low: deck, outside: false})
  }
  // Gables close the steps between roofs of different shape side by side.
  for (const [side, x, from, to] of gables) {
    if (side !== s || Math.abs(x - (x > 0 ? a : b)) > .1) continue
    const next = x + Math.sign(x) * .5, spots = Array.from({length: 25}, (_, k) => from + (to - from) * k / 24)
    const gable = new Shape([...spots.map(u => [u, Math.min(roofY(u, s, next), roofY(u, s, x0)) - .05]), ...spots.reverse().map(u => [u, Math.max(roofY(u, s, next), roofY(u, s, x0)) + .05])]
      .map(([u, y]) => new Vector2(-s * u, y)))
    const m = new Mesh(new ExtrudeGeometry(gable, {depth: .05, bevelEnabled: false}), wall)
    m.rotation.y = Math.PI / 2
    const holder = group(part, x - x0, deck + 3.5, s * 14)
    m.position.set(0, -deck - 3.5, -s * 14)
    holder.add(m)
    name(holder, 'roof')
  }
  if (s > 0 && Math.max(passage.x[0], b) < Math.min(passage.x[1], a)) passageBay(part, x0, floor)
}

// Round posts that carry the roofs of the deep halls
function posts(part: Group, x0: number, depth: number, from = 0) {
  for (const [at, u] of round) {
    const x = at - x0
    if (x < -bay / 2 || x >= bay / 2 || u > depth - 1 || u < from) continue
    const r = u < far ? .13 : .07
    rod(part, column, x, deck, -u, x, roofY(u, -1, x0) - .2, -u, r, 14)
    rod(part, paint(0x6f6e69, .9, .04), x, deck, -u, x, deck + .16, -u, r + .04, 14)
  }
}

// One bay of the concourse behind platform 5
function wideBay(part: Group, x0: number, floor: Material) {
  const s = -1, {x: [x1, x2], from, to} = concourse, a = x0 + bay / 2, b = x0 - bay / 2
  const name = (o: {name: string}, kind: string) => { o.name = 'rear ' + kind }
  flooring(part, s, x0, b, a, from, to, floor)
  joists(part, s, x0, from, to)
  for (const z of hallLines) if (sobu.z - z > from) girder(part, z - sobu.z)
  girder(part, -(to - .25))
  const top = (u: number) => roofY(Math.max(far + .001, u), s, x0), roof = (_: number, z: number) => top(Math.abs(z)) + .02
  name(plate(part, sheets(), s, [[-bay / 2, from], [bay / 2, from], [bay / 2, to + .35], [-bay / 2, to + .35]], .05, u => top(u) + .015), 'roof')
  for (let u = from + 1.35; u < to; u += 1.35) name(box(part, web, 0, top(u) - .06, s * u, bay, .12, .07), 'roof')
  chord(part, cream, -bay / 2, s, from, top(from) - .22, to, top(to) - .22, .24, .16)
  for (let u = from, k = 0; u < to - 2; u += 5.4, k++) {
    for (const t of [-1, 1]) dressing(rod(part, web, t * bay / 2, top(u) - .17, s * u, -t * bay / 2, top(u + 5.4) - .17, s * (u + 5.4), .022, 5))
  }
  // Above the way to the platform a wall with small windows closes the step between
  // the roofs, on two girders. Braces and a cable ladder cross it.
  const face = -from - .01, [e1, e2] = facing(s, [-bay / 2, from], [bay / 2, from])
  partition(part, [e2[0], face], [e1[0], face], roof, {low: deck + 2.84, outside: false})
  for (const y of [2.6, 2.86]) box(part, cream, 0, deck + y, -from, bay, .035, .26)
  box(part, web, 0, deck + 2.73, -from, bay, .24, .05)
  box(part, steel, -1.3, deck + 4.16, face - .012, 1.86, .76, .03)
  for (const t of [-1, 1]) box(part, paint(0x2c373b, .2, .3), -1.3 + t * .46, deck + 4.16, face - .03, .84, .64, .02)
  for (const t of [-bay / 2 + .07, 0]) box(part, cream, t, deck + 3.86, face - .05, .12, 2.1, .1)
  for (const t of [-1, 1]) dressing(rod(part, cream, 1.44 - t * 1.34, deck + 2.95, face - .03, 1.44 + t * 1.34, deck + 4.75, face - .03, .02, 5))
  for (const t of [.12, .46]) box(part, web, 0, deck + 3.6, face - t, bay, .07, .02)
  for (let k = 0; k < 14; k++) dressing(box(part, web, (k - 6.5) * bay / 14, deck + 3.59, face - .29, .03, .025, .34))
  for (const t of [-bay / 2 + .07, 0]) rod(part, cream, t, deck + 4.55, face - .1, t, deck + 3.58, face - .46, .025, 6)
  for (const [k, u] of [27.6, 31.4, 35.2, 39.1, 43, 46.6].entries()) lampRow(part, s, u, k !== 3 || x0 > -20, x0)
  posts(part, x0, to, from)
  const [p, q] = gateway, holes: Hole[] = p > b && q < a ? [[Math.max(0, q - b), Math.min(bay, p - b), deck, deck + 2.66]] : []
  partition(part, ...facing(s, [-bay / 2, to], [bay / 2, to]), roof, {holes})
  if (Math.abs(a - x2) < .1) partition(part, ...across(bay / 2, -1, s * from, s * to), roof)
  // The corner with the shop reaches a little further east, and behind the shop the
  // eastern wall stands further in.
  if (b > x1 && b - bay < x1) {
    const e = x1 - x0, w = -bay / 2
    partition(part, ...across(w, 1, s * recess, s * to), roof)
    partition(part, ...facing(s, [w, recess], [bay / 2, recess]), roof, {low: deck, outside: false})
    flooring(part, s, x0, x1, b, from, recess, floor)
    name(plate(part, sheets(), s, [[e, from], [w, from], [w, recess + .35], [e, recess + .35]], .05, u => top(u) + .015), 'roof')
    partition(part, ...across(e, 1, s * from, s * recess), roof)
    partition(part, ...facing(s, [e, recess], [w, recess]), roof)
    partition(part, [w, face], [e, face], roof, {low: deck + 2.84, outside: false})
    for (const y of [2.6, 2.86]) box(part, cream, (e + w) / 2, deck + y, -from, w - e, .035, .26)
    box(part, web, (e + w) / 2, deck + 2.73, -from, w - e, .24, .05)
  }
  if (Math.abs(b - inner) < .1) partition(part, ...across(-bay / 2, 1, s * recess, s * to), roof, {low: deck, outside: false})
}

// The passage behind platform 6, up to the wall that closes it
function passageBay(part: Group, x0: number, floor: Material) {
  const {x: [x1, x2], from, shut, to} = passage
  const a = Math.min(x2, x0 + bay / 2), b = Math.max(x1, x0 - bay / 2), x = (a + b) / 2 - x0
  const name = (o: {name: string}, kind: string) => { o.name = 'rear ' + kind }
  name(box(part, soffit, x, deck - .16, (from + to) / 2, a - b, .3, to - from), 'slab')
  name(paving(part, floor, x, (from + shut) / 2, a - b, shut - from, 3.54, deck), 'floor')
  name(box(part, ivory, x, low + .05, (from + .14 + to) / 2, a - b, .1, to - from - .14), 'ceiling')
  name(box(part, sheets(), x, low + .5, (from + to) / 2, a - b, .06, to - from), 'roof')
  for (const at of [-bay / 2 + .1, 0]) if (x0 + at > b && x0 + at < a) name(box(part, beams, at, 7.4, (from + to) / 2, .14, .56, to - from), 'joist')
  const roof = () => low + .47
  for (const [at, turn] of [[x1, 1], [x2, -1]]) if (Math.abs(at - (turn > 0 ? b : a)) < .01) {
    partition(part, ...across(at - x0, turn, from + .14, to), roof)
  }
  partition(part, ...facing(1, [b - x0, shut], [a - x0, shut]), roof, {outside: false})
}

// The northern entrance hall, seen only from below and from outside
export function shellBay(part: Group, x0: number) {
  const {from, to, x: [x1, x2]} = hall, high = 12.1, middle = (from + to) / 2
  const name = (o: {name: string}, kind: string) => { o.name = 'rear ' + kind }
  name(box(part, soffit, 0, deck - .16, middle, bay, .3, to - from), 'slab')
  name(box(part, sheets(), 0, high, middle, bay, .08, to - from + .3), 'roof')
  for (const at of [-bay / 2 + .1, 0]) name(box(part, beams, at, 7.4, middle, .14, .56, to - from), 'joist')
  for (const z of shellLines) deepGirder(part, z - sobu.z)
  const windows = (at: Group, count: number, step: number) => {
    for (let k = 0; k < count; k++) {
      const x = (k - (count - 1) / 2) * step
      box(at, wired, x, 2.3, -.07, 2.2, 1.3, .2)
      for (const t of [-1.085, 0, 1.085]) box(at, steel, x + t, 2.3, -.07, .05, 1.36, .22)
    }
  }
  windows(partition(part, ...facing(-1, [-bay / 2, -from], [bay / 2, -from]), () => high, {inside: false}), 2, 2.8)
  windows(partition(part, ...facing(1, [-bay / 2, to], [bay / 2, to]), () => high, {inside: false}), 2, 2.8)
  for (const [x, turn] of [[x1, 1], [x2, -1]]) if (Math.abs(x - x0) < bay * .51) {
    windows(partition(part, ...across(x - x0, turn, from, to), () => high, {inside: false}), 8, 2.8)
  }
}
// Below the entrance hall there is no corridor, so that its girders reach further down.
function deepGirder(part: Group, z: number) {
  const name = (o: {name: string}) => { o.name = 'rear girder' }, {underside} = sobu
  name(box(part, iron, 0, underside + .65, z, bay, 1.24, .06))
  for (const y of [.025, 1.275]) name(box(part, flange, 0, underside + y, z, bay, .05, .46))
  for (let j = 0; j < 4; j++) name(box(part, stiffener, (j - 1.5) * bay / 4, underside + .65, z, .035, 1.2, .4))
  for (const x of [-bay / 2 + .1, 0]) name(box(part, stiffener, x, 6.91, z, .2, .42, .3))
}

export function stripFloor(part: Group, floor: Material) {
  for (const s of [-1, 1]) {
    const from = edge + curb
    paving(part, floor, 0, s * (from + lane) / 2, bay, lane - from, 3.54, deck).name = 'floor'
  }
}
