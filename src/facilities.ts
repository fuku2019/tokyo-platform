import { Group, type Material } from 'three'
import { roofing } from './canopy'
import { lightbox } from './climb'
import { hallX, pier, pierX, post } from './pier'
import { barrier, outOfUse } from './deck'
import { climb, columnX, hallPiers, inFlight, islands, mezzanines, passesUnder, riser, risen, shellLines, sobu, twin, type Island, type Riser, type Room } from './layout'
import { block, box, label, once, paint, panel, random, rod, slab } from './parts'
import { liftDoors, upSign } from './sobuArt'
import { exitStrip } from './sobuShops'
import { group, rect, sheet, txt, white as paper } from './stationArt'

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
const brushed = paint(0xb9bcba, .4, .45)
const white = paint(0xdadbd6, .5, .06)
const blue = paint(0x8fc0d8, .5, .05)
const pool = paint(0x6fa6b4, .55, .1)
const slate = paint(0x77807a, .8, .05)

const {flat, slope, run, length} = riser
const {deck} = sobu
const pitch = Math.atan(slope)
// The cladding reaches down to the floor up to here. Beyond, the truss is in the open.
const closed = 7.5
const under = (d: number) => Math.min(deck, (d - flat) * slope) - 1

// Two lanes side by side begin between two posts on low walls, which carry the sign.
// Hoops of steel pipe keep the two queues apart.
function entrance(g: Group, at: (d: number) => number, number: 5 | 6) {
  const hoop = (x: number, a: number, b: number, high: number) => {
    const r = .07
    for (const d of [a, b]) rod(g, sheetMetal, x, 0, at(d), x, high - r, at(d), .019, 10)
    for (const [d, s] of [[a, 1], [b, -1]]) rod(g, sheetMetal, x, high - r, at(d), x, high, at(d + s * r), .019, 10)
    for (const y of [high, high - .22]) rod(g, sheetMetal, x, y, at(a + (y === high ? r : 0)), x, y, at(b - (y === high ? r : 0)), .019, 10)
    for (let d = a + .14; d < b - .1; d += .14) rod(g, sheetMetal, x, .12, at(d), x, high - .22, at(d), .008, 6)
    rod(g, sheetMetal, x, .12, at(a), x, .12, at(b), .012, 8)
  }
  const x = twin.half + .17
  for (const s of [-1, 1]) {
    box(g, brushed, s * x, .57, at(-.1), .34, 1.14, 1.24)
    box(g, dark, s * x, 1.155, at(-.1), .37, .035, 1.27)
    slab(g, white, s * x, 2.2, at(-.34), .3, 2.06, .3, .03)
    hoop(s * (x - .03), -1.25, -.8, .82)
    // Cream walls with a pale blue line on both faces close the sides up to the roof.
    box(g, wall, s * (twin.half + .03), 1.71, at((closed - .25) / 2), .05, 3.42, closed + .25)
    for (const [y, h] of [[1.39, .05], [1.51, .12]]) box(g, blue, s * (twin.half + .03), y, at((closed - .2) / 2), .056, h, closed + .2)
  }
  hoop(0, -1.6, -.72, .95)
  block(0, at(-1.16), .06, .88)
  for (const s of [-1, 1]) block(s * (x - .03), at(-1.02), .06, .45)
  lightbox(g, upSign(number), 2.66, at(-.65), 3.5, .32, .1)
  rod(g, white, -x, 2.96, at(-.34), x, 2.96, at(-.34), .03, 10)
  for (const t of [-.5, .58]) {
    box(g, dark, t, 2.91, at(-.6), .06, .18, .06)
    box(g, dark, t, 2.98, at(-.48), .06, .05, .3)
  }
  slab(g, dark, .9, 3.06, at(-.36), .28, .2, .22, .02)
}

function escalator(g: Group, up: Riser) {
  const {foot, dir, number} = up
  const {half, lanes, wide} = twin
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
  const inner = lanes[1] + wide / 2 + .05
  for (const [a, b] of parts) {
    for (const s of [-1, 1]) along(g, sheetMetal, s * (inner + half) / 2, a, b, .28, half - inner + .01, .03)
    along(g, sheetMetal, 0, a, b, .28, 2 * (lanes[1] - wide / 2 - .05), .03)
  }
  for (const s of [-1, 1]) {
    const outline = [[-.3, 0], [closed, 0], [closed, under(closed)], [run, under(run)], [length, under(length)],
      [length, deck + .28], [run, deck + .28], [flat, .28], [-.3, .28]]
    panel(g, wall, outline.map(([d, h]) => [at(d), h]), s * half, .05, 'x')
    along(g, trim, s * half, flat, run, .3, .09, .04)
  }
  const a = closed, span = run - a, mid = (a + run) / 2
  box(g, pale, 0, (under(a) + under(run)) / 2, at(mid), 2 * half, .06, span / Math.cos(pitch), -dir * pitch)
  box(g, pale, 0, under(length), at((run + length) / 2), 2 * half, .06, length - run)
  box(g, wall, 0, under(a) / 2, at(a - .03), 2 * half, under(a), .05)
  box(g, wall, 0, .14, at(-.3), 2 * half, .28, .05)
  block(0, at((a - .75) / 2), 3.6, a + .85)
  // A trestle carries the truss further up.
  const leg = at(a + 1.7), head = under(a + 1.7)
  for (const s of [-1, 1]) {
    box(g, steel, s * (half + .14), head / 2, leg, .16, head, .16)
    box(g, steel, s * (half + .14), .02, leg, .34, .04, .34)
    block(s * (half + .14), leg, .2, .2)
  }
  box(g, steel, 0, head - .08, leg, 2 * half + .44, .16, .2)
  // The notice hangs above the hoops, which would hide it.
  barrier(g, at(-.45), dir, once('closed/escalator', () => outOfUse('エスカレーター点検中', 'Escalator under inspection')), 1.36, 1.3)
  entrance(g, at, number)

  // Through the roof it runs between walls with a ribbon of windows.
  const shelter = new Group()
  shelter.name = 'housing'
  g.add(shelter)
  const from = riser.shaft, to = length - .6, x = half + .04, sill = 3.4
  const top = (d: number) => Math.min(deck, (d - flat) * slope) + 2.92
  const low = (d: number) => Math.max(sill, under(d) + .2)
  for (const s of [-1, 1]) {
    const knee = flat + (sill + .8) / slope
    panel(shelter, wall, [[from, sill], [knee, sill], [run, low(run)], [to, low(to)], [to, top(to)], [run, top(run)], [from, top(from)]]
      .map(([d, h]) => [at(d), h]), s * x, .08, 'x')
    for (let i = 0; i < 6; i++) {
      const d1 = 7 + i * 1.3, d2 = d1 + 1.2
      panel(shelter, glass, [[d1, top(d1) - 1.7], [d2, top(d2) - 1.7], [d2, top(d2) - .8], [d1, top(d1) - .8]].map(([d, h]) => [at(d), h]), s * x, .104, 'x')
    }
    // Sheeting closes the gap between the cladding of the truss and the roof.
    if (x > half + .1) box(shelter, pale, s * (half + x) / 2, sill + .02, at((from + knee) / 2), x - half, .05, knee - from)
  }
  // A board closes the front between the two roofs.
  box(shelter, wall, 0, (sill + top(from)) / 2 + .02, at(from), 2 * x, top(from) - sill + .1, .06)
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
    txt(c, 'EV', 128, 132, 128, paper, 800)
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
  const from = -48, to = sobu.z - sobu.wings[0].to - .1, middle = (from + to) / 2, long = to - from, x = 1.95
  box(box3, pale, 0, deck - .16, middle, 2 * x, .3, long)
  box(box3, roofing(), 0, deck + 3.05, middle, 2 * x + .3, .08, long + .2)
  for (const s of [-1, 1]) {
    box(box3, wall, s * x, deck + 1.35, middle, .1, 3.3, long)
    for (let z = from + 1; z < to - 1.4; z += 1.5) box(box3, glass, s * x, deck + 1.62, z + .7, .13, .95, 1.34)
    box(box3, trim, s * (x + .06), deck - .2, middle, .06, .3, long)
    for (const z of [-44.9, -37.6]) box(box3, steel, s * 1.72, (3.45 + deck - .3) / 2, z, .24, deck - .3 - 3.45, .24)
  }
}

// The official plan of the station and the 3D city model show closed rooms at the ends of the platforms.
function room(g: Group, {from, to, half, high}: Room, north: boolean) {
  const hut = group(g, 0, 0, (from + to) / 2), long = to - from
  hut.userData.rigid = true
  box(hut, wall, 0, high / 2, 0, 2 * half, high, long)
  box(hut, dark, 0, .09, 0, 2 * half + .03, .18, long + .03)
  box(hut, trim, 0, high + .05, 0, 2 * half + .24, .12, long + .24)
  for (const s of [-1, 1]) {
    for (let z = -long / 2 + 1.2; z < long / 2 - .3; z += 1.2) box(hut, trim, s * (half + .003), high / 2 + .09, z, .012, high - .18, .02)
    for (const z of [-.3, .3]) {
      box(hut, trim, s * (half + .012), 2.05, z * long, .03, .36, .7)
      for (let k = 0; k < 5; k++) box(hut, groove, s * (half + .029), 1.92 + k * .065, z * long, .006, .025, .62)
    }
  }
  // Its door faces along the platform.
  const front = group(hut, 0, 0, (north ? -1 : 1) * long / 2, north ? Math.PI : 0)
  box(front, trim, 0, 1.05, .012, .96, 2.1, .03)
  box(front, brushed, 0, 1.03, .03, .84, 2, .02)
  rod(front, steel, .33, .98, .07, .33, 1.12, .07, .012, 8)
  for (const y of [.98, 1.12]) rod(front, steel, .33, y, .035, .33, y, .07, .01, 6)
  sheet(front, once('room/door', () => label(256, 96, c => {
    rect(c, paper, 0, 0, 256, 96)
    txt(c, '関係者以外', 128, 30, 32)
    txt(c, '立入禁止', 128, 68, 36, '#c2201c', 800)
  })), 0, 1.5, .044, .32, .12)
  block(0, (from + to) / 2, 2 * half + .1, long + .1)
}

// Above one of them stands another storey: a plain one in the south of platform 1/2,
// and one over the north of platform 3/4 that passengers walk under. Both follow the
// city model, and the second one a panorama of 2019 as well.
const boards = (colors: string[]) => once('storey/' + colors[0], () => label(512, 640, c => {
  rect(c, colors[0], 0, 0, 512, 640)
  for (let x = 0; x < 512; x += 16) {
    rect(c, colors[1], x, 0, 5, 640)
    rect(c, colors[2], x + 12, 0, 3, 640)
  }
  const grime = c.createLinearGradient(0, 430, 0, 640)
  grime.addColorStop(0, '#6f6a5c00')
  grime.addColorStop(1, '#6f6a5c50')
  c.fillStyle = grime
  c.fillRect(0, 430, 512, 210)
}, .03))
const blinds = () => once('storey/blinds', () => label(384, 272, c => {
  rect(c, '#dfe1dc', 0, 0, 384, 272)
  for (const x of [14, 199]) {
    rect(c, '#8d887a', x, 14, 171, 244)
    for (let y = 18; y < 256; y += 11) rect(c, '#b9b29f', x, y, 171, 7)
  }
}, .05))
function storey(g: Group, {storey: {from, to, half, low, high}, seed}: Island) {
  const middle = (from + to) / 2, long = to - from, tall = high - low
  const hut = group(g, 0, 0, middle)
  hut.name = 'storey'
  hut.userData.rigid = true
  box(hut, dark, 0, (low + high) / 2, 0, 2 * half - .05, tall - .02, long - .05)
  const print = boards(seed ? ['#c9ccca', '#dfe2e0', '#a5a9a7'] : ['#d6cfbd', '#e6e0d0', '#b5ad99'])
  for (const [x, z, turn, wide] of [[half, 0, 1, long], [-half, 0, -1, long], [0, long / 2, 0, 2 * half], [0, -long / 2, 2, 2 * half]]) {
    const side = group(hut, x, (low + high) / 2, z, turn * Math.PI / 2), n = Math.round(wide / 2.1)
    for (let i = 0; i < n; i++) sheet(side, print, (i + .5 - n / 2) * wide / n, 0, 0, wide / n, tall).name = 'panel'
  }
  box(hut, seed ? dark : trim, 0, high + .04, 0, 2 * half + .2, .14, long + .2)
  box(hut, seed ? slate : wall, 0, high + .12, 0, 2 * half + .1, .03, long + .1)
  if (!seed) return
  for (const z of [-4.2, 0, 4.2]) {
    const pane = group(hut, half, low + 1.62, z, Math.PI / 2)
    box(pane, trim, 0, 0, .02, 1.62, 1.16, .05)
    sheet(pane, blinds(), 0, 0, .048, 1.52, 1.07)
  }
  for (const z of [-2.1, 2.1, 6]) {
    rod(hut, wall, half + .08, low + .1, z, half + .08, high - .3, z, .05, 8)
    rod(hut, wall, half + .08, high - .3, z, half - .02, high - .16, z, .05, 8)
    for (const y of [low + .7, high - .9]) box(hut, trim, half + .05, y, z, .11, .04, .13)
  }
  // The eaves below it, with lamps and the posts that carry it
  const out = half + .56
  box(hut, paint(0x5b564d, .8, .1), 0, low - .08, 0, 2 * out, .07, long + .5)
  for (const s of [-1, 1]) {
    box(hut, pool, s * out, low - .05, 0, .04, .18, long + .54)
    box(hut, pool, s * (half + .28), low + .08, 0, .6, .03, long + .54, 0, 0, -s * .2)
    box(hut, pool, 0, low - .05, s * (long / 2 + .25), 2 * out, .18, .04)
    for (const z of [-4.2, 0, 4.2]) {
      box(hut, brushed, s * (half + .2), low - .16, z, .14, .1, 1.3).name = 'lamp'
      rod(hut, tube, s * (half + .2), low - .225, z - .6, s * (half + .2), low - .225, z + .6, .018, 8).name = 'lamp'
    }
    for (const z of [from + .8, from + 4.1]) {
      const post = group(g, s * columnX, 0, z)
      post.userData.rigid = true
      box(post, trim, 0, (low - .1) / 2, 0, .17, low - .1, .17)
      box(post, dark, 0, .09, 0, .26, .18, .26)
      block(s * columnX, z, .26, .26)
    }
  }
}

export function buildFacilities(root: Group, island: Island) {
  const g = new Group()
  g.name = 'facilities'
  root.add(g)
  for (const up of island.risers) escalator(g, up)
  lift(g, island.lift)
  for (const r of island.rooms) room(g, r, r.from > 0)
  storey(g, island)
  const second = island !== islands[0]
  for (const z of shellLines) for (const s of [-1, 1]) {
    if (inFlight(island, z)) post(g, s, z, sobu.underside)
    else pier(g, s * pierX, z)
  }
  for (const [s, z] of hallPiers[second ? 1 : 0]) {
    if (inFlight(island, z)) {
      post(g, s, z, 6.955)
      continue
    }
    // Frames case those that stand in the corridors.
    const cased = !passesUnder(island, z) || mezzanines.some(m => m.island === island && m.frames.some(at => Math.abs(at - z) < .2))
    pier(g, s * hallX, z, cased ? 6.955 : climb.soffit + .16)
    // Whoever walks towards the escalators down finds a yellow strip on the piers beside them.
    for (const {head, dir} of island.pits) {
      const d = (z - head) * dir
      if (d > 0 && d < 5) sheet(g, exitStrip(s * dir < 0), s * hallX, 1.35, z - dir * .36, .3, 1.2, dir > 0 ? Math.PI : 0)
    }
  }
  if (second) corridor(g)
}

// By 2126 the walls above the roofs are gone. The steps have rusted in place under rubble.
export function ruinFacilities(root: Group, {seed, risers}: Island) {
  const g = root.children.find(o => o.name === 'facilities')
  if (!g) return
  const rand = random(3301 + seed)
  const rust = paint(0x6b3f27, .88, .38), stones = [0x6d6a5f, 0x8b8272, 0x57554b].map(c => paint(c, .96, .01))
  for (const o of [...g.children]) {
    // Its boards have come off here and there, and the lamps are gone.
    if (o.name === 'storey') o.traverse(m => {
      if (m.name === 'lamp' || m.name === 'panel' && rand() < .24) m.visible = false
    })
    if (o.name === 'housing') o.visible = false
    else if (o.scale.y < .02 && rand() < .3) o.visible = false
  }
  for (const up of risers) {
    const at = (d: number) => up.foot + up.dir * d
    for (let i = 0; i < 62; i++) {
      const d = .4 + rand() * 9, size = .1 + rand() * .28
      box(g as Group, stones[i % 3], (rand() * .7 - .35) * 2.6, risen(up, at(d)) + size * .3, at(d), size * 1.4, size * .5, size, rand() * .6 - .3, rand() * 3, rand() * .5 - .25)
    }
    for (const s of [-1, 1]) rod(g as Group, rust, s * .5, risen(up, at(5)) + .9, at(5), s * .2, risen(up, at(2)) + .25, at(2), .03, 6)
  }
}
