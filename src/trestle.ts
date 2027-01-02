import type { Group, Material } from 'three'
import { eastEdge, hallLines, shellLines, sobu, westEdge, type Side } from './layout'
import { box, paint, rod } from './parts'
import { haunch, rivet } from './pier'

// What carries the line overhead and the halls beside tracks 1 and 4, after the
// panoramas of October 2018: grey riveted frames below the line, a braced trestle south of
// it, and round columns with crossed braces below the halls. Across the platforms at x,
// the same coordinates as the line along them: u = z measured from its middle.
const grey = paint(0x8c9398, .5, .36)
const dim = paint(0x70777b, .58, .36)
const cream = paint(0xc6b995, .56, .18)
const rusty = paint(0x7d6a54, .66, .28)
const cast = paint(0xa6a298, .9, .03)

const foot = -1.2
// Beside track 4, and behind the two tracks that run there
export const rows = {west: westEdge + .95, east: eastEdge - .95, far: -36}

// A straight member between two points of the plane along the platforms
function bar(g: Group, mat: Material, x: number, z1: number, y1: number, z2: number, y2: number, w: number, d = w) {
  return box(g, mat, x, (y1 + y2) / 2, (z1 + z2) / 2, w, Math.hypot(z2 - z1, y2 - y1), d, Math.atan2(z2 - z1, y2 - y1))
}

function footing(g: Group, x: number, z: number, street: boolean) {
  box(g, cast, x, foot + .12, z, .72, .3, .72)
  if (street) box(g, cast, x, (foot - 7.5) / 2, z, .9, foot + 7.5, .9)
}

// Three legs, the outer two leaning outwards, below a plate girder with rounded corners
function frame(g: Group, x: number, s: Side, hall: boolean, street: boolean, fine: boolean) {
  const top = sobu.underside, low = top - .85, y0 = foot + .2
  const legs = [[4.3, 3.75], [8.9, 8.9], [13.1, 13.7]]
  for (const [i, [u, at]] of legs.entries()) {
    bar(g, grey, x, s * at, y0, s * u, low + .1, .22, .26)
    for (const t of [-1, 1]) bar(g, dim, x + t * .15, s * at, y0, s * u, low + .1, .03, .36)
    footing(g, x, s * at, street)
    if (fine) for (let y = y0 + .5; y < low - .2; y += .34) for (const t of [-.13, .13]) {
      for (const side of [-1, 1]) rivet(g, grey, x + side * .166, y, s * (at + (u - at) * (y - y0) / (low - y0)) + t, side * Math.PI / 2)
    }
    for (const t of i ? i < 2 ? [-1, 1] : [-1] : [1]) haunch(g, grey, dim, 'x', x, s * (u + t * .14), s * (u + t * 1.25), low - .95, low + .03, .3, .09)
  }
  const a = legs[0][0] - .2, b = legs[2][0] + .2, middle = s * (a + b) / 2
  box(g, dim, x, (low + top) / 2, middle, .05, top - low - .06, b - a)
  for (const y of [low + .02, top - .02]) box(g, grey, x, y, middle, .36, .04, b - a)
  for (let u = a + .1; u < b; u += .95) box(g, grey, x, (low + top) / 2, s * u, .24, top - low - .08, .04)
  if (fine) for (let u = a + .2; u < b; u += .24) for (const y of [low + .1, top - .1]) for (const side of [-1, 1]) {
    rivet(g, grey, x + side * .028, y, s * u, side * Math.PI / 2)
  }
  // The middle leg goes on up to the girders below the halls.
  for (const u of hall ? [8.9, 13.1] : [8.9]) {
    box(g, grey, x, (top + 6.94) / 2, s * u, .22, 6.94 - top, .26)
    box(g, dim, x, 6.94, s * u, .5, .04, .5)
  }
}

// Two posts with a rail halfway up. Braces meet below the top and in the middle of the rail.
function trestle(g: Group, x: number, u1: number, u2: number) {
  const top = 6.95, rail = 2.1, middle = (u1 + u2) / 2
  for (const u of [u1, u2]) {
    box(g, cream, x, (foot + top) / 2, u, .2, top - foot, .2)
    box(g, cast, x, foot + .2, u, .62, .5, .62)
  }
  for (const [y, h] of [[rail, .16], [top - .14, .24]]) box(g, cream, x, y, middle, .16, h, u2 - u1)
  for (const [u, d] of [[u1, 1], [u2, -1]]) {
    bar(g, cream, x, u + d * .12, foot + .5, middle - d * .08, rail - .08, .1)
    bar(g, cream, x, u + d * .12, rail + .1, middle - d * .08, top - .3, .1)
  }
  box(g, cream, x, rail, middle, .2, .34, .4)
  // Next to it an older one of crossed, rusty beams
  const [a, b] = [u2 + 1.1, u2 + 4.1]
  for (const u of [a, b]) {
    box(g, rusty, x, (foot + top) / 2, u, .26, top - foot, .26)
    box(g, cast, x, foot + .25, u, .8, .6, .8)
  }
  for (const [y1, y2] of [[foot + .5, 2.6], [2.6, top - .1]]) {
    for (const [d, p, q] of [[-.07, a, b], [.07, b, a]]) bar(g, rusty, x + d, p, y1, q, y2, .12, .14)
    box(g, rusty, x, y2, (a + b) / 2, .2, .2, b - a)
  }
}

function column(g: Group, x: number, u: number, top: number, street: boolean) {
  rod(g, cream, x, foot, u, x, top, u, .21, 20)
  rod(g, cast, x, foot, u, x, foot + .3, u, .34, 20)
  rod(g, cream, x, top - .23, u, x, top, u, .32, 20)
  if (street) box(g, cast, x, (foot - 7.5) / 2, u, .9, foot + 7.5, .9)
}

// Between four columns two long braces cross just below the beams.
function braces(g: Group, x1: number, x2: number, u1: number, u2: number) {
  const x = (x1 + x2) / 2, u = (u1 + u2) / 2, long = Math.hypot(x2 - x1, u2 - u1), yaw = Math.atan2(u2 - u1, x1 - x2)
  for (const s of [-1, 1]) box(g, cream, x, 6.86 + s * .035, u, long, .06, .16, 0, s * yaw)
  rod(g, cream, x, 6.78, u, x, 6.94, u, .3, 16)
}

export function buildTrestles(g: Group) {
  for (const s of [-1, 1] as Side[]) {
    frame(g, rows.west, s, true, true, true)
    frame(g, rows.east, s, true, false, true)
    frame(g, rows.far, s, true, true, false)
  }
  trestle(g, rows.east, -23.9, -20.9)
  for (const u of [-28, 22]) column(g, rows.far, u, 6.95, true)
  column(g, rows.east, 22, 6.95, false)
  // Below the concourse, and below the entrance hall in the north
  const halls = [hallLines[2] - sobu.z, (hallLines[1] + hallLines[2]) / 2 - sobu.z, hallLines[1] - sobu.z]
  for (const [lines, x, top] of [[halls, -29.3, 6.95], [shellLines.map(z => z - sobu.z), -33.55, sobu.underside]] as const) {
    for (const [i, u] of lines.entries()) {
      for (const at of [rows.east, x]) column(g, at, u, top, false)
      if (i) braces(g, rows.east, x, lines[i - 1], u)
    }
  }
}
