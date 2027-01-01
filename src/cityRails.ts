import { DoubleSide, Group } from 'three'
import { eastEdge, northEnd, railNorth, railSouth, sobu, southEnd, type Side } from './layout'
import { box, label, once, paint, rod } from './parts'
import { sheet } from './stationArt'

// East of platform 4 run the two tracks of the Ueno-Tokyo Line and, beyond
// them, those of the Tōhoku Shinkansen. No train of either stops here. A noise
// barrier hides most of both from the lower platforms, so they stay simple.
export const level = -1.1
export const lines = [
  {tracks: [-27.3, -31.3], gauge: 1.067, deck: [-34, eastEdge - .2], mast: [-34.35, -25.35], wire: 4},
  {tracks: [-40.5, -45.8], gauge: 1.435, deck: [-48.9, -37.6], mast: [-48.5, -37.9], wire: 3.9},
]
const middle = (railSouth + railNorth) / 2, length = railNorth - railSouth
// The line overhead crosses halfway between two portals.
const firstPortal = sobu.z - 4.5 * 45
export const barriers: [x: number, top: number][] = [[eastEdge - .3, 1.1], [-34.15, .3], [-37.45, .3], [-49, .9]]

const slab = paint(0xa6a399, .9, .03)
const ballast = paint(0x6b6257, .95, .03)
const sleeper = paint(0x8b877c, .92, .03)
const rust = paint(0x6d4a35, .7, .45)
const bright = paint(0xa4a8a6, .28, .8)
const panel = paint(0x93a0a3, .42, .2)
const frame = paint(0x6e787a, .5, .45)
const post = paint(0x7c8384, .5, .5)
const steel = paint(0x85867e, .42, .64)
const galvanized = paint(0x9aa0a0, .45, .6)
const wire = paint(0x302823, .46, .53)
const enamel = paint(0xcac8ae, .29, .04)
const redLead = paint(0x8a3f31, .66, .35)

// A square mast of four angles laced in a zigzag. Some are still in red lead.
function lattice(g: Group, mat: typeof steel, x: number, foot: number, head: number, z: number) {
  const half = .13, n = Math.round((head - foot) / .9), step = (head - foot) / n
  for (const dx of [-half, half]) for (const dz of [-half, half]) {
    box(g, mat, x + dx, (foot + head) / 2, z + dz, .06, head - foot, .06).name = 'steel'
  }
  const slope = Math.atan(2 * half / step), length = Math.hypot(2 * half, step)
  for (let i = 0; i < n; i++) {
    const y = foot + (i + .5) * step, s = i % 2 ? 1 : -1
    for (const side of [-half, half]) {
      box(g, mat, x, y, z + side, .035, length, .02, 0, 0, s * slope).name = 'steel'
      box(g, mat, x + side, y, z, .02, length, .035, s * slope).name = 'steel'
    }
  }
}

// Beside track 4 there is only a fence of wire mesh between galvanized posts.
function chainLink(g: Group, x: number, bottom: number, top: number) {
  const foot = bottom + .5, tall = top - foot
  const wires = once('chain link', () => {
    const m = label(512, 512, c => {
      c.strokeStyle = '#9aa1a1'
      c.lineWidth = 3
      for (let k = -512; k < 512; k += 32) for (const d of [1, -1]) {
        c.beginPath()
        c.moveTo(k, d > 0 ? 0 : 512)
        c.lineTo(k + 512, d > 0 ? 512 : 0)
        c.stroke()
      }
    })
    m.alphaTest = .35
    m.side = DoubleSide
    return m
  })
  box(g, slab, x, (bottom + foot) / 2, middle, .2, foot - bottom, length)
  rod(g, galvanized, x, top, railSouth, x, top, railNorth, .024, 6)
  for (let z = railSouth; z < railNorth; z += 2) {
    rod(g, galvanized, x, foot, z, x, top + .02, z, .03, 6)
    if (z > southEnd - 40 && z < northEnd + 40) sheet(g, wires, x + .028, foot + tall / 2, z + 1, 2, tall, Math.PI / 2).name = 'panel'
  }
}

export function buildMainLines(scene: Group) {
  const g = new Group()
  g.name = 'main lines'
  scene.add(g)
  for (const {tracks, gauge, deck: [from, to], mast, wire: height} of lines) {
    const centre = (from + to) / 2, width = to - from
    box(g, slab, centre, level - .62, middle, width, .5, length)
    for (const x of tracks) {
      box(g, ballast, x, level - .28, middle, 3, .2, length)
      for (let z = southEnd - 18; z < northEnd + 18; z += 1.2) box(g, sleeper, x, level - .17, z, gauge + 1, .08, .26)
      for (const s of [-1, 1]) {
        box(g, rust, x + s * (gauge / 2 + .034), level - .08, middle, .064, .13, length)
        box(g, bright, x + s * (gauge / 2 + .034), level, middle, .05, .012, length)
      }
      // Each span sags between two portals.
      const contact = level + height + 1.1
      rod(g, wire, x, contact, railSouth, x, contact, railNorth, .016, 4).name = 'wire'
      for (let z = firstPortal - 45; z < railNorth; z += 45) for (let i = 0; i < 4; i++) {
        const at = (t: number) => contact + 1.15 - 2.6 * t * (1 - t)
        rod(g, wire, x, at(i / 4), z + i * 11.25, x, at((i + 1) / 4), z + (i + 1) * 11.25, .02, 4).name = 'wire'
        if (z + 22 > southEnd - 26 && z + 22 < northEnd + 26 && i) rod(g, wire, x, contact, z + i * 11.25, x, at(i / 4), z + i * 11.25, .009, 3).name = 'wire'
      }
    }
    for (let z = firstPortal, k = 0; z <= railNorth; z += 45, k++) {
      const top = level + height + 3.1, [a, b] = mast
      for (const x of mast) lattice(g, k % 3 === 1 ? redLead : steel, x, level - .4, top + .5, z)
      for (const y of [top - .55, top]) box(g, steel, (a + b) / 2, y, z, b - a, .1, .24).name = 'steel'
      const n = Math.round((b - a) / .75)
      for (let i = 0; i < n; i++) {
        const x = a + (i + .5) * (b - a) / n
        box(g, steel, x, top - .275, z, .055, .78, .16, 0, 0, i % 2 ? .9 : -.9).name = 'steel'
      }
      for (const x of tracks) {
        rod(g, enamel, x, top - .55, z, x, top - 1, z, .05, 6)
        rod(g, steel, x - 1.1, top - .6, z, x - 1.1, level + height + 1.35, z, .035, 5).name = 'steel'
        rod(g, steel, x - 1.1, level + height + 1.35, z, x, level + height + 1.12, z, .022, 4).name = 'steel'
      }
    }
  }
  for (const [x, top] of barriers) {
    const bottom = level - .4, height = top - bottom
    if (x > lines[0].deck[0] + 1) {
      chainLink(g, x, bottom, top)
      continue
    }
    for (let z = railSouth; z < railNorth; z += 4) {
      box(g, panel, x, bottom + height / 2, z + 2, .07, height, 3.94).name = 'panel'
      if (z < southEnd - 36 || z > northEnd + 36) continue
      box(g, post, x, bottom + height / 2, z, .13, height + .06, .12)
      box(g, frame, x, bottom + height / 2, z + 2, .1, height, .05)
    }
    for (const y of [top, top - .46, top - 1.14]) box(g, frame, x, y, middle, y === top ? .15 : .1, .05, length)
  }
  // The viaduct stays as wide as in the middle where track 4 bends away from them.
  box(g, slab, eastEdge + 2.9, level - .75, middle, 6.4, .5, length)
  // All the railways run on into the haze.
  for (const side of [-1, 1] as Side[]) {
    box(g, ballast, -20.4, level - .4, (side > 0 ? railNorth : railSouth) + side * 70, 57.4, .5, 140)
  }
}
