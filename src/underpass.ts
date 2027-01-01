import { Group } from 'three'
import { deckTiles } from './deck'
import { islands, stairs, subway } from './layout'
import { box, label, paint, rod } from './parts'
import { lines, rect, sheet } from './stationArt'
import { paving } from './surface'

const {length, height, reach} = subway
const floor = stairs.floor
const ceiling = floor + height
const bay = 1.54

function tiles() {
  return label(768, 1230, c => {
    rect(c, '#8f8b80', 0, 0, 768, 1230)
    const w = 768 / 10, h = 1230 / 16
    for (let y = 0; y < 16; y++) for (let x = 0; x < 10; x++) {
      const tone = (x * 7 + y * 13 + x * y * 5) % 9
      rect(c, y === 6 ? lines.yamanote.color : y === 7 ? lines.keihin.color :
        y === 15 ? '#5d5b56' : `hsl(${43 + tone},17%,${80 + tone * .7}%)`,
        x * w + 2, y * h + 2, w - 4, h - 4)
      rect(c, '#ffffff38', x * w + 3, y * h + 3, w - 7, 4)
    }
  })
}

// The stairs down are fenced off. This is what can be made out at their foot
// from up there, also in a jump and across the parapets: the end of a passage.
export function buildUnderpass(root: Group) {
  const g = new Group()
  g.name = 'subway'
  root.add(g)
  const ground = deckTiles('floor')
  const white = paint(0xd9d8cf, .74, .04)
  const steel = paint(0x999997, .3, .78)
  const dark = paint(0x3d4142, .7, .3)
  const yellow = paint(0xe0ab26, .55, .08)
  const wall = tiles()
  const plate = (x: number, z: number, w: number, d: number) => box(g, yellow, x, floor + .004, z, w, .009, d)

  for (const {x, inner, pits} of islands) for (const {head, kind} of pits) {
    if (kind !== 'stairs') continue
    const north = head - stairs.foot, south = north - length, middle = (south + north) / 2
    // The passage ended just past the stairs on the outside and ran on below
    // the tracks on the inside.
    const outward = -inner
    const end = x + outward * reach
    const width = 2 * bay, centre = end - outward * bay
    paving(g, ground, centre, middle, width, north - south, 3.54, floor)
    for (const i of [.5, 1.5]) sheet(g, wall, end - outward * i * bay, floor + height / 2, south, bay, height)
    sheet(g, wall, end, floor + height / 2, middle, north - south, height, -outward * Math.PI / 2)
    rod(g, steel, end - outward * .25, floor + .88, south + .075, end - outward * width, floor + .88, south + .075, .022, 10)

    // Tactile guidance from the stairs towards the other platform.
    const branch = width - Math.abs(end - x)
    plate(x - outward * branch / 2, middle - .4, branch, .29)
    plate(x, (middle + north) / 2 - .06, .29, north - middle + .22)
    plate(x, north - .16, 2 * stairs.half - .2, .29)
    for (const z of [south + .1, north - .1]) box(g, dark, centre, floor + .003, z, width, .005, .09)

    for (const s of [-1, 1]) box(g, steel, x + s * (stairs.half + .06), floor + height / 2, north - .012, .13, height, .07)
    // The back of the sign above the last step, and the slab over the flight,
    // which slopes down to the ceiling.
    box(g, dark, x, ceiling - .21, north - .02, 2 * stairs.half - .06, .37, .06)
    box(g, white, x, ceiling + .09, north + .1, 2 * stairs.half + .2, .18, .4)
    const rise = -1.72 - ceiling, run = head - stairs.opening + .1 - north
    box(g, white, x, (ceiling - 1.72) / 2 + .055, north + run / 2, 2 * stairs.half + .04, .1, Math.hypot(rise, run) + .12,
      -Math.atan2(rise, run))
  }
}
