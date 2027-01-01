import { Group, type Material } from 'three'
import { hazardBand, roofing } from './canopy'
import { lightbox, pier, pierX } from './climb'
import { barrier, outOfUse } from './deck'
import { climb, hallLines, islands, overhead, riser, risen, shellLines, sobu, type Island, type Riser } from './layout'
import { block, box, label, once, paint, panel, random, rod } from './parts'
import { liftDoors, upSign } from './sobuArt'
import { group, rect, sheet, txt, white } from './stationArt'

// What else leads up or down from the platforms. The escalators and the lifts
// stand where the real ones do, but are out of use. Nobody gets past the barriers.
const steel = paint(0x8b8f8d, .45, .55)
const sheetMetal = paint(0x9fa4a4, .36, .7)
const groove = paint(0x4a4e50, .5, .6)
const trim = paint(0x8f9492, .42, .5)
const wall = paint(0xd3d3ca, .56, .08)
const pale = paint(0xc9cac3, .7, .03)
const rubber = paint(0x1b1c1d, .6, .06)
const yellow = paint(0xe2b21c, .58, .04)
const glass = paint(0xc4d4d6, .2, .1, .25)
const panes = paint(0xaebcc2, .3, .3)
const tube = paint(0xe6fcff, .29, .07, 6.7)
const dark = paint(0x23282a, .5, .3)

const {flat, slope, run, length} = riser
const {deck} = sobu
const pitch = Math.atan(slope)
// The cladding reaches down to the floor up to here. Beyond, the truss is in the open.
const closed = 7.5
const under = (d: number) => Math.min(deck, (d - flat) * slope) - 1

function escalator(g: Group, island: Island, up: Riser) {
  const {foot, dir, number} = up
  // Two narrow ones side by side lead to platform 6.
  const twin = number === 6, half = twin ? 1.22 : .84
  const lanes = twin ? [-.58, .58] : [0], wide = twin ? .62 : 1
  const at = (d: number) => foot + dir * d, y = (d: number) => risen(up, at(d))
  // A part that runs along the slope between two distances from the foot
  const along = (to: Group, mat: Material, x: number, a: number, b: number, high: number, w: number, h: number) => {
    const y1 = y(a), y2 = y(b)
    return box(to, mat, x, (y1 + y2) / 2 + high, at((a + b) / 2), w, h, Math.hypot(b - a, y2 - y1) + .01, -dir * Math.atan2(y2 - y1, b - a))
  }
  const parts = [[-.3, flat], [flat, run], [run, length]]
  const ribs = Math.round(wide / .0707), slats = Math.round(wide / .11)
  for (const c of lanes) {
    box(g, sheetMetal, c, .006, at(.1), wide + .04, .012, .8)
    for (let k = 0; k < ribs; k++) box(g, groove, c + (k - (ribs - 1) / 2) * .0707, .0135, at(.34), .018, .004, .3)
    for (let d = .55; d < length - .8; d += .4) {
      const top = y(d + .2) + .01
      box(g, groove, c, top - .1, at(d + .2), wide, .2, .4)
      for (let k = 0; k < slats; k++) box(g, sheetMetal, c + (k - (slats - 1) / 2) * .11, top + .003, at(d + .2), .05, .006, .39)
      for (const s of [-1, 1]) box(g, yellow, c + s * (wide / 2 - .022), top + .004, at(d + .2), .03, .008, .39)
      box(g, yellow, c, top + .004, at(d + .02), wide - .06, .008, .026)
    }
    for (const s of [-1, 1]) for (const [a, b] of parts) {
      const x = c + s * (wide / 2 + .06)
      along(g, sheetMetal, x - s * .01, a, b, .14, .06, .3)
      along(g, panes, x + s * .005, a, b, .56, .02, .58)
      along(g, sheetMetal, x, a, b, .86, .06, .05)
      along(g, rubber, x, a, b, .91, .08, .05)
    }
  }
  // Level sheets between the balustrades and the cladding, and between both lanes
  const inner = lanes[lanes.length - 1] + wide / 2 + .05
  for (const [a, b] of parts) {
    for (const s of [-1, 1]) along(g, sheetMetal, s * (inner + half) / 2, a, b, .28, half - inner + .01, .03)
    if (twin) along(g, sheetMetal, 0, a, b, .28, 2 * (.58 - wide / 2 - .05), .03)
  }
  for (const s of [-1, 1]) {
    const outline = [[-.3, 0], [closed, 0], [closed, under(closed)], [run, under(run)], [length, under(length)],
      [length, deck + .28], [run, deck + .28], [flat, .28], [-.3, .28]]
    panel(g, wall, outline.map(([d, h]) => [at(d), h]), s * half, .05, 'x')
    along(g, trim, s * half, flat, run, .3, .09, .04)
    for (let d = 1.2; d < closed; d += 1.2) {
      const top = Math.min(3.4, y(d) + .26)
      box(g, trim, s * (half + .028), top / 2, at(d), .006, top, .012)
    }
    box(g, trim, s * (half + .03), .1, at(closed / 2 - .15), .012, .2, closed + .28)
  }
  const a = closed, span = run - a, mid = (a + run) / 2
  box(g, pale, 0, (under(a) + under(run)) / 2, at(mid), 2 * half, .06, span / Math.cos(pitch), -dir * pitch)
  box(g, pale, 0, under(length), at((run + length) / 2), 2 * half, .06, length - run)
  box(g, wall, 0, under(a) / 2, at(a - .03), 2 * half, under(a), .05)
  box(g, wall, 0, .14, at(-.3), 2 * half, .28, .05)
  block(0, at((a - .8) / 2), 2 * half + .06, a + .9)
  // A trestle carries the truss further up.
  const leg = at(a + 1.7), head = under(a + 1.7)
  for (const s of [-1, 1]) {
    box(g, steel, s * (half + .14), head / 2, leg, .16, head, .16)
    box(g, steel, s * (half + .14), .02, leg, .34, .04, .34)
    block(s * (half + .14), leg, .2, .2)
  }
  box(g, steel, 0, head - .08, leg, 2 * half + .44, .16, .2)
  barrier(g, at(-.66), dir, once('closed/escalator', () => outOfUse('エスカレーター点検中', 'Escalator under inspection')), twin ? 1.14 : .74)
  const z = at(-.9)
  lightbox(g, upSign(number), 2.86, z, 2.56, .4, .24)
  for (const x of [-.42, .42]) rod(g, steel, x, 3.09, z, x, overhead(island, x, z) - .1, z, .02, 8)

  // Through the roof it runs between walls with a ribbon of windows.
  const shelter = new Group()
  shelter.name = 'housing'
  g.add(shelter)
  const from = 4.1, to = length - .6, x = climb.half + .08
  const top = (d: number) => Math.min(deck, (d - flat) * slope) + 2.92
  const low = (d: number) => Math.max(4.25, under(d) + .2)
  for (const s of [-1, 1]) {
    const knee = flat + 5.05 / slope
    panel(shelter, wall, [[from, 4.25], [knee, 4.25], [run, low(run)], [to, low(to)], [to, top(to)], [run, top(run)], [from, top(from)]]
      .map(([d, h]) => [at(d), h]), s * x, .08, 'x')
    for (let i = 0; i < 6; i++) {
      const d1 = 7 + i * 1.3, d2 = d1 + 1.2
      panel(shelter, glass, [[d1, top(d1) - 1.7], [d2, top(d2) - 1.7], [d2, top(d2) - .8], [d1, top(d1) - .8]].map(([d, h]) => [at(d), h]), s * x, .104, 'x')
    }
    // Sheeting closes the gap between the cladding of the truss and the roof.
    box(shelter, pale, s * (half + x) / 2, 4.27, at((from + knee) / 2), x - half, .05, knee - from)
  }
  const tilt = (high: number, mat: Material, w: number, h: number) => {
    const d = (from + run) / 2
    box(shelter, mat, 0, (top(from) + top(run)) / 2 + high, at(d), w, h, (run - from) / Math.cos(pitch) + .04, -dir * pitch)
    box(shelter, mat, 0, top(run) + high, at((run + to) / 2), w, h, to - run + .02)
  }
  tilt(.05, pale, 2 * x + .2, .08)
  tilt(.12, roofing(), 2 * x + .36, .05)
  for (const d of [6.2, 9.4, 12.6]) for (const s of [-1, 1]) {
    box(shelter, tube, s * 1.1, top(d) - .07, at(d), .05, .035, 1.3, -dir * pitch)
  }
}

// A free-standing shaft with its doors towards the nearer stairs
function lift(g: Group, z: number) {
  const half = 1.05, high = 3
  block(0, z, 2 * half + .1, 2 * half + .1, high)
  const shaft = group(g, 0, 0, z)
  box(shaft, panes, 0, high / 2, 0, 2 * half - .1, high, 2 * half - .1)
  for (const x of [-1, 1]) for (const s of [-1, 1]) box(shaft, steel, x * half, high / 2, s * half, .12, high, .12)
  for (const y of [.1, 1.1, 2.1, high]) box(shaft, steel, 0, y, 0, 2 * half + .08, .09, 2 * half + .08)
  box(shaft, dark, 0, 1.32, -(half + .02), 1.74, 2.58, .1)
  sheet(shaft, liftDoors(), 0, 1.3, -(half + .076), 1.56, 2.42, Math.PI)
  const print = once('lift/closed', () => label(768, 256, c => {
    rect(c, '#fbbd00', 0, 0, 768, 256)
    rect(c, '#181815', 20, 20, 216, 216, 18)
    txt(c, 'EV', 128, 132, 128, white, 800)
    txt(c, 'エレベーター', 500, 74, 78, '#181815', 800)
    txt(c, '点検中', 500, 148, 60, '#b5281b', 800)
    txt(c, 'Elevator closed', 500, 212, 44, '#181815')
  }, .4))
  for (const s of [-1, 1]) {
    box(shaft, dark, 0, 2.8, s * (half + .1), 1.3, .47, .1)
    sheet(shaft, print, 0, 2.8, s * (half + .156), 1.26, .42, s < 0 ? Math.PI : 0)
  }
}

// The passage from the escalator at car 2 of platform 3/4 to the large hall.
// Posts carry it above the roof of the platform.
function corridor(g: Group) {
  const box3 = new Group()
  box3.name = 'housing'
  g.add(box3)
  const from = -48, to = sobu.z - 50.3 - .1, middle = (from + to) / 2, long = to - from, x = 1.95
  box(box3, pale, 0, deck - .16, middle, 2 * x, .3, long)
  box(box3, roofing(), 0, deck + 3.05, middle, 2 * x + .3, .08, long + .2)
  for (const s of [-1, 1]) {
    box(box3, wall, s * x, deck + 1.35, middle, .1, 3.3, long)
    for (let z = from + 1; z < to - 1.4; z += 1.5) box(box3, glass, s * x, deck + 1.62, z + .7, .13, .95, 1.34)
    box(box3, trim, s * (x + .06), deck - .2, middle, .06, .3, long)
    for (const z of [-47.6, -40]) box(box3, steel, s * 1.72, (4.35 + deck - .3) / 2, z, .24, deck - .3 - 4.35, .24)
  }
}

export function buildFacilities(root: Group, island: Island) {
  const g = new Group()
  g.name = 'facilities'
  root.add(g)
  for (const up of island.risers) escalator(g, island, up)
  lift(g, island.lift)
  const second = island !== islands[0]
  for (const z of second ? [...hallLines, ...shellLines] : shellLines) for (const x of [-pierX, pierX]) pier(g, x, z, hazardBand())
  if (second) corridor(g)
}

// By 2126 the walls above the roofs are gone. The steps have rusted in place under rubble.
export function ruinFacilities(root: Group, {seed, risers}: Island) {
  const g = root.children.find(o => o.name === 'facilities')
  if (!g) return
  const rand = random(3301 + seed)
  const rust = paint(0x6b3f27, .88, .38), stones = [0x6d6a5f, 0x8b8272, 0x57554b].map(c => paint(c, .96, .01))
  for (const o of [...g.children]) {
    if (o.name === 'housing') o.visible = false
    else if (o.scale.y < .02 && rand() < .3) o.visible = false
  }
  for (const up of risers) {
    const at = (d: number) => up.foot + up.dir * d
    const spread = up.number === 6 ? 2.6 : 1
    for (let i = 0; i < 24 * spread; i++) {
      const d = .4 + rand() * 9, size = .1 + rand() * .28
      box(g as Group, stones[i % 3], (rand() * .7 - .35) * spread, risen(up, at(d)) + size * .3, at(d), size * 1.4, size * .5, size, rand() * .6 - .3, rand() * 3, rand() * .5 - .25)
    }
    for (const s of [-1, 1]) rod(g as Group, rust, s * .5, risen(up, at(5)) + .9, at(5), s * .2, risen(up, at(2)) + .25, at(2), .03, 6)
  }
}
