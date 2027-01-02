import { Group, MeshStandardMaterial, type Material } from 'three'
import { roofing } from './canopy'
import { lightbox, lowerSlope, shaftCeiling } from './climb'
import { barrier, outOfUse } from './deck'
import { along, climb, headroom, isFree, islands, mezzanines, sobu, type Flight, type Island, type Mezzanine } from './layout'
import { box, label, once, paint, panel, random, rod, slab } from './parts'
import { tactileLine, turnSign, upSign, upSignSize, wayBoard } from './sobuArt'
import { dots, downSign, landscape } from './sobuShops'
import { group, rect, sheet, txt, white } from './stationArt'
import { posters } from './stationPrint'
import { paving } from './surface'

// Above the middle of the lower platforms, two flights meet in a long corridor. Wide
// stairs lead from there to platform 5 or 6. Everything follows the indoor panoramas
// of October 2018: white panels and small windows where the corridor stands on its
// own, riveted steel where it passes below the halls.
const {half, lift: rise, deep: depth, upper, first, rest, turn, landing, arrival, below: ceiling, roof, soffit, flat: level} = climb
const {deck} = sobu
export const inner = half + .02, thick = .12, outer = inner + thick

const cream = paint(0xddd8ca, .58, .12)
const boards = paint(0xe6e2d4, .62, .03)
const trim = paint(0x8f9492, .42, .5)
const steel = paint(0xc9cdcb, .34, .42)
const tread = paint(0xaaa8a3, .84, .03)
const black = paint(0x242526, .74, .06)
const edging = {5: paint(0xe6cc28, .58, .04), 6: paint(0x3c62b4, .55, .05)}
const wall = paint(0xd9d9d1, .5, .06)
const beam = paint(0xd3ccbb, .58, .14)
const plate = paint(0xc0b9a8, .62, .2)
const milk = paint(0xe0e3dd, .53, .02)
const tube = paint(0xe6fcff, .29, .07, 6.7)
const tan = paint(0xb89b72, .6, .12)
const dark = paint(0x3d4142, .7, .3)
const pane = paint(0xc4d4d6, .2, .1, .25)
const glass = paint(0x5f7076, .16, .2)
const wire = paint(0x222425, .55, .1)

// White panels in dark joints with a grey skirting, for walls of either height. Joints lie
// at the height of the window heads and a little above the floor.
const scale = 213
const panels = (high: number) => once('mezzanine/panels/' + high, () => {
  const h = Math.round(high * scale), at = (y: number) => h - Math.round(y * scale)
  return label(1024, h, c => {
    rect(c, '#e6e7e2', 0, 0, 1024, h)
    const gloss = c.createLinearGradient(0, 0, 0, h)
    gloss.addColorStop(0, '#ffffff66')
    gloss.addColorStop(.5, '#ffffff00')
    gloss.addColorStop(1, '#9b9c9440')
    c.fillStyle = gloss
    c.fillRect(0, 0, 1024, h)
    for (const x of [0, 256, 512, 768]) rect(c, '#6d716f', x, 0, 4, h)
    for (const y of [2.62, .42]) rect(c, '#6d716f', 0, at(y), 1024, 4)
    rect(c, '#74797a', 0, h - 22, 1024, 22)
  })
})
// Plates of painted steel with rows of rivets and a yellow strip along the floor
const plates = () => once('mezzanine/plates', () => {
  const h = Math.round((ceiling - landing) * scale)
  return label(1024, h, c => {
    rect(c, '#ddd8ca', 0, 0, 1024, h)
    for (const x of [0, 341, 682]) {
      rect(c, '#b5ae9d', x, 0, 5, h)
      for (let y = 22; y < h - 48; y += 34) for (const d of [-12, 17]) dot(c, x + d, y)
    }
    for (const y of [70, h - 248]) {
      rect(c, '#b5ae9d', 0, y, 1024, 4)
      for (let x = 24; x < 1024; x += 34) dot(c, x, y + 14)
    }
    for (const [x, y, w, t] of [[120, h - 208, 26, 60], [505, 120, 20, 44], [868, h - 160, 34, 30]]) rect(c, '#a8875f55', x, y, w, t, 9)
    rect(c, '#e3cf32', 0, h - 32, 1024, 32)
  })
})
function dot(c: CanvasRenderingContext2D, x: number, y: number) {
  c.fillStyle = '#b3ab99'
  c.beginPath()
  c.arc(x + 1, y + 2, 5, 0, 7)
  c.fill()
  c.fillStyle = '#ebe7da'
  c.beginPath()
  c.arc(x, y, 4, 0, 7)
  c.fill()
}
// Corrugated sheets, whose folds run along the corridor
const ribs = () => once('mezzanine/ribs', () => label(1024, 128, c => {
  rect(c, '#dedace', 0, 0, 1024, 128)
  for (let x = 0; x < 1024; x += 32) {
    rect(c, '#b3ad9b', x, 0, 9, 128)
    rect(c, '#f0ece1', x + 13, 0, 11, 128)
  }
}))
// Large grey tiles like those of the upper platforms
const tiled = () => once('mezzanine/tiles', () => {
  const m = new MeshStandardMaterial({color: 0xc3bdb2, roughness: .24})
  m.userData.finish = 'hall'
  return m
})
const hazard = () => once('mezzanine/hazard', () => label(128, 768, c => {
  rect(c, '#e9c21f', 0, 0, 128, 768)
  c.transform(1, -.5, 0, 1, 0, 0)
  for (let y = 0; y < 900; y += 128) rect(c, '#1d1d1b', 0, y, 128, 62)
}, .1))
const mesh = () => once('mezzanine/mesh', () => label(512, 256, c => {
  rect(c, '#8b8f8c', 0, 0, 512, 256)
  for (const x of [12, 264]) {
    rect(c, '#5d6a70', x, 12, 236, 232)
    for (let i = 8; i < 236; i += 12) rect(c, '#a7aca9', x + i, 12, 2, 232)
    for (let i = 8; i < 232; i += 12) rect(c, '#a7aca9', x, 12 + i, 236, 2)
  }
}, .18))
// Fine ribs run across the underside, which is the ceiling over the ways down.
const louvres = () => once('mezzanine/louvres', () => label(512, 512, c => {
  rect(c, '#dddcd3', 0, 0, 512, 512)
  for (let y = 0; y < 512; y += 16) {
    rect(c, '#b0aea4', 0, y, 512, 4)
    rect(c, '#efeee7', 0, y + 7, 512, 5)
  }
}, .1))
const lamp = () => once('mezzanine/lamp', () => label(128, 128, c => {
  rect(c, '#b9bbb5', 0, 0, 128, 128)
  rect(c, '#fdfefb', 12, 12, 104, 104)
}, 1.7))
const way = (up: boolean) => once('mezzanine/way/' + up, () => label(256, 128, c => {
  rect(c, white, 0, 0, 256, 128)
  txt(c, up ? '上り' : '下り', 128, 54, 62)
  txt(c, up ? 'Up' : 'Down', 128, 104, 26)
}, .3))

// Rails divide the wide flights. Two of them stand on the widest one to platform 5, a
// single one nearer to one side on the others.
export const dividers = ({number, wide: [a, b]}: Pick<Mezzanine, 'number' | 'wide'>) =>
  number === 6 ? [a + 2.55] : b - a > 7 ? [a + (b - a) / 4, b - (b - a) / 4] : [b - 1.35]
// The stretches of a wide flight: from and to a distance from its first riser, and the heights
const flat = first * depth, full = upper * depth + rest, middle = landing + first * rise
const slopes = [[0, flat, landing, middle], [flat, flat + rest, middle, middle], [flat + rest, full, middle, deck]]

const strip = .045, lip = .014
function steps(g: Group, {number, wide: [a, b]}: Mezzanine) {
  const z = (a + b) / 2, w = b - a
  for (let i = 0; i < upper; i++) {
    const d = i * depth + (i >= first ? rest : 0), y = landing + i * rise, top = y + rise
    const deep = depth + (i === first - 1 ? rest : 0)
    const part = (mat: Material, d1: number, d2: number, y1: number, y2: number) =>
      box(g, mat, turn - (d1 + d2) / 2, (y1 + y2) / 2, z, d2 - d1, y2 - y1, w)
    // A dark riser with a coloured line under the nosing
    part(black, d, d + .016, y - .012, top - .05)
    part(edging[number], d - lip, d - lip + .02, top - .05, top - .012)
    part(black, d - lip, d - lip + strip, top - .012, top + .003)
    part(black, d - lip + .02, d - lip + strip, top - .05, top - .012)
    part(tread, d - lip + strip, d + deep, top - .05, top)
  }
}

// A bar that follows the flight at a height above its steps
function sloping(g: Group, mat: Material, z: number, up: number, h: number, w: number, from = 0, to = full) {
  for (const [a, b, y1, y2] of slopes) {
    const p = Math.max(a, from), q = Math.min(b, to)
    if (q - p < .05) continue
    const at = (d: number) => y1 + (y2 - y1) * (d - a) / (b - a)
    const lift = y1 === y2 ? up : up + rise / 2
    box(g, mat, turn - (p + q) / 2, (at(p) + at(q)) / 2 + lift, z, Math.hypot(q - p, at(q) - at(p)) + .012, h, w, 0, 0, -Math.atan2(at(q) - at(p), q - p))
  }
}

// Steel pipes on posts, bent down at both ends
function pipes(g: Group, z: number, posts: number, s = 0) {
  const line = (d: number) => {
    const [a, b, y1, y2] = slopes.find(([, b]) => d <= b + .001) ?? slopes[2]
    return y1 + (y2 - y1) * (d - a) / (b - a) + (y1 === y2 ? 0 : rise / 2)
  }
  for (const [from, to] of s ? [[-.25, full + .25]] : [[-.1, flat - .1], [flat + rest - .15, full + .9]]) {
    const marks = [from, ...[0, flat, flat + rest, full].filter(d => d > from && d < to), to]
    const y = (d: number) => d < 0 ? landing : d > full ? deck : line(d)
    for (const h of s ? [.66, .88] : [.86]) for (let i = 1; i < marks.length; i++) {
      const [a, b] = [marks[i - 1], marks[i]]
      rod(g, steel, turn - a, y(a) + h, z, turn - b, y(b) + h, z, .021, 10)
    }
    const n = Math.max(1, Math.round((to - from) / posts))
    for (let i = 0; i <= n; i++) {
      const d = from + (to - from) * i / n
      if (!s) rod(g, steel, turn - d, y(d) - .06, z, turn - d, y(d) + .86, z, .021, 10)
      else {
        rod(g, steel, turn - d, y(d) + .88, z, turn - d, y(d) + .6, z, .012, 6)
        rod(g, steel, turn - d, y(d) + .6, z, turn - d, y(d) + .6, z + s * .1, .012, 6)
      }
    }
  }
}

function wideFlight(g: Group, m: Mezzanine) {
  const {number, wide: [a, b], mouth} = m, z = (a + b) / 2, w = b - a
  const stairs = new Group()
  stairs.name = 'stairs'
  g.add(stairs)
  steps(stairs, m)
  // Underside with girders along both sides and below the centre rails
  for (const [from, to, y1, y2] of slopes) {
    const pitch = Math.atan2(y2 - y1, to - from), long = Math.hypot(to - from, y2 - y1)
    box(stairs, boards, turn - (from + to) / 2, (y1 + y2) / 2 - .3, z, long + .08, .06, w - .03, 0, 0, -pitch)
    for (const at of [a + .15, ...dividers(m), b - .15]) {
      box(stairs, beam, turn - (from + to) / 2, (y1 + y2) / 2 - .46, at, long + .05, .28, .12, 0, 0, -pitch)
      box(stairs, plate, turn - (from + to) / 2, (y1 + y2) / 2 - .61, at, long + .03, .03, .26, 0, 0, -pitch)
    }
  }
  const h = (x: number) => landing + (turn - x) * (deck - landing) / full, start = -outer - .145, edge = Math.min(mouth, start - .01)
  for (const [s, side] of [[-1, a], [1, b]]) {
    const at = side + s * thick / 2
    // Up to the ceiling as long as the upper floor lies above, then up to that floor
    panel(stairs, cream, [[start, landing - .5 + (turn - start) * rise / depth], [turn - flat, middle - .56], [turn - flat - rest, middle - .56], [arrival, deck - .5], [arrival, deck - .02],
      [edge, deck - .02], [edge, turn - mouth < 1 ? ceiling + .05 : 7.66], [start, ceiling + .05]], at, thick, 'z')
    for (let x = turn - 1.1; x > arrival; x -= 1.5) {
      const top = x > mouth ? ceiling : deck - .06
      box(stairs, plate, x, (h(x) + .2 + top) / 2, side - s * .004, .03, top - h(x) - .2, .01)
    }
    if (number === 5) {
      sloping(stairs, edging[5], side - s * .012, .02, .2, .024)
      pipes(stairs, side - s * .1, 1.5, s)
    } else pipes(stairs, side - s * .16, 1.35)
  }
  for (const at of dividers(m)) pipes(stairs, at, 1.5)
  // Small windows high in the side that lies further from the line
  const far = number === 5 ? a : b, s = number === 5 ? 1 : -1
  for (const [x, y, w, t] of number === 5 ? [[-3, 2.66, .8, .56], [-4.05, 2.66, 1, .56]] : [[-3.15, 2.24, 1.4, .36], [-4.95, 3, 1.4, .36], [-6.75, 3.82, 1.4, .36]]) {
    const o = group(stairs, x, landing + y, far, s > 0 ? 0 : Math.PI)
    box(o, glass, 0, 0, .006, w, t, .014)
    for (const d of [-1, 1]) {
      box(o, milk, d * (w / 2 + .03), 0, .02, .06, t + .12, .05)
      box(o, milk, 0, d * (t / 2 + .03), .02, w, .06, .05)
    }
    box(o, milk, 0, 0, .016, .03, t, .03)
  }
  if (turn - mouth < 1) return
  // The ceiling goes on to the edge of the floor above.
  const lid = new Group()
  lid.name = 'lid'
  g.add(lid)
  const centre = (turn + mouth) / 2, long = turn - mouth, top = ceiling - .01
  box(lid, boards, centre, top + .03, z, long + .02, .05, w + .1)
  for (let at = a + .5; at < b; at += .9) box(lid, beam, centre, top - .04, at, long - .05, .1, .06)
  for (const t of w > 7 ? [.2, .5, .8] : [.3, .7]) {
    box(lid, milk, centre - .2, top + .01, a + w * t, 1.4, .07, .12)
    box(lid, tube, centre - .2, top - .035, a + w * t, 1.3, .03, .06)
  }
}

// A frame across the corridor with rounded corners. It cases the piers that stand in the walls.
function portal(g: Group, z: number, mat: Material) {
  const wide = .33, low = landing, high = ceiling + .02, deep = .46, r = .42
  for (const s of [-1, 1]) {
    box(g, mat, s * (inner - wide / 2), (low + high) / 2, z, wide, high - low, deep)
    box(g, plate, s * (inner - wide), (low + high) / 2, z, .02, high - low, deep + .05)
    const corner = [[0, 0], ...Array.from({length: 7}, (_, i) => [r - r * Math.cos(i * Math.PI / 12), -r + r * Math.sin(i * Math.PI / 12)])]
    panel(g, mat, corner.map(([x, y]) => [s * (inner - wide - x), high - .26 + y]), z, deep * .9, 'z')
  }
  box(g, mat, 0, high - .13, z, 2 * (inner - wide), .26, deep)
  box(g, plate, 0, high - .27, z, 2 * (inner - wide - r), .02, deep + .05)
}

function corridor(g: Group, m: Mezzanine) {
  const {island, number, z: [south, north], wide: [a, b], room: [hallFrom, hallTo], open, shut, frames} = m
  const second = island !== islands[0]
  // Where the sign across the corridor hangs
  const above = {5: [-6.35, -5.3], 6: [33.2, 32.2]}[number][second ? 1 : 0]
  const part = (name: string) => {
    const o = new Group()
    o.name = name
    g.add(o)
    return o
  }
  const floor = part('floor'), walls = part('walls'), lid = part('lid'), fittings = part('fittings')
  // The uppermost nosings of both flights are part of the stairs.
  const from = south - depth + strip - lip, to = north + depth - strip + lip, middle = (from + to) / 2, long = to - from
  box(floor, beam, 0, landing - .08, middle, 2 * inner, .13, long)
  paving(floor, tiled(), 0, middle, 2 * inner, long, 3.54, landing)
  // The stairs leave a step further out than the walls.
  box(floor, tread, (turn - inner) / 2, landing - .06, (a + b) / 2, -turn - inner + .002, .12, b - a)
  const pieces = Math.round((long - 1.8) / 1.2), step = (long - 1.8) / pieces
  for (let i = 0; i < pieces; i++) {
    sheet(floor, tactileLine(), number === 5 ? .82 : .04, landing + .004, from + .9 + (i + .5) * step, step - .002, .3, Math.PI / 2, -Math.PI / 2)
  }
  // Two rows of raised dots in front of every flight
  const count = Math.round((b - a) / 1.2), w = (b - a) / count
  for (let i = 0; i < count; i++) sheet(floor, dots(), turn + .66, landing + .006, a + (i + .5) * w, w - .002, .6, Math.PI / 2, -Math.PI / 2)
  for (const z of [south + .68, north - .68]) for (const x of [-1.5, -.5, .5, 1.5]) {
    sheet(floor, dots(), x * 1.06, landing + .006, z, 1.058, .6, 0, -Math.PI / 2)
  }

  // Below it a case with slanted edges, between the stores under both flights
  const [p, q] = [along(south === along(open, climb.side) ? open : shut, climb.back), along(north === along(open, climb.side) ? open : shut, climb.back)]
  const length = q - p, centre = (p + q) / 2, wideAt = outer + .14
  for (const s of [-1, 1]) {
    panel(floor, wall, [[s * level, soffit], [s * wideAt, soffit + .46], [s * wideAt, landing - .02], [s * (wideAt - .05), landing - .02], [s * (wideAt - .05), soffit + .49], [s * level, soffit + .04]],
      centre, length, 'z')
    for (let z = p + 1.2; z < q - .4; z += 1.5) {
      box(floor, trim, s * (wideAt + .002), (soffit + .46 + landing) / 2, z, .006, landing - soffit - .48, .014)
      box(floor, trim, s * (level + wideAt) / 2, soffit + .228, z, Math.hypot(.46, wideAt - level) - .01, .006, .014, 0, 0, s * Math.atan2(.46, wideAt - level))
    }
  }
  const tiles = Math.round(length / 2.24)
  for (let i = 0; i < tiles; i++) {
    const w = length / tiles, z = p + (i + .5) * w
    for (const s of [-1, 1]) sheet(floor, louvres(), s * level / 2, soffit, z, level, w, 0, Math.PI / 2)
    for (const x of [-1, 1]) if (i % 2 === 0) sheet(floor, lamp(), x, soffit - .006, z, .5, .5, 0, Math.PI / 2)
  }
  box(floor, wall, 0, soffit + .07, centre, 2 * level, .06, length)

  // The stretches below a floor of the halls and those that stand free, where the ceiling
  // is higher
  const edge = m.free.find(z => z > south && z < north)
  const zones = (edge === undefined ? [[south, north]] : [[south, edge], [edge, north]]).map(([f, t]) => {
    const open = isFree(m, (f + t) / 2)
    return {f, t, open, top: open ? roof : ceiling}
  })

  // Walls: a board inside, a board outside and the structure between them
  const run = (s: number, z1: number, z2: number) => {
    const x = s * (inner + thick / 2)
    for (const zone of zones) {
      const from = Math.max(z1, zone.f), to = Math.min(z2, zone.t), z = (from + to) / 2
      if (to - from < .05) continue
      const high = zone.top + .05, tall = zone.top - landing
      box(walls, wall, x, (landing - .06 + high) / 2, z, thick, high - landing + .06, to - from)
      box(walls, wall, s * (outer + .07), (landing - .06 + high) / 2, z, .13, high - landing + .06, to - from)
      for (const [p, q, steelwork] of [[from, Math.min(to, hallFrom), false], [Math.max(from, hallFrom), Math.min(to, hallTo), true], [Math.max(from, hallTo), to, false]] as const) {
        if (q - p < .05) continue
        const n = Math.max(1, Math.round((q - p) / 4.8)), w = (q - p) / n
        for (let i = 0; i < n; i++) {
          const at = p + (i + .5) * w
          sheet(walls, steelwork ? plates() : panels(tall), s * (inner - .002), (landing + zone.top) / 2, at, w, tall, -s * Math.PI / 2)
          sheet(walls, panels(tall), s * (outer + .137), (landing + zone.top) / 2, at, w, tall, s * Math.PI / 2)
        }
      }
    }
  }
  run(1, south, north)
  run(-1, south, a)
  run(-1, b, north)
  // Small windows in deep frames, and the same panes from outside
  for (const z of windows[second ? 1 : 0][number]) for (const s of [-1, 1]) {
    const [w, t, y] = [.74, 1.08, landing + 1.94], o = group(walls, s * inner, y, z, -s * Math.PI / 2)
    box(o, pane, 0, 0, .012, w, t, .016)
    for (const d of [-1, 1]) {
      box(o, milk, d * (w / 2 + .05), 0, .05, .1, t + .2, .1)
      box(o, milk, 0, d * (t / 2 + .05), .05, w, .1, .1)
      box(walls, trim, s * (outer + .145), y + d * (t / 2 + .02), z, .05, .05, w + .08)
    }
    box(o, trim, 0, .2, .022, w, .03, .02)
    box(walls, pane, s * (outer + .14), y, z, .02, t, w)
  }

  // Opposite the stairs there are windows behind wire mesh, and posters below them.
  const bays = Math.round((b - a) / 2.5)
  for (let i = 0; i < bays; i++) {
    const w = (b - a) / bays, at = a + (i + .5) * w, x = inner - .01
    sheet(walls, mesh(), x, landing + 1.78, at, w - .3, .86, -Math.PI / 2)
    for (const d of [-1, 1]) box(walls, trim, x - .02, landing + 1.78 + d * .45, at, .05, .05, w - .22)
    box(walls, trim, x - .02, landing + 1.78, at - w / 2 + .11, .05, .9, .05)
    box(walls, trim, x - .02, landing + 1.78, at + w / 2 - .11, .05, .9, .05)
  }

  // Corrugated sheets on beams, or boards where it passes below the halls
  for (const {f, t, open: clear, top} of zones) {
    const n = Math.max(1, Math.round((t - f) / 2.4)), w = (t - f) / n
    // Two thin rods brace each pair of beams, or flat bars below the boards.
    for (let i = 0; i < n; i++) {
      const at = f + (i + .5) * w
      if (clear) {
        sheet(lid, ribs(), 0, top + .005, at, 2 * inner, w, 0, Math.PI / 2)
        for (const d of [-1, 1]) rod(lid, steel, -inner + .05, top - .05, at - d * w / 2, inner - .05, top - .05, at + d * w / 2, .008, 5)
      } else {
        box(lid, boards, 0, top + .03, at, 2 * inner, .05, w)
        for (const d of [-1, 1]) box(lid, cream, 0, top - .07, at, .09, .08, Math.hypot(w, 2 * inner), 0, d * Math.atan2(2 * inner, w))
      }
      // South of the stairs on platform 3/4 the steel is brown.
      box(lid, second && number === 5 && at < hallFrom - .4 ? tan : cream, 0, top - .08, f + i * w + .08, 2 * inner, .16, .12)
      // The lamps hang from a tray in the middle, and not where a sign is in their way.
      if (at - .8 < above && at + .8 > above) continue
      box(lid, milk, 0, top - .25, at, .14, .08, 1.5)
      box(lid, tube, 0, top - .305, at, .07, .03, 1.42)
    }
    box(lid, boards, 0, top + .09, (f + t) / 2, 2 * outer + .26, .05, t - f)
    box(lid, roofing(), 0, top + .17, (f + t) / 2, 2 * outer + .44, .06, t - f + .1)
    box(lid, steel, 0, top - .185, (f + t) / 2, .36, .05, t - f - .3)
  }
  // Boards close the step between both ceilings, and that over the heads of the flights
  // that start below the line.
  if (edge !== undefined) box(lid, boards, 0, (ceiling + roof) / 2 + .02, edge + (isFree(m, edge + .1) ? .04 : -.04), 2 * inner, roof - ceiling + .1, .07)
  for (const [z, d, flight] of [[south, 1, south === along(open, climb.side) ? open : shut], [north, -1, north === along(open, climb.side) ? open : shut]] as const) {
    const low = headroom(flight)
    if (low >= ceiling) {
      // Nothing lies above these flights: the sheets and beams go on down the stairs.
      const {side, shaft} = climb, drop = low - shaftCeiling(shaft, low), tilt = -flight.dir * Math.atan2(drop, shaft - side)
      const place = (t: number, off: number) => [0, low - drop * t + off, along(flight, side + (shaft - side) * t)] as const
      for (let i = 0; i < 4; i++) sheet(lid, ribs(), ...place((i + .5) / 4, -.014), 2 * inner, Math.hypot(drop, shaft - side) / 4, 0, Math.PI / 2 + tilt)
      for (const t of [.04, .36, .64, .95]) box(lid, cream, ...place(t, -.08), 2 * inner, .16, .12, tilt)
      continue
    }
    const brown = second && number === 5 && d > 0
    box(lid, brown ? tan : cream, 0, (low + ceiling) / 2 + .01, z + d * .04, 2 * inner, ceiling - low + .06, .07)
    // Round columns stand half in the walls.
    if (brown) for (const at of [z + .25, -12.9]) for (const s of [-1, 1]) {
      rod(walls, tan, s * (inner - .01), landing, at, s * (inner - .01), ceiling, at, .24, 20)
    }
  }
  // Along the corridors to platform 5 runs a ladder with a few cables. Where the ceiling is
  // high it hangs from rods.
  if (number === 5) {
    const y = ceiling - .2, long = north - south - .3, middle = (north + south) / 2
    for (const t of [-.13, .13]) box(lid, steel, -1.15 + t, y, middle, .02, .07, long)
    for (let z = south + .4; z < north; z += .5) box(lid, steel, -1.15, y - .02, z, .26, .02, .03)
    for (const [t, r] of [[-.06, .025], [.03, .018]]) rod(lid, wire, -1.15 + t, y + .01, south + .2, -1.15 + t, y + .01, north - .2, r, 6)
    for (const {f, t, open: clear} of zones) if (clear) for (let z = f + .7; z < t; z += 1.9) rod(lid, steel, -1, y, z, -1, roof, z, .012, 6)
  }

  // Brown frames and the riveted one at the northern end of the corridors to platform 5.
  // Those to platform 6 have a single one with striped plates.
  if (number === 5) {
    portal(walls, frames[0], tan)
    portal(walls, frames[1], cream)
  } else {
    portal(walls, frames[0], cream)
    for (const s of [-1, 1]) for (const d of [-1, 1]) {
      sheet(walls, hazard(), s * (inner - .17), landing + .98, frames[0] + d * .262, .26, 1.62, d > 0 ? 0 : Math.PI)
    }
  }

  // Over the foot of the wide stairs. On the way down to platform 3/4 one reads the numbers
  // of its tracks instead.
  const middleZ = (a + b) / 2, hung = ceiling - landing
  if (!second) {
    const sign = group(fittings, turn + .5, landing + 2.66, middleZ + (number === 5 ? .6 : -.3), Math.PI / 2)
    lightbox(sign, upSign(number), 0, 0, ...upSignSize, .16)
    for (const e of [-1.1, 1.1]) rod(sign, dark, e, .18, 0, e, hung - 2.66, 0, .02, 6)
  } else {
    box(fittings, number === 5 ? dark : cream, turn + .06, landing + 2.94, middleZ, .12, .3, (b - a) * .8)
    if (number === 6) {
      const sign = group(fittings, 1.25, landing + 2.6, middleZ, -Math.PI / 2)
      slab(sign, dark, 0, 0, 0, 2.7, .38, .14, .012)
      sheet(sign, downSign(island), 0, 0, .075, 2.64, .33)
      for (const e of [-.9, .9]) rod(sign, dark, e, .18, 0, e, hung - 2.6, 0, .016, 6)
    }
  }
  // Who keeps to which side, and where to turn off
  for (const [up, at] of [[true, b - (b - a) * .18], [false, a + (b - a) * .18]] as const) {
    const plate = group(fittings, turn + .14, landing + 2.5, at, Math.PI / 2)
    sheet(plate, way(up), 0, 0, 0, .4, .2)
    for (const e of [-.14, .14]) rod(plate, dark, e, .08, -.008, e, hung - 2.5, -.008, .006, 5)
  }
  const cross = group(fittings, 0, landing + 2.62, above)
  slab(cross, dark, 0, 0, 0, 1.48, .42, .14, .012)
  for (const d of [-1, 1]) sheet(cross, turnSign(number, d < 0), 0, 0, d * .075, 1.4, .305, d > 0 ? 0 : Math.PI)
  for (const x of [-.6, .6]) rod(cross, dark, x, .2, 0, x, hung - 2.62, 0, .012, 6)
  // Halfway down hangs the sign with the tracks below, and a board on the wall points up
  // the stairs. The signs over the foot serve the longer way down from platform 6.
  const ways: [Flight, number, -1 | 1, number][] = [
    [open, number === 6 ? 0 : second ? 15.9 : 17.1, second ? -1 : 1, number === 5 && !second ? 17.2 : 15.2], [shut, 16.2, -1, 15],
  ]
  for (const [flight, u, s, at] of ways) {
    const {dir} = flight, high = headroom(flight)
    if (u) {
      const top = shaftCeiling(u, high), y = Math.min(lowerSlope(u) + 2.69, top - .26)
      const down = group(fittings, 0, y, along(flight, u), dir > 0 ? 0 : Math.PI)
      slab(down, dark, 0, 0, 0, 2.7, .38, .14, .012)
      sheet(down, downSign(island), 0, 0, .075, 2.64, .33)
      for (const x of [-.8, .8]) rod(down, dark, x, .19, 0, x, top - y + .02, 0, .012, 6)
    }
    const board = group(fittings, s * inner, lowerSlope(at) + 2.35, along(flight, at), -s * Math.PI / 2)
    box(board, trim, 0, 0, .018, 2.4, 1.3, .034)
    sheet(board, wayBoard(number, s > 0 === dir > 0), 0, 0, .038, 2.34, 1.24)
  }
  // Large advertisements on the long walls
  const ad = (k: number, s: number, z: number, y: number, w: number) => {
    const o = group(fittings, s * inner, landing + y, z, -s * Math.PI / 2)
    box(o, steel, 0, 0, .022, w + .08, w * .6 + .08, .044)
    sheet(o, landscape(k), 0, 0, .048, w, w * .6)
  }
  if (number === 6 && !second) ad(1, -1, 43.6, 2.2, 3)
  if (number === 5 && second) for (const [k, z, w] of [[0, -18.75, 1.5], [3, -17.15, 1.5], [2, -14.8, 2]]) ad(k, 1, z, w > 1.6 ? 1.75 : 1.55, w)
  // The flight at the other end is shut up here as well.
  const fence = group(fittings, 0, landing, 0)
  barrier(fence, along(shut, climb.side - 1), -shut.dir, once('closed/stairs', () => outOfUse('階段閉鎖中', 'Stairs closed')), number === 5 ? 2.1 : 1.8)
}
// Where the corridors have windows, on either platform
const windows = [
  {5: [-17.15, -15.55, -13.85, -10.1, -8.7], 6: [36.95, 39.4]},
  {5: [], 6: [36.95, 38.85, 41.5]},
]

export async function buildMezzanines(root: Group, island: Island) {
  const prints = await posters()
  for (const m of mezzanines) {
    if (m.island !== island) continue
    const g = new Group()
    g.name = 'mezzanine'
    root.add(g)
    corridor(g, m)
    wideFlight(g, m)
    const {wide: [a, b]} = m, n = Math.round((b - a) / 1.3), o = g.children.find(o => o.name === 'fittings') as Group
    for (let i = 0; i < n; i++) {
      const w = (b - a) / n
      sheet(o, prints[(i * 2 + (m.number === 5 ? 0 : 3)) % prints.length], inner - .014, landing + .72, a + (i + .5) * w, .84, 1.12, -Math.PI / 2)
    }
  }
}

// The corridors still stand over the platforms, without their roofs. The wide stairs
// have come down.
export function ruinMezzanines(root: Group, island: Island) {
  const rand = random(5519 + island.seed)
  const range = (a: number, b: number) => a + (b - a) * rand()
  const rust = paint(0x6b3f27, .88, .38), stones = [0x6d6a5f, 0x8b8272, 0x57554b].map(c => paint(c, .96, .01))
  const mine = mezzanines.filter(m => m.island === island)
  root.children.filter(o => o.name === 'mezzanine').forEach((g, k) => {
    const {z: [south, north], wide: [a, b]} = mine[k]
    for (const part of g.children) if (['lid', 'fittings', 'stairs'].includes(part.name)) part.visible = false
    const at = g as Group
    for (let i = 0; i < 64; i++) {
      const size = range(.08, .36)
      box(at, stones[i % 3], range(-1.9, 1.9), landing + size * .2, range(south + .4, north - .4), size * range(.8, 1.8), size * range(.3, .6), size, range(-.3, .3), range(0, 3), range(-.3, .3))
    }
    // What is left of the girders below the stairs sticks out over the tracks.
    for (const z of [a + .15, b - .15, ...dividers(mine[k])]) {
      const l = range(.5, 1.5)
      rod(at, rust, -inner + .1, landing - .1, z, -inner - l, landing + l * .2, z + range(-.1, .1), .05, 6)
    }
  })
}
