import { abs, clamp, max, select, vec4 } from 'three/tsl'

// Akihabara's Yamanote and Keihin-Tōhoku tracks. +Z runs north to
// Okachimachi and +X faces west to the Electric Town side. Every platform is
// modelled around its own centre line, with one track on either side.
export type Side = -1 | 1
export type Line = 'yamanote' | 'keihin'
// The same door of two trains doesn't face itself across a platform: those of
// tracks 1 and 3 lie a little further north, by `shift`, as photos show.
export type Track = {number: 1 | 2 | 3 | 4, line: Line, toward: Side, shift: number}
// A way up to the line overhead: a lower flight climbs along the platform from
// its foot towards `dir`, and turns east on a landing. Only the open ones can
// be walked. The others are fenced off.
export type Flight = {number: 5 | 6, foot: number, dir: Side, open: boolean}
// A way down, whose first step lies at the head. They are all closed. Two
// escalators lie side by side, or a single one in the west and stairs in the east.
export type Pit = {head: number, dir: Side, kind: 'stairs' | 'escalator', exit: 'akihabara' | 'showa' | 'both'}
// An escalator to the upper floor, from its comb at the foot
export type Riser = {number: 5 | 6, foot: number, dir: Side}
// The outer edge comes in towards an end of the platform: along a curve of
// radius r/(k/2), then straight, and back again from `to`.
type Bend = {k: number, from: number, to: number, r: number}
export type Room = {from: number, to: number, half: number, high: number}
export type Island = {
  x: number
  // Offsets every random sequence so that the platforms weather differently.
  seed: number
  tracks: Record<Side, Track>
  // The side of the platform bounded by the other pair of tracks.
  inner: Side
  // Three carriages of an abandoned train fill the inner track in 2126.
  wreck: boolean
  // South and north end, and the south end of car 1 of a standing train
  range: [number, number]
  first: number
  bends: Record<Side, Bend>
  canopies: [number, number][]
  // Columns under the roofs, and where the roof slopes down to its middle
  rows: number[]
  valley: [number, number]
  flights: Flight[]
  pits: Pit[]
  risers: Riser[]
  lift: number
  // Closed rooms at the ends, and the storey above one of them. `low` is its underside.
  rooms: Room[], storey: Room & {low: number}
  // Fences across the platform
  ends: [number, number]
}

export const trackX = 5.99
export const deckEdge = 4.25
export const channelEdge = 8.35
export const islandSpan = 15.78
export const midline = -islandSpan / 2

// Both platforms are as long as the real ones, and lie 40 m apart along the
// line. The outline follows an aerial photograph with a train of 11 cars at
// track 2, the curves follow OpenStreetMap. Stairs, escalators and lifts stand
// by the doors listed for them in the station. Where the exact spot of a
// landing isn't known, it follows from the length of the flight. The columns and
// the heights of the roofs were measured in two photographs of 2022, whose
// cameras follow from their focal length and the 5 m between the doors.
export const islands: Island[] = [
  {
    x: 0, seed: 0, inner: -1, wreck: true,
    tracks: {
      1: {number: 1, line: 'keihin', toward: 1, shift: 2.3},
      [-1]: {number: 2, line: 'yamanote', toward: 1, shift: 0},
    } as Island['tracks'],
    range: [-64, 165.5], first: -60.5,
    bends: {
      1: {k: .085, from: 94.2, to: 163.6, r: 12},
      [-1]: {k: .09, from: 59.8, to: 125.4, r: 15},
    } as Island['bends'],
    canopies: [[-55, -.7], [30.6, 47.9], [71.1, 162]],
    rows: [-52.8, -41.2, -29.5, -17.9, -6.2, 32.6, 44.2, 75.3, 87, 98.6, 110.3, 121.9, 133.6, 145.2, 156.9],
    valley: [110.3, 162],
    flights: [
      {number: 5, foot: -28, dir: 1, open: true}, {number: 5, foot: 9.5, dir: -1, open: false},
      {number: 6, foot: 20.3, dir: 1, open: false}, {number: 6, foot: 52, dir: -1, open: true},
    ],
    pits: [
      {head: -15.5, dir: 1, kind: 'escalator', exit: 'showa'}, {head: 39.5, dir: -1, kind: 'escalator', exit: 'akihabara'},
      {head: 72, dir: -1, kind: 'stairs', exit: 'both'},
    ],
    risers: [{number: 6, foot: 82.6, dir: -1}],
    lift: 16.5, ends: [-62.55, 161.5],
    rooms: [{from: -63.6, to: -54.2, half: 1.9, high: 2.5}],
    storey: {from: -62.2, to: -55.8, half: 2.25, low: 2.5, high: 7.5},
  },
  {
    x: -islandSpan, seed: 6173, inner: 1, wreck: false,
    tracks: {
      1: {number: 3, line: 'yamanote', toward: -1, shift: .5},
      [-1]: {number: 4, line: 'keihin', toward: -1, shift: 0},
    } as Island['tracks'],
    range: [-112, 127.5], first: -100.5,
    bends: {
      1: {k: .095, from: 91.5, to: 153.6, r: 12},
      [-1]: {k: .064, from: 50.2, to: 142.4, r: 15},
    } as Island['bends'],
    canopies: [[-102, -35.1], [30.6, 47.9], [71.1, 112]],
    rows: [-101, -93.1, -82, -70.9, -59.8, -48.7, -37.6, 32.4, 43.5, 73.4, 84.5, 95.6, 106.7],
    valley: [-102, -70.9],
    flights: [
      {number: 5, foot: -33, dir: 1, open: true}, {number: 5, foot: 7, dir: -1, open: false},
      {number: 6, foot: 20.3, dir: 1, open: false}, {number: 6, foot: 52, dir: -1, open: true},
    ],
    pits: [
      {head: -20.5, dir: 1, kind: 'escalator', exit: 'showa'}, {head: 39.5, dir: -1, kind: 'escalator', exit: 'akihabara'},
      {head: 67, dir: -1, kind: 'stairs', exit: 'both'},
    ],
    risers: [{number: 5, foot: -63, dir: 1}, {number: 6, foot: 80.3, dir: -1}],
    lift: 12, ends: [-102.35, 121.5],
    rooms: [{from: 119.4, to: 125.7, half: 1.65, high: 2.8}, {from: 126, to: 127.4, half: 1.2, high: 2.6}, {from: -110.1, to: -102.8, half: 1.5, high: 3.6}],
    storey: {from: 113.2, to: 125.8, half: 2.15, low: 2.95, high: 6.2},
  },
]
export const southEnd = Math.min(...islands.map(({range}) => range[0]))
export const northEnd = Math.max(...islands.map(({range}) => range[1]))

// The tracks run on for 100 m past both ends, far enough for a train to come out of the haze.
export const railSouth = -210, railNorth = 270

// Outer walls of the viaduct, and the span covered by the flooded channels.
export const westEdge = 8.5
export const eastEdge = -islandSpan - 8.5
export const edges: Record<Side, number> = {1: westEdge, [-1]: eastEdge} as Record<Side, number>

export const islandAt = (x: number) => x < midline ? islands[1] : islands[0]
export const localX = (x: number) => x - islandAt(x).x

// Everything around a platform is laid out straight and bent at the end. How
// far the outer edge has come in at z: it leaves the inner tracks straight.
const ramp = (t: number, r: number) => Math.max(0, Math.min(2 * r, t + r)) ** 2 / (4 * r) + Math.max(0, t - r)
const steepness = (t: number, r: number) => Math.max(0, Math.min(1, (t + r) / (2 * r)))
export function pull({bends}: Island, z: number) {
  const {k, from, to, r} = bends[z < 0 ? -1 : 1], at = Math.abs(z)
  return k * (ramp(at - from, r) - ramp(at - to, r))
}
const lean = ({bends}: Island, z: number) => {
  const {k, from, to, r} = bends[z < 0 ? -1 : 1], at = Math.abs(z)
  return Math.sign(z) * k * (steepness(at - from, r) - steepness(at - to, r))
}
// The part of the platform that gives way lies between its two rows of columns. Each
// row keeps its distance to the edge beside it. Where more has to go than there
// is between them, the part gets wider.
const firm = (d: number) => Math.max(2.05, d / 2 + .135)
const share = (v: number, d: number) => Math.max(0, Math.min(1, v / (2 * firm(d)) + .5))
// How much narrower everything in the middle gets
export const squeeze = (island: Island, z: number) => {
  const d = pull(island, z)
  return 1 - d / (2 * firm(d))
}
// From the straight layout to where things stand, in world coordinates
export function bend(x: number, z: number) {
  const island = islandAt(x), d = pull(island, z)
  return x + island.inner * d * share((island.x - x) * island.inner, d)
}
// Sideways run of a line along the platform at this place, per metre
export function drift(x: number, z: number) {
  const island = islandAt(x), v = (island.x - x) * island.inner, d = pull(island, z), f = firm(d)
  // The part that gives way gets wider itself towards the narrow ends.
  const part = f > 2.05 && Math.abs(v) < f ? v * .27 / (d + .27) ** 2 + .5 : share(v, d)
  return island.inner * lean(island, z) * part
}
export function straighten(x: number, z: number) {
  const island = islandAt(x), d = pull(island, z), v = (island.x - x) * island.inner, f = firm(d)
  const straight = v <= -f ? v : v >= f - d ? v + d : (v + f) * 2 * f / (2 * f - d) - f
  return island.x - straight * island.inner
}
// Where long parts have to be cut to follow the curves
export const knots = islands.map(({bends}) => [-1, 1].flatMap(s => {
  const {from, to, r} = bends[s as Side], n = Math.ceil(r / 2)
  return [from, to].flatMap(c => Array.from({length: n + 1}, (_, i) => s * (c - r + 2 * r * i / n)))
}).sort((a, b) => a - b))

const rampTSL = (t: any, r: any) => {
  const s = clamp(t.add(r), 0, r.mul(2))
  return s.mul(s).div(r.mul(4)).add(max(t.sub(r), 0))
}
const pullTSL = (second: any, z: any) => {
  const north = z.greaterThan(0), at = abs(z)
  const [a, b] = islands.map(({bends}) => [1, -1].map(s => {
    const {k, from, to, r} = bends[s as Side]
    return vec4(k, from, to, r)
  }))
  const curve = select(second, select(north, b[0], b[1]), select(north, a[0], a[1])).toVar()
  return curve.x.mul(rampTSL(at.sub(curve.y), curve.w).sub(rampTSL(at.sub(curve.z), curve.w)))
}
// How far the track beside the outer edge at x has moved sideways at z
export const swerveTSL = (x: any, z: any): any => {
  const second = x.lessThan(midline)
  return pullTSL(second, z).mul(select(second, 1, -1))
}
// Position across the nearest platform in the straight layout, measured from
// its centre line. The fold lies halfway between tracks 2 and 3, so |x| is
// continuous across it.
export const localXTSL = (x: any, z: any): any => {
  const second = x.lessThan(midline), d = pullTSL(second, z).toVar()
  // Positive towards the edge that moves
  const v = select(second, x.add(islandSpan).negate(), x).toVar()
  const f = max(2.05, d.mul(.5).add(.135)).toVar()
  const inside = v.add(f).mul(f).mul(2).div(f.mul(2).sub(d)).sub(f)
  const straight = select(v.lessThanEqual(f.negate()), v, select(v.greaterThanEqual(f.sub(d)), v.add(d), inside))
  return select(second, straight.negate(), straight)
}

// Whether a place along the tracks lies beyond the end of the platform beside it
export const beyondTSL = (x: any, z: any): any => {
  const second = x.lessThan(midline), [a, b] = islands.map(({range}) => range)
  return z.lessThan(select(second, b[0], a[0])).or(z.greaterThan(select(second, b[1], a[1])))
}

// Where a visit begins, south of the Sōbu Line. The sun sets over the
// roofs of the Electric Town from here, and the abandoned train and the pools
// are laid out around it.
export const start = {x: 2.36, z: -7.54}
export const wreckFront = start.z - 12.8

// The Chūō-Sōbu Line crosses above both platforms at right angles. Tracks 5 and
// 6 lie side by side between two platforms, and the southern one begins 57 m from
// the south end of the platforms below, as in the real station.
// Distances across the line are measured from halfway between its tracks.
export const sobu = {
  z: 15.2, underside: 5.4, rail: 6.95, deck: 8.007,
  track: 1.95, edge: 3.55, lane: 9.9,
  // The upper station, shortened like the platforms below. Around the crossing
  // both of its platforms widen into halls that reach behind the stairs.
  west: 38.5, east: -70.75, narrow: 10.3,
  halls: {
    [-1]: {depth: 18.9, west: 21.25, east: -53.5},
    1: {depth: 17.25, west: 15.5, east: -36.25},
  } as Record<Side, {depth: number, west: number, east: number}>,
  // The west of both halls is taken up by toilets and shops. Their fronts are in
  // line with the back of the narrow part, and only the shops are open.
  annexes: {[-1]: [4, 21.25], 1: [-7.5, 15.5]} as Record<Side, [number, number]>,
  // Behind the halls: a large one above platform 3/4 in the south and two
  // passages in the north, each up to a wall that shuts off the rest.
  wings: [
    {side: -1, x: [-30.5, -7.5], shut: 42.7, to: 50.3},
    {side: 1, x: [-30.5, -24.75], shut: 30.6, to: 32.8},
    {side: 1, x: [-13.25, -7.5], shut: 30.6, to: 32.8},
  ] as {side: Side, x: [number, number], shut: number, to: number}[],
  // The northern entrance hall, where the escalators arrive. Only seen from below.
  shell: {x: [-30.5, 4], from: 32.8, to: 55.8},
}
// Where pairs of piers on the platforms carry the large hall and the entrance
// hall: positions along the platforms, and the islands that they stand on
export const hallLines = [-27.6, -16.5, -9]
export const shellLines = [50.5, 57.5, 64.5]
// Distance from the line to the back wall of platform 5 (-1) or 6 (1).
export const hallDepth = (side: Side, x: number) => {
  const {depth, west, east} = sobu.halls[side]
  return x > east && x < west ? depth : sobu.narrow
}
// The same for the wall that can be seen from the platform.
export const wallDepth = (side: Side, x: number) => {
  const [from, to] = sobu.annexes[side]
  return x > from && x < to ? sobu.narrow : hallDepth(side, x)
}

export const wingAt = (side: Side, x: number) =>
  sobu.wings.find(w => w.side === side && x > w.x[0] - .1 && x < w.x[1] + .1)

// A flight is laid out by the distance u from a line behind its landing, with
// its foot at the far end. It turns east on the landing and comes out above the
// neighbouring tracks.
export const climb = {
  half: 1.36, rise: .157, tread: .3, lower: 26, upper: 25, turn: -1.4,
  back: 9.9, side: 12.1,
  get landing() { return this.lower * this.rise },
  get foot() { return this.side + this.lower * this.tread },
  // Where the canopy opens to leave headroom over the flight.
  get shaft() { return this.foot - 1.2 },
  get arrival() { return this.turn - this.upper * this.tread },
}
// Position along the platform of a distance u on a flight, and back
export const along = ({foot, dir}: Flight, u: number) => foot + dir * (climb.foot - u)
export const climbed = ({foot, dir}: Flight, z: number) => climb.foot - (z - foot) * dir

// Where the open flights come out behind the halls, in world coordinates: the
// opening in the floor from the head of the stairs at x[0] to where a wall or the
// floor covers them again. One of them ends right at the wall of its passage.
export const arrivals = islands.flatMap(island => island.flights.filter(f => f.open).map(flight => {
  const side = -flight.dir as Side, head = island.x + climb.arrival, wing = wingAt(side, head)!
  const z = [along(flight, climb.back), along(flight, climb.side)].sort((a, b) => a - b) as [number, number]
  return {island, flight, side, wing, x: [head, Math.min(wing.x[1], island.x + climb.half + .14)] as [number, number], z}
}))

// An escalator to the upper floor rises at 30 degrees between two level parts.
export const riser = {
  flat: 1, slope: Math.tan(Math.PI / 6),
  // Where the roof opens above it
  shaft: 2.6,
  get run() { return this.flat + sobu.deck / this.slope },
  get length() { return this.run + 1.2 },
}
// They lie in pairs. Low walls in front of those that lead up keep the queues apart.
export const twin = {half: 1.46, lanes: [-.66, .66], wide: .84}
const apron = 1.6
export const risen = ({foot, dir}: Riser, z: number) =>
  Math.max(0, Math.min(sobu.deck, ((z - foot) * dir - riser.flat) * riser.slope))

export const roofed = (island: Island, z: number) => island.canopies.some(([from, to]) => z > from && z < to)
// Two rows of columns stand either side of the benches and stairs, or a single
// one where the platform is narrow.
export const columnX = 2.2
// Underside of the roof. It rises from a gutter above each row of columns to a
// ridge in the middle and a little towards the eaves. Where the platforms get
// narrow, it is lowest in the middle.
export const eaves = 4.2
export const pitch = .192
export const inValley = ({valley: [from, to]}: Island, z: number) => z > from && z < to
export const roofHeight = (island: Island, x: number, z: number) => {
  const a = Math.abs(x)
  return inValley(island, z) ? 3.26 + .1 * a : a < columnX ? 3.74 - pitch * a : 3.318 + .08 * (a - columnX)
}
// Lowest point of the riveted arches between the columns, at the middle and at
// the columns themselves
export const arch = {crown: 2.9, foot: 1.95}
// Towards the ends there is only room for one row of columns or lamps.
export const slim = (island: Island, z: number) => pull(island, z) > 1.85
// What something on the platform can hang from: the stairs that pass overhead,
// the roof, or the line and the halls above with their girders.
export function overhead(island: Island, x: number, z: number) {
  for (const f of island.flights) {
    const u = climbed(f, z)
    if (u > climb.back - .08 && u < climb.side + .2 && x < climb.turn && x > climb.arrival) {
      return climb.landing + (climb.turn - x) / climb.tread * climb.rise - .5
    }
  }
  if (roofed(island, z)) return roofHeight(island, x, z)
  const u = Math.abs(z - sobu.z)
  if (girders.some(at => Math.abs(u - at) < .25) || [...hallLines, ...shellLines].some(at => Math.abs(z - at) < .25)) return sobu.underside
  return u < girders[0] ? sobu.underside + 1.3 : sobu.deck - .31
}
// Where nothing but girders is left overhead in 2126: the halls behind the stairs have come down.
export const lost = (island: Island, z: number) => !roofed(island, z) && Math.abs(z - sobu.z) > sobu.lane
// Distances of the girders below the line overhead from its middle
export const girders = [3.9, 9.3]

// All ways down share one footprint, with room for two lanes between the piers. The
// stairs met in a subway below the tracks. Only its ends at their foot remain. Depths
// are measured from the head.
export const stairs = {
  half: 1.3, rise: .157, tread: .304, steps: 32, opening: 7.72,
  get foot() { return this.steps * this.tread },
  get floor() { return -this.steps * this.rise },
}
export const subway = {length: 3.02, height: 2.46, reach: stairs.half + .1}
// The hole in the floor above a way down
export const hole = ({head, dir}: Pit): [number, number] =>
  dir < 0 ? [head - stairs.opening, head + .03] : [head - .03, head + stairs.opening]

// Whether a place lies over one of them
export const inPitTSL = (x: any, z: any): any => islands.flatMap(({x: centre, pits}) => pits.map(pit => {
  const [from, to] = hole(pit)
  return abs(x.sub(centre)).lessThan(stairs.half).and(z.greaterThan(from + .2)).and(z.lessThan(to - .03))
})).reduce((a: any, b: any) => a.or(b))

// Stretches in the middle of the platform that something stands on or leads down from
export const taken = ({flights, pits, risers, lift, rooms}: Island): [number, number][] => [
  ...flights.map(f => [along(f, climb.foot + .12), along(f, climb.back)]),
  ...pits.map(hole),
  ...risers.map(up => [up.foot - up.dir * apron, up.foot + up.dir * riser.length]),
  [lift - 1.15, lift + 1.15], ...rooms.map(({from, to}) => [from, to]),
].map(([a, b]) => [Math.min(a, b), Math.max(a, b)] as [number, number]).sort((a, b) => a[0] - b[0])
export const isTaken = (island: Island, z: number, margin = 0) =>
  taken(island).some(([from, to]) => z > from - margin && z < to + margin)
// Gaps in the middle of the canopies over whatever rises through them
export const shafts = ({flights, risers}: Island): [number, number][] => [
  ...flights.map(f => [along(f, climb.back), along(f, climb.shaft)]),
  ...risers.map(up => [up.foot + up.dir * riser.shaft, up.foot + up.dir * riser.length]),
].map(([a, b]) => [Math.min(a, b), Math.max(a, b)] as [number, number])

// What stands in the middle between all of these, in the order of the islands. It
// keeps 3 m clear of every foot and head, and of the narrow ends. North of the
// escalators to platform 6 everything follows photographs of 2022 and 2026.
type Furniture = {
  benches: number[], displays: number[], bins: [z: number, side: Side][]
  // Facing a track, or along the platform towards `dir`
  machines: [z: number, side: Side, other: boolean][], across: [z: number, dir: Side, other: boolean][]
}
export const furniture: Furniture[] = [
  {
    benches: [-51, -43.2, -4.6, 62.6, 104], displays: [-47, -33.4, 59.8],
    machines: [[-39.2, 1, true], [-37.86, 1, false]], across: [[100.5, -1, false]], bins: [[-36.84, 1]],
  },
  {
    benches: [-79, -71, -51.4, -38.2, -9.6], displays: [-41.6, -6.2],
    machines: [[-47.2, 1, true], [-45.86, 1, false], [15.2, -1, true]], across: [[94, 1, false]], bins: [[-44.84, 1]],
  },
]

// Doors on the platform edges. Car 1 is the southernmost on every track, and
// its first door too. Next to a cab and at the end of a train of ten cars the
// openings are wider. Their longer leaf slides away from the next door.
export type Door = {car: number, door: number, z: number, half: number, plain: boolean, long: Side | 0}
export const carLength = 20
export const carsOf = (line: Line) => line === 'yamanote' ? 11 : 10
export function doorsAt(island: Island, side: Side): Door[] {
  const {line, shift} = island.tracks[side], cars = carsOf(line), loop = line === 'yamanote'
  return Array.from({length: cars * 4}, (_, i) => {
    const car = Math.floor(i / 4) + 1, door = i % 4 + 1, z = island.first + 2.5 + 5 * i + shift
    if (i === 0) return {car, door, z: z + 1, half: 1.45, plain: false, long: -1}
    if (car === 11 && door === 4) return {car, door, z: z - 1, half: 1.45, plain: false, long: 1}
    if (car === 10 && door === 4) return {car, door, z: z - 1.18, half: 1.32, plain: false, long: 1}
    // Only the loop line has short leaves next to the wide openings as well.
    if (loop && i === 1) return {car, door, z, half: 1, plain: false, long: 1}
    if (loop && door === 3 && car > 9) return {car, door, z, half: 1, plain: false, long: -1}
    return {car, door, z, half: 1, plain: true, long: 0}
  })
}
// The Keihin-Tōhoku trains are a car shorter. A fixed fence fills the rest.
export const fenceStart = (island: Island, side: Side) => island.first + island.tracks[side].shift + 200
// The fences stand just past the longer trains, or in front of the shed in the south of platform 3/4.
export const limits = ({ends}: Island) => ends

// Runs of platform doors swept into the water by 2126, as the positions of
// their openings along the [west, east] edge before the shift. The flooded tracks can be
// reached through them.
export const swept = [
  [[-38, -33, -18, -13, -8, 2, 12, 32, 37, 62, 67, 92, 112, 117], [-43, -33, -13, -8, -3, 12, 37, 42, 62, 82, 87, 122]],
  [[-83, -78, -43, -28, -13, -8, 7, 22, 37, 42, 67, 82], [-73, -68, -38, -23, -18, 2, 17, 22, 37, 72, 77]],
].map((edges, k) => edges.map((doors, i) => doors.map(z => z + islands[k].tracks[i ? -1 : 1].shift)))
// Each door takes along the casings beside it and the wide one on its right.
export const openings = swept.map(edges => edges.map((doors, i) => {
  const runs: [number, number][] = []
  for (const z of doors) {
    const from = z - (i ? 3.25 : 1.75), to = from + 5
    if (runs.length && Math.abs(runs[runs.length - 1][1] - from) < .01) runs[runs.length - 1][1] = to
    else runs.push([from, to])
  }
  return runs
}))
