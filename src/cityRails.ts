import { Group } from 'three'
import { eastEdge, type Side } from './layout'
import { box, paint, rod } from './parts'

// East of platform 4 run the two tracks of the Ueno-Tokyo Line and, beyond
// them, those of the Tōhoku Shinkansen. No train of either stops here. A noise
// barrier hides most of both from the lower platforms, so they stay simple.
export const level = -1.1
export const lines = [
  {tracks: [-27.3, -31.3], gauge: 1.067, deck: [-34, eastEdge - .2], mast: [-34.35, -25.35], wire: 4},
  {tracks: [-40.5, -45.8], gauge: 1.435, deck: [-48.9, -37.6], mast: [-48.5, -37.9], wire: 3.9},
]
const end = 180, far = 330
export const barriers: [x: number, top: number][] = [[eastEdge - .3, 1.2], [-34.15, .3], [-37.45, .3], [-49, .9]]

const slab = paint(0xa6a399, .9, .03)
const ballast = paint(0x6b6257, .95, .03)
const sleeper = paint(0x8b877c, .92, .03)
const rust = paint(0x6d4a35, .7, .45)
const bright = paint(0xa4a8a6, .28, .8)
const panel = paint(0x93a0a3, .42, .2)
const frame = paint(0x6e787a, .5, .45)
const post = paint(0x7c8384, .5, .5)
const steel = paint(0x85867e, .42, .64)
const wire = paint(0x302823, .46, .53)
const enamel = paint(0xcac8ae, .29, .04)

export function buildMainLines(scene: Group) {
  const g = new Group()
  g.name = 'main lines'
  scene.add(g)
  for (const {tracks, gauge, deck: [from, to], mast, wire: height} of lines) {
    const middle = (from + to) / 2, width = to - from
    box(g, slab, middle, level - .62, 0, width, .5, 2 * end)
    for (const x of tracks) {
      box(g, ballast, x, level - .28, 0, 3, .2, 2 * end)
      for (let z = -72; z < 72; z += 1.2) box(g, sleeper, x, level - .17, z, gauge + 1, .08, .26)
      for (const s of [-1, 1]) {
        box(g, rust, x + s * (gauge / 2 + .034), level - .08, 0, .064, .13, 2 * end)
        box(g, bright, x + s * (gauge / 2 + .034), level, 0, .05, .012, 2 * end)
      }
      // Each span sags between two portals.
      const contact = level + height + 1.1
      rod(g, wire, x, contact, -end, x, contact, end, .016, 4).name = 'wire'
      for (let z = -end; z < end; z += 45) for (let i = 0; i < 4; i++) {
        const at = (t: number) => contact + 1.15 - 2.6 * t * (1 - t)
        rod(g, wire, x, at(i / 4), z + i * 11.25, x, at((i + 1) / 4), z + (i + 1) * 11.25, .02, 4).name = 'wire'
        if (Math.abs(z + 22) < 80 && i) rod(g, wire, x, contact, z + i * 11.25, x, at(i / 4), z + i * 11.25, .009, 3).name = 'wire'
      }
    }
    for (let z = -end; z <= end; z += 45) {
      const top = level + height + 3.1, [a, b] = mast
      for (const x of mast) rod(g, steel, x, level - .4, z, x, top + .5, z, .15, 8).name = 'steel'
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
    for (let z = -end; z < end; z += 4) {
      box(g, panel, x, bottom + height / 2, z + 2, .07, height, 3.94).name = 'panel'
      if (Math.abs(z) > 90) continue
      box(g, post, x, bottom + height / 2, z, .13, height + .06, .12)
      box(g, frame, x, bottom + height / 2, z + 2, .1, height, .05)
    }
    for (const y of [top, top - .46, top - 1.14]) box(g, frame, x, y, 0, y === top ? .15 : .1, .05, 2 * end)
  }
  // All the railways run on into the haze.
  for (const side of [-1, 1] as Side[]) {
    box(g, ballast, -20.4, level - .4, side * (end + far) / 2, 57.4, .5, far - end)
  }
}
