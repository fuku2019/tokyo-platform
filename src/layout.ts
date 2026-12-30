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

// The stairs share one footprint on both platforms and meet in a subway
// below the tracks. The bridge of wreckage only exists in 2126.
export const stairs = {
  half: .852, top: -11.97, opening: -19.72, rise: .157, tread: .304, steps: 32,
  get foot() { return -12 - this.steps * this.tread },
  get floor() { return -this.steps * this.rise },
}
export const subway = {
  south: stairs.foot - 3.02, north: stairs.foot, height: 2.46,
  west: 1.36, east: -islandSpan - 1.36,
}
export const bridge = {z: 27.5, half: .78, west: -3.72, east: -islandSpan + 3.72}
