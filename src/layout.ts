import { select } from 'three/tsl'

// Akihabara's Yamanote and Keihin-Tōhoku tracks. +Z runs north to
// Okachimachi and +X faces west to the Electric Town side. Every platform is
// modelled around its own centre line, with one track on either side.
export type Side = -1 | 1
export type Line = 'yamanote' | 'keihin'
export type Track = {number: 1 | 2 | 3 | 4, line: Line, toward: Side}
export type Island = {
  x: number
  // Offsets every random sequence so that the platforms weather differently.
  seed: number
  tracks: Record<Side, Track>
  // The side of the platform bounded by the other pair of tracks.
  inner: Side
  // Three carriages of an abandoned train fill the inner track in 2126.
  wreck: boolean
}

export const trackX = 5.99
export const deckEdge = 4.25
export const channelEdge = 8.35
export const islandSpan = 15.78
export const midline = -islandSpan / 2

export const islands: Island[] = [
  {
    x: 0, seed: 0, inner: -1, wreck: true,
    tracks: {
      1: {number: 1, line: 'keihin', toward: 1},
      [-1]: {number: 2, line: 'yamanote', toward: 1},
    } as Island['tracks'],
  },
  {
    x: -islandSpan, seed: 6173, inner: 1, wreck: false,
    tracks: {
      1: {number: 3, line: 'yamanote', toward: -1},
      [-1]: {number: 4, line: 'keihin', toward: -1},
    } as Island['tracks'],
  },
]

// Outer walls of the viaduct, and the span covered by the flooded channels.
export const westEdge = 8.5
export const eastEdge = -islandSpan - 8.5
export const edges: Record<Side, number> = {1: westEdge, [-1]: eastEdge} as Record<Side, number>

export const islandAt = (x: number) => x < midline ? islands[1] : islands[0]
export const localX = (x: number) => x - islandAt(x).x

// Distance from the centre line of the nearest platform. The fold lies
// halfway between tracks 2 and 3, so |x| is continuous across it.
export const localXTSL = (x: any): any => select(x.lessThan(midline), x.add(islandSpan), x)
export const localXGLSL = /*glsl*/`
  float localX(float x) { return x < ${midline.toFixed(3)} ? x + ${islandSpan.toFixed(3)} : x; }
`

// Where a visit begins, south of the Sōbu Line. The sun sets over the plaza
// from here, and the abandoned train and the pools are laid out around it.
export const start = {x: 2.36, z: -7.54}
export const wreckFront = start.z - 12.8

// The Chūō-Sōbu Line crosses above both platforms at right angles. Tracks 5 and
// 6 lie side by side between two platforms, and the southern one begins 57 m from
// the south end of the platforms below, as in the real station.
// Distances across the line are measured from halfway between its tracks.
export const sobu = {
  z: 15.2, underside: 5.4, rail: 6.95, deck: 8.007,
  track: 1.95, edge: 3.55, lane: 9.9, side: 12.1,
  // The upper station, shortened like the platforms below. Around the crossing
  // both of its platforms widen into halls that reach behind the stairs.
  west: 38.5, east: -70.75, narrow: 10.3,
  halls: {
    [-1]: {depth: 18.9, west: 21.25, east: -53.5},
    1: {depth: 14.6, west: 15.5, east: -36.25},
  } as Record<Side, {depth: number, west: number, east: number}>,
}
// Distance from the line to the back wall of platform 5 (-1) or 6 (1).
export const hallDepth = (side: Side, x: number) => {
  const {depth, west, east} = sobu.halls[side]
  return x > east && x < west ? depth : sobu.narrow
}

// From the middle of each lower platform a flight climbs towards the line,
// south for track 5 and north for track 6. It turns east on a landing and
// comes out on the upper platform above the neighbouring tracks.
export const climb = {
  half: 1.36, rise: .157, tread: .3, lower: 26, upper: 25, turn: -1.4,
  get landing() { return this.lower * this.rise },
  get foot() { return sobu.side + this.lower * this.tread },
  // Where the canopy opens to leave headroom over the flight.
  get shaft() { return this.foot - 2.77 },
  get arrival() { return this.turn - this.upper * this.tread },
}
export const across = (z: number) => Math.abs(z - sobu.z)

// The canopies stop short of the line overhead.
export const canopies = [[-50, sobu.z - sobu.side - .1], [sobu.z + sobu.side + .1, 50]]
export const roofed = (z: number) => canopies.some(([from, to]) => z > from && z < to)
export const roofHeight = (x: number) => 4.6 - .155 * Math.abs(x)

// The stairs down share one footprint on both platforms and meet in a subway
// below the tracks.
export const stairs = {
  head: 45.6, half: .852, rise: .157, tread: .304, steps: 32,
  get top() { return this.head + .03 },
  get opening() { return this.head - 7.72 },
  get foot() { return this.head - this.steps * this.tread },
  get floor() { return -this.steps * this.rise },
}
export const subway = {
  south: stairs.foot - 3.02, north: stairs.foot, height: 2.46,
  west: 1.36, east: -islandSpan - 1.36,
}

// Runs of platform doors swept into the water by 2126, as the positions of
// their openings along the [west, east] edge. Where both edges beside tracks 2
// and 3 stand open, the water between the platforms can be jumped.
export const swept = [
  [[-40, -35, -20, -15, -10, 0, 10, 30, 35], [-45, -35, -15, -10, -5, 10, 35, 40]],
  [[-45, -30, -15, -10, 5, 20, 35, 40], [-40, -25, -20, 0, 15, 20, 35]],
]
// A tree has grown up between the rails in the northern one.
export const sapling = {x: -7.11, z: 34.05}
// Each door takes along the casings beside it and the wide one on its right.
export const openings = islands.map(({inner}, i) => {
  const runs: [number, number][] = []
  for (const z of swept[i][inner > 0 ? 0 : 1]) {
    const from = z - (inner > 0 ? 1.75 : 3.25), to = from + 5
    if (runs.length && runs[runs.length - 1][1] === from) runs[runs.length - 1][1] = to
    else runs.push([from, to])
  }
  return runs
})
