import { CircleGeometry, Mesh, type Group, type Material } from 'three'
import { arrivals, climb, corner, hallDepth, islands, oblique, sobu, wallDepth, type Side } from './layout'
import { board, clock, departureBoard } from './departures'
import { box, label, obstacles, once, paint, panel, rod, slab, upperObstacles } from './parts'
import { columnSign, endSign, granite, guideBoard, milkBanner, milkCase, milkStand, panelling, restroom, restroomSign, shelves, shopShelves, siding,
  slit, stationPlan, stopMark, tactileLine, trackBoard, turnBoard, upperDepartures, upperName, waysOut, type Upper } from './sobuArt'
import { cafe, choiceBoard, coffee, directory, dots, downSign, footArrow, hallSign, grille, headBoard, hoarding, hydrant, kioskFascia, landscape, liftDoor, liftSign, noodles, notice, orangeTile,
  parapetBoard, pastel, pillarBoard, postBoard, reminder, restAd, rustyDoor, sash, screen, shopFascia, slats, slender, stairBoard, teahouse, terminal, timber, brick, umberBoards } from './sobuShops'
import { curb } from './sobuGates'
import { cased, concourse, door, eaves, gate, gateway, inHall, inner, lintel, low, passage, recess, riveted, roofY, round, row, shops, sinks } from './sobuHall'
import { shell } from './station'
import { group, rect, sheet, txt, white } from './stationArt'
import { machine, machineGraphics } from './stationDrinks'
import { posters } from './stationPrint'
import { barrier, outOfUse } from './deck'
import { dividers } from './mezzanine'

// What stands and hangs on platforms 5 and 6, placed after the plan of the station of
// January 2026 and the indoor panoramas of October 2018.
const {deck, edge, west, east, narrow} = sobu

const wall = paint(0xcfcec4, .7, .06)
const steel = paint(0x8b8f8d, .45, .55)
const bright = paint(0xc9cdcb, .34, .42)
const dark = paint(0x3c4242, .74, .3)
const frame = paint(0x23282a, .5, .3)
const milk = paint(0xe0e3dd, .53, .02)
const tube = paint(0xe6fcff, .29, .07, 6.7)
const joint = paint(0x8a8e8d, .42, .6)
const stone = paint(0x8f9190, .4, .1)
const capping = paint(0x6b7072, .3, .7)
const rubber = paint(0x2450a8, .5, .05)
const limeade = paint(0xc3cb2a, .42, .05)
const panes = paint(0xaebcc2, .25, .3)
const grey = paint(0xb9bcba, .4, .45)
const concrete = paint(0xbdb9ad, .82, .03)
const greens = paint(0x2f9a4b, .5, .06)
const pipes = paint(0xaab0ae, .45, .3)
const ply = paint(0xcdb694, .62, .03)
const pillars = paint(0x6f7376, .42, .4)
const lattice = paint(0xc2c6c4, .4, .5)

// A place on the floor in world coordinates. Local z points away from the wall behind it.
const spot = (g: Group, x: number, z: number, yaw: number) => group(g, x, deck, z, yaw)
const stand = (x: number, z: number, w: number, d: number, height: number, yaw = 0) => {
  const [c, t] = [Math.abs(Math.cos(yaw)), Math.abs(Math.sin(yaw))]
  upperObstacles.push({x, z: sobu.z + z, w: (w * c + d * t) / 2, d: (w * t + d * c) / 2, height})
}

// Something flat on a wall: a frame with a print
function bill(at: Group, mat: Material, x: number, y: number, w: number, h: number, rim: Material | null = steel) {
  if (rim) box(at, rim, x, y, .022, w + .07, h + .07, .044)
  return sheet(at, mat, x, y, rim ? .048 : .01, w, h)
}

function hang(g: Group, s: Side, x: number, u: number, w: number, h: number, front: Material, rear: Material, ry: number, y = deck + 2.55) {
  const sign = group(g, x, y, s * u, ry)
  strap(sign, w, h, roofY(u, s, x) - .1 - y)
  slab(sign, frame, 0, 0, 0, w + .07, h + .07, .2, .015)
  sheet(sign, front, 0, 0, .104, w, h)
  sheet(sign, rear, 0, 0, -.104, w, h, Math.PI)
}
function strap(sign: Group, w: number, h: number, top: number) {
  for (const e of [-1, 1]) box(sign, dark, e * w * .36, (h / 2 + top) / 2, 0, .04, top - h / 2, .04)
}

// Machines with their backs to a wall, in a row along local x
function vend(g: Group, x: number, z: number, yaw: number, blue: boolean) {
  const from = obstacles.length
  const at = spot(g, x - .17 * Math.cos(yaw), z + .17 * Math.sin(yaw), yaw)
  machine(at, once('vending', machineGraphics), 0, 1, blue, true)
  obstacles.splice(from)
  stand(x, z, 1.24, .93, 1.95, yaw)
}
function brew(g: Group, x: number, z: number, yaw: number) {
  const at = spot(g, x, z, yaw)
  box(at, frame, 0, .98, -.02, 1.08, 1.9, .7)
  box(at, dark, 0, .03, 0, 1.1, .06, .72)
  sheet(at, coffee(), 0, .99, .335, 1.02, 1.82)
  for (const e of [-1, 1]) box(at, dark, e * .545, 1, 0, .01, 1.7, .5)
  stand(x, z, 1.1, .75, 1.95, yaw)
}
function bin(g: Group, x: number, z: number, yaw: number) {
  const at = spot(g, x, z, yaw)
  box(at, milk, 0, .55, 0, .96, 1.1, .46)
  box(at, steel, 0, 1.12, 0, 1, .05, .5)
  for (const e of [-.22, .22]) rod(at, frame, e, .82, .22, e, .82, .238, .1, 14)
  stand(x, z, .96, .46, 1.2, yaw)
}
// Moulded seats in a row along a wall
function seats(g: Group, x: number, z: number, yaw: number, count: number, lift = 0) {
  const at = spot(g, x, z, yaw), length = count * .56
  at.userData.rigid = true
  at.position.y += lift
  box(at, steel, 0, .34, .06, length, .07, .12)
  for (const e of [-1, 1]) {
    box(at, steel, e * (length / 2 - .5), .17, .06, .07, .34, .1)
    box(at, steel, e * (length / 2 - .5), .02, .1, .1, .04, .46)
  }
  for (let i = 0; i < count; i++) {
    const seat = new Mesh(once('seat', shell), grey)
    seat.position.set((i - (count - 1) / 2) * .56, 0, -.2)
    at.add(seat)
  }
  stand(x, z, length, .62, .8, yaw)
}
function cabinet(g: Group, x: number, z: number, yaw: number) {
  const at = spot(g, x, z, yaw)
  box(at, milk, 0, .78, 0, .74, 1.56, .3)
  sheet(at, hydrant(), 0, .78, .152, .72, 1.54)
  box(at, milk, -.72, .5, -.02, .42, 1, .26)
  for (const e of [-.2, .1]) rod(at, milk, e, 1.56, -.06, e, 3.1, -.06, .028, 8)
  stand(x, z, 1.5, .32, 1.6, yaw)
}

// The same without its neighbour, where there is little room
function reel(g: Group, x: number, z: number, yaw: number) {
  const at = spot(g, x, z, yaw)
  box(at, milk, 0, .72, 0, .52, 1.44, .3)
  sheet(at, hydrant(), 0, .72, .152, .5, 1.42)
  stand(x, z, .52, .3, 1.5, yaw)
}

// A low wall of stone around the stairs, between two corners in world coordinates
function parapet(g: Group, x1: number, z1: number, x2: number, z2: number, skin = granite, high = 1.02) {
  const long = Math.hypot(x2 - x1, z2 - z1), yaw = Math.atan2(z1 - z2, x2 - x1)
  const at = spot(g, (x1 + x2) / 2, (z1 + z2) / 2, yaw), n = Math.max(1, Math.round(long / 2.2)), w = long / n
  box(at, stone, 0, high / 2, 0, long, high, .2)
  for (let i = 0; i < n; i++) for (const e of [-1, 1]) sheet(at, skin(), (i + .5) * w - long / 2, high / 2, e * .102, w, high, e > 0 ? 0 : Math.PI)
  panel(at, capping, [[-.15, high], [.15, high], [.15, high + .035], [.1, high + .075], [-.1, high + .075], [-.15, high + .035]], 0, long + .04, 'x')
  stand((x1 + x2) / 2, (z1 + z2) / 2, long, .22, 1.1, yaw)
  return at
}
// Steel pipe bent down at its free end, along local x from 0 to `long`
function hoop(g: Group, x: number, z: number, yaw: number, long: number, closed = false) {
  const at = spot(g, x, z, yaw), r = .09
  for (const h of closed ? [.86] : [.62, .86]) {
    rod(at, bright, closed ? r : 0, h, 0, long - r, h, 0, .021, 10)
    rod(at, bright, long - r, h, 0, long, h - r, 0, .021, 10)
    if (closed) rod(at, bright, r, h, 0, 0, h - r, 0, .021, 10)
  }
  rod(at, bright, long, 0, 0, long, .86 - r, 0, .021, 10)
  for (const x of closed ? [0] : [long * .36, long * .68]) rod(at, bright, x, 0, 0, x, closed ? .86 - r : .86, 0, .021, 10)
  stand(x + Math.cos(yaw) * long / 2, z - Math.sin(yaw) * long / 2, long, .06, .9, yaw)
}

// Plates and lines for the blind on the floor
const strip = (g: Group, x: number, z: number, long: number, turn: number, y = .005) => {
  const n = Math.max(1, Math.round(long / 1.2)), w = long / n
  for (let k = 0; k < n; k++) {
    const d = (k + .5) * w - long / 2
    sheet(g, tactileLine(), x + d * Math.cos(turn), deck + y, z - d * Math.sin(turn), w - .002, .3, turn, -Math.PI / 2)
  }
}
const warning = (g: Group, x: number, z: number, long: number, turn: number, deep = .6) => {
  const n = Math.max(1, Math.round(long / (deep * 2))), w = long / n
  for (let k = 0; k < n; k++) {
    const d = (k + .5) * w - long / 2
    sheet(g, dots(), x + d * Math.cos(turn), deck + .006, z - d * Math.sin(turn), w - .004, deep, turn, -Math.PI / 2)
  }
}
function sticker(g: Group, x: number, z: number, yaw: number, up: boolean) {
  const m = new Mesh(once('sobu/sticker', () => new CircleGeometry(.19, 20)), footArrow(up))
  m.position.set(x, deck + .008, z)
  m.rotation.set(-Math.PI / 2, yaw, 0, 'YXZ')
  g.add(m)
}

// Around each opening in the floor. The stairs climb east, so one enters them from there.
function well(g: Group, {island, number, side: s, x: [head, mouth], u: [u1, u2], ...m}: typeof arrivals[number]) {
  const middle = (u1 + u2) / 2, wide = u2 - u1, yaw = Math.PI, z = s * middle, south = s > 0 ? u1 : -u2
  const first = island === islands[0]
  warning(g, head - .34, z, wide - .1, Math.PI / 2)
  // On the way to platform 1/2 it keeps beside a column instead.
  const line = number === 5 && first ? -15.1 : head - (first ? 4.5 : 4.9)
  strip(g, line, s * (4.9 + middle) / 2, middle - 4.9, Math.PI / 2)
  strip(g, (line + .15 + head - .64) / 2, z, head - .64 - line - .15, 0)
  for (const [k, t] of [.2, .42, .66, .86].entries()) sticker(g, head - 1.15, south + wide * t, k % 2 ? Math.PI / 2 : -Math.PI / 2, k % 2 > 0)
  // Overhead: the tracks below, and on the small plates who keeps to which side
  const sign = group(g, head + .5, deck + 2.62, z, -Math.PI / 2)
  slab(sign, frame, 0, 0, 0, 3.1, .44, .2, .015)
  for (const e of [-1, 1]) sheet(sign, downSign(island), 0, 0, e * .104, 3.02, .378, e > 0 ? 0 : Math.PI)
  strap(sign, 3.1, .44, roofY(middle, s, head) - .1 - deck - 2.62)
  if (number === 5) {
    const parts = [
      parapet(g, mouth + .11, s * (u1 - .11), head, s * (u1 - .11)),
      parapet(g, mouth + .11, s * (u2 + .11), head, s * (u2 + .11)),
      parapet(g, mouth + .11, s * (u1 - .21), mouth + .11, s * (u2 + .21)),
    ]
    for (const u of [u1 - .11, u2 + .11]) hoop(g, head - .05, s * u, yaw, 2)
    // Where to go, on the inner faces of the long sides
    for (const [k, at] of parts.slice(0, 2).entries()) {
      const inner = group(at, -.6, .55, k ? -.106 : .106, k ? Math.PI : 0)
      sheet(inner, stairBoard(island, k > 0), 0, 0, 0, 2.6, .71)
      const note = group(at, 1.9, .56, k ? .106 : -.106, k ? 0 : Math.PI)
      sheet(note, notice(k ? 'smoke' : 'run'), 0, 0, 0, .42, .588)
    }
    // Boards between white posts on the western end, which lies beside the way to platform 5
    const end = group(parts[2], 0, 0, .106)
    if (first) {
      for (const [dx, art] of [[-1.6, notice('queue')], [1.6, notice('smoke')]] as const) sheet(end, art, dx, .56, 0, .42, .588)
    } else {
      let at = .1 - wide / 2
      for (const [kind, w] of [['arrow', 1.06], ['route', 1.28], ['other', 1.28], ['lift', 1.28]] as const) {
        box(end, milk, at, .56, .03, .05, 1.12, .05)
        sheet(end, parapetBoard(kind), at + w / 2, .6, .034, w - .06, .74)
        at += w
      }
      for (; at < wide / 2; at += 1.3) box(end, milk, at, .56, .03, .05, 1.12, .05)
      box(end, milk, .05, 1.13, .03, wide, .05, .06)
    }
  } else {
    if (!first) {
      parapet(g, mouth + .11, s * (u1 - .11), head, s * (u1 - .11), panelling, 1.2)
      parapet(g, mouth + .11, s * (u1 - .21), mouth + .11, s * (u2 + .1), panelling, 1.2)
      // Two orange bands on the western end
      for (const y of [.5, .74]) for (const d of [.55, 2.1]) box(g, paint(0xe2592b, .5, .05), mouth + .11, deck + y, s * (u1 - .2 + d), .212, .19, 1.46)
      hoop(g, head - .05, s * (u1 - .11), yaw, 2)
    }
  }
  // The handrails on the stairs reach out onto the floor.
  for (const z of [...m.wide, ...dividers({number, wide: m.wide})]) stand(head - .45, z - sobu.z, .9, .05, .9)
  if (number === 6 && first) return
  // A lit case hangs from the edge of the floor, over the lower part of the stairs.
  const ad = group(g, mouth - .1, deck + .46, z, -Math.PI / 2)
  box(ad, frame, 0, 0, 0, wide - .2, 1.16, .16)
  const n = Math.round((wide - .2) / 2.3), w = (wide - .2) / n
  for (let i = 0; i < n; i++) {
    const x = (i + .5) * w - wide / 2 + .1, k = i + (first ? 1 : 0) + number
    box(ad, milk, x, 0, .08, w - .08, 1.04, .004)
    if (k % 2) sheet(ad, landscape(k), x, 0, .084, 1.62, .972)
    else sheet(ad, restAd(), x, 0, .084, w - .1, (w - .1) * .179)
  }
}

// Plan of the station and the ways out on two posts
function guideStand(g: Group, x: number, z: number, yaw: number) {
  const at = spot(g, x, z, yaw)
  for (const e of [-1, 1]) box(at, steel, e * 1.36, .98, -.03, .08, 1.96, .08)
  box(at, frame, 0, 1.24, 0, 2.66, 1.36, .07)
  sheet(at, stationPlan(), -.47, 1.24, .037, 1.58, 1.26)
  sheet(at, waysOut(), .82, 1.24, .037, .95, 1.26)
  stand(x, z, 2.8, .14, 1.96, yaw)
}

// A lift between four bright posts, on a base of brick. Its doors look east.
function lift(g: Group, s: Side, x1: number, x2: number, u1: number, u2: number, letter: string) {
  const x = (x1 + x2) / 2, z = s * (u1 + u2) / 2, w = x1 - x2, d = u2 - u1, high = 3
  const at = spot(g, x, z, 0)
  box(at, panes, 0, high / 2, 0, w - .16, high, d - .16)
  for (const [yaw, span, off] of [[0, w, d / 2], [Math.PI, w, d / 2], [Math.PI / 2, d, w / 2]]) {
    const side = group(at, Math.sin(yaw) * (off - .06), 0, Math.cos(yaw) * (off - .06), yaw)
    sheet(side, brick(), 0, .32, .012, span - .3, .64)
    for (const t of [-.5, 0, .5]) box(side, grey, t * (span - .34), high / 2, .01, .07, high, .04)
    for (const y of [.68, 1.9, high - .05]) box(side, grey, 0, y, .012, span - .3, .07, .05)
    bill(side, stationPlan(), -span / 4 + .05, 1.28, 1.02, .84)
    bill(side, liftSign(letter), span / 4 - .05, 2.38, .8, .8, null).position.z = .04
  }
  const front = group(at, -(w / 2 - .06), 0, 0, -Math.PI / 2)
  for (const t of [-1, 1]) {
    sheet(front, brick(), t * (d / 2 - .55), .32, .03, .8, .64)
    bill(front, t > 0 ? waysOut() : stationPlan(), t * (d / 2 - .55), 1.32, .62, .8)
  }
  box(front, grey, 0, 1.12, .02, 1.5, 2.24, .08)
  sheet(front, liftDoor(), 0, 1.08, .066, 1.1, 2.14)
  bill(front, liftSign(letter), .1, 2.66, .62, .62, null).position.z = .04
  box(at, grey, 0, high + .06, 0, w + .06, .14, d + .06)
  for (const ex of [-1, 1]) for (const ez of [-1, 1]) {
    rod(at, limeade, ex * (w / 2 - .1), 0, ez * (d / 2 - .1), ex * (w / 2 - .1), high + .16, ez * (d / 2 - .1), .14, 14)
  }
  warning(g, x2 - .35, z, 1.2, Math.PI / 2)
  const middle = (u1 + u2) / 2
  strip(g, x2 - .82, s * (4.9 + middle) / 2, middle - 4.9, Math.PI / 2)
  stand(x, z, w, d, high)
}

// Two escalators down to the ground floor, between low walls. They are closed.
function descent(g: Group, s: Side, {x: [end, start], u: [u1, u2]}: typeof sinks[number]) {
  const middle = (u1 + u2) / 2, z = s * middle, wide = u2 - u1
  for (const u of [u1 - .1, u2 + .1]) {
    parapet(g, start + .2, s * u, end + .02, s * u, panelling, 1.02)
    // Mesh in steel frames keeps the queue together.
    const at = spot(g, start + 1.05, s * u, 0)
    for (const y of [.12, 1.0]) rod(at, bright, -.8, y, 0, .8, y, 0, .024, 10)
    for (const x of [-.8, .8]) rod(at, bright, x, 0, 0, x, 1, 0, .028, 10)
    for (let k = 1; k < 20; k++) rod(at, lattice, -.8 + k * .08, .12, 0, -.8 + k * .08, 1, 0, .006, 4)
    stand(start + 1.05, s * u, 1.7, .08, 1.05)
  }
  const slope = Math.tan(Math.PI / 6), long = start - end, flat = .45, low = (d: number) => deck - Math.max(0, d - flat) * slope
  const shaft = spot(g, (start + end) / 2, z, 0)
  for (const e of [-1, 1]) box(shaft, wall, 0, -1.3, e * (wide / 2 - .03), long, 2.56, .06)
  box(shaft, dark, 0, -2.5, 0, long - .04, .06, wide - .04)
  const along = (mat: Material, zz: number, from: number, to: number, high: number, h: number, w: number) => {
    const [y1, y2] = [low(from), low(to)]
    box(g, mat, start - (from + to) / 2, (y1 + y2) / 2 + high, zz, Math.hypot(to - from, y2 - y1) + .02, h, w, 0, 0, Math.atan2(y1 - y2, to - from))
  }
  for (const c of [-.74, .74]) {
    warning(g, start + .5, z + c, 1, Math.PI / 2)
    box(g, grey, start + .1, deck + .006, z + c, .55, .012, 1.05)
    for (let d = .1; d < long - .1; d += .38) {
      box(g, dark, start - d - .19, low(d + .2) - .1, z + c, .38, .22, .9)
      for (let k = 0; k < 9; k++) box(g, steel, start - d - .19, low(d + .2) + .014, z + c + (k - 4) * .1, .37, .006, .05)
    }
    for (const e of [-1, 1]) for (const [from, to] of [[-.5, flat], [flat, long]]) {
      const at = z + c + e * .54
      along(steel, at, from, to, .22, .5, .1)
      along(panes, at, from, to, .6, .5, .02)
      along(rubber, at, from, to, .88, .07, .09)
    }
  }
  const fence = group(g, start + .75, deck, z, -Math.PI / 2)
  barrier(fence, 0, 1, once('closed/escalator', () => outOfUse('エスカレーター点検中', 'Escalator under inspection')), wide / 2 - .2)
  stand(start + .75, z, .2, wide, 1.3)
  hang(g, s, start + 1.3, middle, 4.2, .427, guideBoard(islands[0], 'back'), guideBoard(islands[1], 'on'), Math.PI / 2, deck + 2.6)
}

export async function furnishHalls(g: Group) {
  const prints = await posters()
  for (const s of [-1, 1] as Side[]) {
    const number: Upper = s < 0 ? 5 : 6
    for (const w of arrivals) if (w.side === s) well(g, w)
    for (const k of sinks) if (k.side === s) descent(g, s, k)
    // As in photographs of the station: the number of the track outside the
    // columns, departures and a clock side by side within them, a few metres
    // behind the guide to the stairs. The front looks west, with north on its left.
    const facing = <A>(art: (n: Upper, right: boolean) => A) => [art(number, s > 0), art(number, s < 0)]
    const [track, trackBack] = facing(trackBoard), trains = upperDepartures(number, s > 0)
    for (const [x, u] of s < 0 ? [[9, 4.75], [-41.2, 4.75]] : [[-33.5, 4.95]]) {
      hang(g, s, x, u, 1.3, .439, track, trackBack, Math.PI / 2, deck + 2.75)
    }
    for (const [x, u, t] of s < 0 ? [[-21.7, 6.9, 8.5]] : [[-20.5, 6.8, 8.3], [7.6, 5.7, 7.2]]) {
      // Both are larger than those on the lower platforms.
      const y = deck + 2.92, k = 1.35
      const led = group(g, x, y, s * u, Math.PI / 2), time = group(g, x, y, s * t, Math.PI / 2)
      for (const o of [led, time]) o.scale.setScalar(k)
      departureBoard(led, trains)
      strap(led, board.w, board.h, (roofY(u, s) - .1 - y) / k)
      clock(time, true, (roofY(t, s) - .1 - y) / k)
    }
    if (s < 0) hang(g, s, -63.9, row + .1, 2.3, .715, upperName(number, true), upperName(number, false), 0, deck + 2.62)
    // Long boards across the platform, before the stairs on either side: where, for which
    // stairs, and the lower edge
    for (const [x, island, u, w, low] of s < 0
      ? [[35.3, 0, 7.4, 3.6, 2.5], [-14.1, 0, 8.95, 4.9, 2.35], [-30.8, 1, 9.3, 4.6, 2.3], [-51.5, 1, 8.35, 3.9, 2.6]]
      : [[19.3, 0, 7.1, 4.2, 2.5], [-13.5, 0, 8.9, 4.8, 2.25], [-33.7, 1, 9, 5, 2.25], [-56, 1, 8, 3.8, 2.5]]) {
      const h = w * .1017, [front, rear] = (x > 0 ? ['on', 'back'] : ['back', 'on']) as ('on' | 'back')[]
      const back = s < 0 && x === -14.1 ? choiceBoard(islands[0]) : guideBoard(islands[island], rear)
      hang(g, s, x, u, w, h, guideBoard(islands[island], front), back, Math.PI / 2, deck + low + h / 2)
    }
    // One along the edge of the hall, with a plain back towards the tracks of platform 5
    // and towards the stairs of platform 6
    const [turnX, turnU] = s < 0 ? [-16.2, 11.9] : [-29.9, 11.8]
    hang(g, s, turnX, turnU, 2.5, .44, frame, turnBoard(number), 0, deck + 2.56)
    for (const [x, u] of riveted(s)) stand(x, s * u, .4, .4, 3)
    if (s < 0) {
      for (const [x, u] of round) stand(x, -u, .3, .3, 3)
      // Boards beside the columns at the heads of both stairs
      for (const [i, x] of [inHall[s][2], inHall[s][5]].entries()) {
        const at = spot(g, x + .05, .34 - eaves, -Math.PI / 2)
        box(at, frame, 0, 1.08, 0, .3, 2.1, .1)
        sheet(at, headBoard(islands[i]), 0, 1.15, .054, .27, 1.755)
        stand(x, .34 - eaves, .2, .34, 2.1)
      }
      // An illuminated advertisement at the edge of the hall, beside the milk stand
      hang(g, s, 6.2, 10.3, 1.75, 1.05, landscape(1), landscape(3), 0, deck + 2.9)
    }
    for (const x of s < 0 ? [inHall[s][2], inHall[s][6]] : [inHall[s][0], inHall[s][2]]) for (const e of [-1, 1]) {
      const at = spot(g, x + e * .15, s * eaves, e * Math.PI / 2)
      sheet(at, columnSign(number, e > 0 ? '→' : '←'), 0, 1.3, .006, .24, 1.1)
    }
    // Steel covers over the joints between the sections of the floor, and gutters
    for (const x of s < 0 ? [-42.5, -50.2] : [3.6, -35, -42]) {
      const end = Math.min(9.6, wallDepth(s, x)), from = edge + curb
      box(g, joint, x, deck + .001, s * (from + end) / 2, .24, .003, end - from)
    }
    for (const [a, b, u] of s < 0 ? [[-48, -66, 11.2]] : [[-43, -63.5, 10.5]]) box(g, capping, (a + b) / 2, deck + .0015, s * u, a - b, .004, .2)

    // Discs over the edge mark where the trains stop.
    for (const x of s < 0 ? [12.4, -46] : [-12.4, 31.8]) {
      const disc = group(g, x, deck + 2.68, s * 4)
      rod(disc, frame, -.025, 0, 0, .025, 0, 0, .25, 24)
      for (const e of [-1, 1]) {
        const face = new Mesh(once('sobu/disc', () => new CircleGeometry(.235, 24)), stopMark())
        face.position.x = e * .029
        face.rotation.y = e * Math.PI / 2
        disc.add(face)
      }
      const high = roofY(4, s) - deck - 2.68
      rod(disc, frame, 0, .24, 0, 0, high, 0, .018, 6)
    }

    // A fence with a gate for the staff at both ends.
    for (const [x, turn] of [[west - .3, -1], [east + .3, 1]]) {
      const from = edge + .3, wide = narrow - from
      for (const y of [.1, 1, 1.9]) rod(g, bright, x, deck + y, s * from, x, deck + y, s * narrow, .028, 8)
      for (let k = 0; k <= 56; k++) {
        const u = from + wide * k / 56
        rod(g, bright, x, deck + .02, s * u, x, deck + 1.9, s * u, k % 14 ? .01 : .035, 6)
      }
      const sign = endSign()
      for (const u of [5.2, 8.4]) {
        box(g, steel, x + turn * .03, deck + 1.3, s * u, .03, .52, 1)
        sheet(g, sign, x + turn * .048, deck + 1.3, s * u, .96, .48, turn * Math.PI / 2)
      }
    }
  }
  south(g, prints)
  north(g, prints)
}

// Platform 5
function south(g: Group, prints: Material[]) {
  const s = -1
  const on = (x: number, u = wallDepth(s, x)) => spot(g, x, s * u, 0)
  // In the west a plain wall, then the way to the stairs of the gate behind a shutter
  bill(on(34.3), prints[0], 0, 1.5, .94, 1.29)
  vend(g, 37.5, s * (narrow - .5), 0, false)
  seats(g, 35.7, s * (narrow - .42), 0, 3)
  const way = spot(g, (gate[0] + gate[1]) / 2, s * (narrow - .1), 0), broad = gate[0] - gate[1]
  box(way, frame, 0, lintel / 2, -.05, broad, lintel, .1)
  sheet(way, slats(), 0, 1.24, .004, broad - .1, 2.46)
  box(way, paint(0xf0b51c, .5, .05), 0, 2.72, .03, broad, .3, .05)
  sheet(way, closure('電気街口', 'Electric Town Gate'), 0, 1.5, .012, 1.5, .97)
  box(way, wall, .034 - broad / 2, lintel / 2, .35, .068, lintel, .7)
  // West of it stands a pillar with the way to the tracks below.
  {
    const [w, d] = [.72, 1.12], x = gate[0] + w / 2 - .12, at = spot(g, x, s * (narrow - d / 2), 0)
    box(at, milk, 0, 1.75, 0, w, 3.5, d)
    box(at, capping, 0, .08, 0, w + .03, .16, d + .03)
    sheet(group(at, -w / 2 - .005, 1.32, 0, -Math.PI / 2), pillarBoard(), 0, 0, 0, 1.02, 1.53)
    sheet(at, columnSign(5, '←'), 0, 1.4, d / 2 + .006, .36, 1.6)
    stand(x, s * (narrow - d / 2), w, d, 3)
  }
  strip(g, 32, s * (4.9 + 9.9) / 2, 5, Math.PI / 2)
  const maps = on(27.9)
  bill(maps, stationPlan(), -.62, 1.5, 1.7, 1.38)
  bill(maps, waysOut(), .88, 1.5, 1.06, 1.38)

  // Shop behind a green front
  {
    const [x1, x2] = shops.green, x = (x1 + x2) / 2, wide = x1 - x2, deep = 2.9
    const front = wallDepth(s, x), at = spot(g, x, s * front, 0)
    for (const e of [-1, 1]) box(at, greens, e * (wide / 2 - .06), 1.56, -deep / 2, .12, 3.1, deep)
    box(at, milk, 0, 3.075, -deep / 2, wide - .03, .05, deep - .03)
    box(at, greens, 0, 2.78, .06, wide, .66, .16)
    sheet(at, shopFascia(), 0, 2.78, .144, wide - .1, .5)
    sheet(at, shopShelves(), 0, 1.24, -1.9, wide - .2, 2.46)
    box(at, milk, 0, 2.47, -1, wide - .2, .05, 1.9)
    for (const t of [-2, 0, 2]) box(at, tube, t, 2.43, -.8, 1.6, .03, .1)
    box(at, greens, .25 - wide / 2, 1.24, .02, .5, 2.46, .1)
    box(at, milk, 1.9, .5, -.4, 2.2, 1, .55)
    const goods = [0xc8382b, 0x2b6cae, 0xefc12f, 0x3c8f55, 0xf0ede1, 0xe88632].map(c => paint(c, .5, .02))
    for (let k = 0; k < 2; k++) {
      const rx = -.6 + k * 1.2
      box(at, steel, rx, .36, -.3, 1.1, .72, .5)
      for (let row = 0; row < 3; row++) for (let i = 0; i < 6; i++) {
        box(at, goods[(k * 5 + row * 2 + i) % 6], rx - .45 + i * .18, .82 + row * .13, -.16 - row * .14, .15, .2, .05, -.4)
      }
    }
    stand(x, s * (front + deep / 2), wide, deep, 3.1)
    // Its wall goes on to the west, up to a pillar.
    const side = on(x1 + .95)
    box(side, greens, 0, 1.56, .03, 1.9, 3.1, .08)
    box(side, greens, .98, 1.56, .1, .3, 3.1, .26)
    bill(group(side, 0, 0, .07), prints[3 % prints.length], -.1, 1.5, .94, 1.29)
  }
  // A bright counter for coffee, in a box that stands out from the wall behind it
  {
    const [x1, x2] = [17.75, 13.4], x = (x1 + x2) / 2, wide = x1 - x2, front = wallDepth(s, x1) - .12, back = wallDepth(s, x2) + .1
    const at = spot(g, x, s * front, 0)
    box(at, milk, 0, lintel / 2, -.05, wide, lintel, .1)
    sheet(at, cafe(), 0, lintel / 2, .006, wide - .04, lintel - .06)
    box(at, steel, 0, .03, .03, wide, .06, .1)
    box(g, milk, x2 + .05, deck + lintel / 2, s * (front + back) / 2, .1, lintel, back - front)
    box(g, milk, (x2 + 15.5) / 2, deck + lintel, s * (front + back) / 2, 15.5 - x2, .08, back - front)
    bill(spot(g, x2, s * (front + back) / 2, -Math.PI / 2), prints[1], 0, 1.5, .94, 1.29)
    stand(x, s * (front + back) / 2, wide, back - front, 3.1)
    leaf(on(12.4), -.42, .8)
    leaf(on(12.4), .42, .8)
  }

  // The milk stand
  {
    const [x1, x2] = shops.milk, x = (x1 + x2) / 2, wide = x1 - x2, at = spot(g, x, s * (wallDepth(s, x) + .03), 0), counter = group(at, 0, 0, .02)
    box(counter, paint(0x1d5b9c, .5, .06), 0, .5, 0, wide, 1, .1)
    sheet(counter, milkCase(), 0, .55, .056, wide - .16, .84)
    box(at, milk, 0, 1.03, -.08, wide + .1, .06, .5)
    box(at, frame, 0, 2.62, -.08, wide + .1, .82, .22)
    sheet(at, milkStand(), 0, 2.62, .035, wide, .76)
    for (const e of [-1, 1]) {
      box(at, wall, e * (wide / 2 + .02), 1.5, -.86, .08, 3, 1.76)
      sheet(at, shelves(), e * wide / 4, 1.72, -1.67, wide / 2 - .04, 1.5)
    }
    box(at, wall, 0, 3.02, -.86, wide + .12, .06, 1.8)
    box(at, wall, 0, 1.5, -1.73, wide + .12, 3, .06)
    box(at, tube, 0, 2.94, -.9, wide - .8, .03, .06)
    const banner = group(at, -wide / 2 + .34, 2.21, .02)
    for (const e of [-1, 1]) sheet(banner, milkBanner(), 0, -.4, e * .003, .3, .8, e > 0 ? 0 : Math.PI)
    for (let i = 0; i * .33 < wide - 1; i++) {
      rod(at, i % 3 ? milk : paint(0xb98550, .3), -wide / 2 + .5 + i * .33, 1.06, -.1 - (i % 2) * .1, -wide / 2 + .5 + i * .33, 1.2, -.1 - (i % 2) * .1, .03, 10)
    }
    stand(x, s * (wallDepth(s, x) + .9), wide + .2, 1.9, 3)
  }

  // Machines stand side by side along the slanting walls of the office.
  for (const [[[x2, u2], [x1, u1]], start, count] of [[oblique[1], .62, 3], [oblique[0], 1.9, 8]] as const) {
    const long = Math.hypot(x1 - x2, u2 - u1), yaw = Math.atan2(u1 - u2, x1 - x2)
    for (let k = 0; k < count; k++) {
      const t = (start + k * 1.27) / long
      vend(g, x2 + (x1 - x2) * t + Math.sin(yaw) * .5, -u2 + (u2 - u1) * t + Math.cos(yaw) * .5, yaw, count === 3 ? k === 2 : k % 5 === 2)
    }
  }
  const rear = hallDepth(s, -5)

  // The wall behind the stairs of platform 1/2 up to the concourse
  for (const x of [-.75, -2, -3.25]) vend(g, x, s * (rear - .5), 0, x === -2)
  brew(g, -4.5, s * (rear - .42), 0)
  bill(on(-5.95, rear), grille(), 0, 1.72, 1.5, 1.0)
  // In front of the stairs a hydrant, and beside the next ones a booth with posters and
  // a machine. The plan of the station faces the track, below the name.
  {
    reel(g, -3.45, s * 14.52, 0)
    const [x1, x2] = [-19.9, -22.3], x = (x1 + x2) / 2, behind = rear + .22
    const booth = spot(g, x, s * behind, Math.PI)
    box(booth, milk, 0, .99, 0, x1 - x2, 1.98, .5)
    for (const t of [-1, 0, 1]) box(booth, steel, t * (x1 - x2) / 2.02, .99, .251, .03, 1.96, .006)
    for (const t of [-1, 1]) bill(booth, prints[(t + 2) % prints.length], t * .66, 1.2, .78, 1.07, null).position.z = .256
    stand(x, s * behind, x1 - x2, .5, 2)
    vend(g, x2 - .7, s * (behind + .2), Math.PI, false)
    guideStand(g, -22.3, s * 14.3, 0)
    hang(g, s, -23.2, 13.3, 2.3, .715, upperName(5, true), upperName(5, false), 0, deck + 2.5)
    // A long board across the hall, on the way from the concourse
    hang(g, s, -15.6, 22.6, 4.2, .427, guideBoard(islands[0], 'on'), guideBoard(islands[1], 'on'), 0, deck + 2.5)
    for (const [x, exit] of [[-12.2, false], [-14.4, true]] as const) {
      const sign = group(g, x, deck + 3.2, s * (rear + .02), Math.PI)
      box(sign, steel, 0, 0, .1, 1.84, .46, .06)
      sheet(sign, hallSign(exit), 0, 0, .134, 1.8, .42)
      for (const e of [-.7, .7]) box(sign, dark, e, 0, .05, .05, .3, .1)
    }
  }
  // A drain runs across the floor where the halls meet.
  box(g, capping, -19, deck + .002, s * (rear - .1), 22.8, .004, .3)
  for (const e of [-.08, 0, .08]) box(g, frame, -19, deck + .0035, s * (rear - .1 + e), 22.6, .003, .018)
  // A machine stands at the beginning of the slanting wall further east.
  {
    const [a, b] = [-33.9, -35.2].map(x => [x, hallDepth(s, x)]), turn = Math.atan2(a[1] - b[1], a[0] - b[0])
    for (const [x, u] of [a, b]) vend(g, x + .5 * Math.sin(turn), s * u + .5 * Math.cos(turn), turn, x < -35)
  }

  // East of it: a pillar, benches, pictures and the lift
  for (const [x, u] of [[cased.x, cased.u], [-43.5, 14.75]]) {
    const at = spot(g, x, s * u, 0), w = .82
    box(at, milk, 0, 1.75, 0, w, 3.5, w)
    box(at, capping, 0, .08, 0, w + .03, .16, w + .03)
    for (const e of [0, 1, 2, 3]) {
      const side = group(at, 0, 0, 0, e * Math.PI / 2)
      for (const y of [1.2, 2.4]) box(side, steel, 0, y, w / 2 + .001, w, .012, .006)
      if (e === 0) sheet(side, columnSign(5, '←'), 0, 1.4, w / 2 + .006, .3, 1.38)
      if (e === 1) bill(group(side, 0, 0, w / 2), prints[1], 0, 1.5, .62, .85)
    }
    for (const t of [-.12, .12]) rod(at, lattice, -.55, 0, t, -.55, 3.4, t, .045, 8)
    stand(x, s * u, 1, w + .05, 3)
  }
  lift(g, s, -52.9, -56.7, 16.2, 19.1, 'C')
  const back = hallDepth(s, -50)
  brew(g, -48.1, s * (back - .42), 0)
  for (const [i, x] of [-44.9, -46.5].entries()) bill(on(x, back), landscape(i), 0, 1.6, 1.3, .78)
  bill(on(-50.6, back), sash(), 0, 1.75, 1.7, .74)
  for (const [i, x] of [-58.6, -63].entries()) bill(on(x, back), landscape(i + 2), 0, 1.72, 1.5, .9)
  bill(on(-60.8, back), sash(), 0, 1.75, 1.7, .74)
  for (const x of [-59.2, -62.8]) seats(g, x, s * (back - .42), 0, 5)
  for (const [i, x] of [-67.1, -68.4, -69.7].entries()) vend(g, x, s * (back - .5), 0, i === 1)
  bin(g, -66.05, s * (back - .3), 0)
  bill(on(-43.3, back), stationPlan(), 0, 1.55, 1.36, 1.1)

  concourseKit(g, prints)
}

// What the sheet on a closed shutter says
const closure = (ja: string, en: string) => once('sobu/closure/' + ja, () => label(768, 496, c => {
  rect(c, '#fbfaf2', 0, 0, 768, 496)
  rect(c, '#c7331f', 0, 0, 768, 92)
  txt(c, '改良工事中', 384, 48, 60, white, 800)
  txt(c, ja + ' 方面', 384, 156, 60, '#1b1b18', 800)
  txt(c, en, 384, 222, 36)
  txt(c, 'この先 通り抜けできません', 384, 312, 50)
  txt(c, 'Closed for construction', 384, 376, 40)
  txt(c, 'のりかえは階段をご利用ください', 384, 448, 36, '#4c4c48')
}))
// Shutter of narrow upright boards
const ribbed = () => siding('cool')
// A plain steel door for the staff
function leaf(at: Group, x: number, w: number) {
  box(at, steel, x, 1.05, .015, w + .14, 2.1, .05)
  box(at, milk, x, 1.03, .03, w, 2, .03)
  rod(at, steel, x + w * .36, .96, .09, x + w * .36, 1.12, .09, .013, 8)
  for (const y of [.98, 1.1]) rod(at, steel, x + w * .36, y, .05, x + w * .36, y, .09, .01, 6)
}

function concourseKit(g: Group, prints: Material[]) {
  const s = -1, {x: [x1, x2], from, to} = concourse, rear = from
  // Shop in the corner, its front cut off at an angle
  {
    const [[p, c], [b, e]] = oblique[2], a = x1, d = recess - .1, high = 2.62
    const runs = [[a, c, p, c], [p, c, b, e], [b, e, b, d], [b, d, a, d]]
    for (const [i, [p, q, r, t]] of runs.entries()) {
      const long = Math.hypot(r - p, t - q), at = spot(g, (p + r) / 2, s * (q + t) / 2, Math.atan2(t - q, r - p))
      box(at, wall, 0, high / 2, -.06, long, high, .12)
      box(at, milk, 0, high + .5, -.3, long, .05, .6)
      const n = Math.max(1, Math.round(long / 2))
      for (let k = 0; k < n; k++) sheet(at, i === 1 ? slidingDoor() : timber(), (k + .5) * long / n - long / 2, high / 2, .004, long / n, high)
      box(at, greens, 0, high - .12, .06, long + .06, .42, .12)
      sheet(at, shopFascia(long < 3), 0, high - .12, .124, long, .36)
      for (let k = 0; k < 7; k++) box(at, lattice, 0, high + .16 + k * .06, .02, long, .035, .05)
      if (!i) bill(at, screen(), .5, 1.5, 1.5, .96, frame)
      if (i === 2) for (const k of [-1, 1]) bill(at, prints[(k + 3) % prints.length], k * .9, 1.35, .94, 1.29)
    }
    stand((a + p) / 2, s * (c + d) / 2, p - a, d - c, 3)
    stand((a + b) / 2, s * (e + d) / 2, b - a, d - e, 3)
    // A lattice closes the gap to the wall.
    const gap = spot(g, (b + inner) / 2, s * (d - .6), 0), wide = inner - b
    for (const y of [.08, .94]) rod(gap, lattice, -wide / 2, y, 0, wide / 2, y, 0, .022, 8)
    for (const [f, t] of [[0, 1], [1, 2], [1, 0], [2, 1]]) rod(gap, lattice, f * wide / 2 - wide / 2, .08, 0, t * wide / 2 - wide / 2, .94, 0, .016, 6)
    stand((b + inner) / 2, s * (d - .6), wide, .1, 1)
    leaf(spot(g, a, s * (rear + 1.7), Math.PI / 2), 0, .9)
  }
  // Eastern wall: posters, a window behind a lattice, notices
  const at = (u: number) => spot(g, inner, s * u, Math.PI / 2)
  cabinet(g, inner + .17, s * (recess + .8), Math.PI / 2)
  for (const [i, u] of [37.4, 38.6, 39.8].entries()) bill(at(u), prints[(i + 1) % prints.length], 0, 1.5, 1, 1.37)
  glazing(at(42.7), 3.6)
  for (const u of [45.2, 47.4]) bill(at(u), notice('smoke'), 0, 1.55, .5, .7, null)
  // Western wall with more windows, pictures and machines
  const on = (u: number) => spot(g, x2, s * u, -Math.PI / 2)
  cabinet(g, x2 - .17, s * 25.6, -Math.PI / 2)
  leaf(on(27.1), 0, .9)
  glazing(on(30.3), 4)
  for (const u of [28.8, 32]) vend(g, x2 - .5, s * u, -Math.PI / 2, false)
  for (let i = 0; i < 4; i++) bill(on(33.6 + i * 1.45), landscape(i), 0, 1.6, 1.35, .81)
  // Panels shut off the far corner for the works.
  const [h1, h2] = [39.6, -12.4]
  const wallOff = (x: number, z: number, long: number, yaw: number) => {
    const at = spot(g, x, z, yaw), n = Math.round(long / 1.8)
    box(at, milk, 0, 1.3, -.04, long, 2.6, .05)
    for (let k = 0; k < n; k++) sheet(at, hoarding(k === 1), (k + .5) * long / n - long / 2, 1.3, .002, long / n, 2.6)
    for (let k = 0; k <= n; k++) rod(at, steel, k * long / n - long / 2, 0, -.1, k * long / n - long / 2, 2.6, -.1, .024, 6)
    stand(x, z, long, .1, 2.6, yaw)
  }
  wallOff((h2 + x2) / 2, s * h1, x2 - h2, 0)
  wallOff(h2, s * (h1 + to) / 2, to - h1, -Math.PI / 2)
  box(g, greens, h2 + .02, deck + 1.3, s * h1 + .02, .12, 2.62, .12)
  // Far wall: windows on both sides of the way to the escalators
  glazing(spot(g, -21.3, s * to, 0), 5.4)
  const [p, q] = gateway
  for (const [x, n] of [[q - .32, 4], [p + .32, 3]] as const) {
    const post = spot(g, x, s * (to - .12), 0)
    box(post, frame, 0, 1.5, 0, .58, 3, .3)
    sheet(post, postBoard(n), 0, 1.5, .154, .54, 2.7)
    stand(x, s * (to - .12), .6, .3, 3)
  }
  const sign = group(g, (p + q) / 2, deck + 2.46, s * (to - .1))
  box(sign, frame, 0, 0, 0, 2.9, .4, .2)
  sheet(sign, downSign(islands[1]), 0, 0, .104, 2.8, .35)
  const fence = group(g, (p + q) / 2, deck, s * (to - .5))
  barrier(fence, 0, -1, once('closed/escalator', () => outOfUse('エスカレーター点検中', 'Escalator under inspection')), 1.45)
  stand((p + q) / 2, s * (to - .5), 3.2, .2, 1.3)
  warning(g, (p + q) / 2, s * (to - 1.2), 2.8, 0)
  strip(g, (p + q) / 2, s * (to - 1.5 + from + .5) / 2, to - 2 - from, Math.PI / 2)
}
const slidingDoor = () => once('sobu/sliding', () => label(512, 640, c => {
  rect(c, '#b5bab7', 0, 0, 512, 640)
  for (const x of [14, 262]) {
    rect(c, '#cfe0e0', x, 30, 236, 596)
    rect(c, '#e6f0ec', x, 30, 236, 220)
    rect(c, '#2f9a4b', x, 330, 236, 44)
    rect(c, '#ffffff', x + 40, 344, 150, 14)
  }
  rect(c, '#8b918f', 250, 20, 12, 620)
}, .35))
// Tall windows in front of a brace, with a lattice along the floor
function glazing(at: Group, w: number) {
  const n = Math.round(w / .9), glass = paint(0xc4d4d6, .2, .1, .25)
  box(at, steel, 0, 1.72, .012, w + .16, 2.06, .03)
  for (let k = 0; k < n; k++) {
    const x = (k + .5) * w / n - w / 2
    box(at, glass, x, 1.42, .03, w / n - .1, 1.26, .02)
    box(at, glass, x, 2.4, .03, w / n - .1, .5, .02)
  }
  for (const [a, b] of [[-1, 1], [1, -1]]) {
    const m = n > 2 ? n : 2
    for (let k = 0; k < m; k++) rod(at, lattice, (k + (a > 0 ? 1 : 0)) * w / m - w / 2, .08, .1, (k + (b > 0 ? 1 : 0)) * w / m - w / 2, .9, .1, .014, 5)
  }
  for (const y of [.06, .94]) rod(at, lattice, -w / 2, y, .1, w / 2, y, .1, .022, 8)
  for (let k = 0; k <= n; k++) rod(at, lattice, k * w / n - w / 2, 0, .1, k * w / n - w / 2, .94, .1, .018, 6)
}

// Platform 6
function north(g: Group, prints: Material[]) {
  const s = 1, close = wallDepth(s, 0)
  const on = (x: number, u = wallDepth(s, x)) => spot(g, x, s * u, Math.PI)
  // In the west a wall with narrow windows above a sloping base, with seats along it
  {
    const from = 29.9, to = west - .4, long = to - from, at = on((from + to) / 2)
    panel(at, concrete, [[0, 0], [.98, 0], [.98, .34], [.1, .92], [0, .92]], 0, long, 'x')
    for (let x = -long / 2 + 1.6; x < long / 2; x += 1.6) box(at, dark, x, .34, .5, .01, .7, .98)
    for (let k = 0; k < 5; k++) sheet(at, slit(), (k - 2) * 1.65, 2.1, .012, .4, 1)
    stand((from + to) / 2, narrow - .5, long, 1, .9)
    seats(g, 34.2, narrow - 1.34, Math.PI, 5)
  }
  // A tearoom with its name on brown boards above a white ledge, and its shutter
  {
    const x = 27, at = on(x), umber = umberBoards()
    sheet(at, teahouse(), 0, 1.95, .03, 5.4, 1.54)
    box(at, milk, 0, .94, .2, 5.4, .46, .4)
    box(at, milk, 0, .36, .42, 5.4, .72, .84)
    for (const t of [-1.35, 0, 1.35]) box(at, steel, t, .36, .843, .014, .72, .004)
    sheet(at, umber, 0, 2.99, .03, 5.4, .54)
    stand(x, narrow - .42, 5.4, .84, 1)
    for (const [x, w, deep] of [[23.65, 1.3, .9], [22.75, .5, 1]] as const) {
      const pillar = on(x, narrow)
      box(pillar, umber, 0, 1.62, deep / 2, w, 3.24, deep)
      box(pillar, steel, 0, .09, deep / 2, w + .01, .18, deep + .01)
      stand(x, narrow - deep / 2, w, deep, 3)
    }
    bill(group(on(22.75, narrow), 0, 0, 1), notice('smoke'), 0, 1.55, .3, .42, null)
    const [x1, x2] = door, wide = x1 - x2, shut = on((x1 + x2) / 2, narrow - .03)
    sheet(shut, slats('#c9cac2'), 0, 1.2, .004, wide, 2.4)
    box(shut, umber, 0, 2.82, .03, wide, .84, .06)
    warning(g, (x1 + x2) / 2, narrow - .45, wide - .1, 0)
    // A plan of the shops on the side of the niche and another beside it
    const side = spot(g, x2 + .006, (close + narrow) / 2, Math.PI / 2), end = on((x2 + 18.5) / 2, close)
    box(side, milk, 0, 1.62, -.03, narrow - close, 3.24, .06)
    sheet(side, directory(), 0, 1.46, .006, .84, 1.57)
    box(end, umber, 0, 1.62, .03, x2 - 18.5, 3.24, .06)
    sheet(end, directory(), 0, 1.46, .066, .9, 1.68)
  }
  // Toilets in a block of upright boards that stands further out, with a plan of the
  // station and the ways out between them
  {
    const [a, b] = [18.5, 1.2], n = 8, w = (a - b) / n
    for (let k = 0; k < n; k++) sheet(on(a - (k + .5) * w, close), siding('cool'), 0, 1.6, .012, w, 3.2)
    box(on((a + b) / 2, close), steel, 0, .1, .014, a - b, .2, .012)
    for (const [x, women] of [[14.65, false], [3.6, true]] as const) {
      sheet(on(x, close), restroom(women), 0, 1.27, .03, 2.05, 2.54)
      box(on(x, close), frame, 0, 1.27, .016, 2.09, 2.56, .02)
    }
    const maps = on(10.85, close)
    box(maps, frame, 0, 1.24, .03, 2.9, 1.4, .05)
    sheet(maps, stationPlan(), -.52, 1.24, .058, 1.7, 1.3)
    sheet(maps, waysOut(), .88, 1.24, .058, 1, 1.3)
    bill(on(8.8, close), notice('queue'), 0, 1.4, .3, .42)
    leaf(on(1.9, close), 0, .9)
  }
  hang(g, 1, 17.2, 7.6, 1.1, .45, restroomSign(true), restroomSign(false), Math.PI, deck + 2.62)

  // Two rooms between the platform and the stairs of platform 1/2: an office in line with
  // the toilets and a lower kiosk a step behind it
  const wide = arrivals.find(w => w.side === 1 && w.island === islands[0])!
  {
    const [a, b, c] = [-1.75, -4.95, wide.x[0] + .5], front = 10.8, back = 14.4, h = 3.15
    const office = on((a + b) / 2, close), long = a - b
    box(office, wall, 0, h / 2, -.06, long, h, .12)
    for (let k = 0; k < 3; k++) sheet(office, siding('worn'), (k - 1) * long / 3, 2.84, .006, long / 3, .6)
    box(office, steel, 0, 2.53, .01, long, .03, .03)
    box(office, steel, 0, .09, .01, long, .18, .03)
    const end = spot(g, b, (close + front) / 2, -Math.PI / 2)
    box(end, wall, 0, h / 2, -.06, front - close, h, .12)
    bill(end, sash(), 0, 1.85, 1.1, .62)
    box(g, milk, (a + b) / 2, deck + h, (close + back) / 2, long, .06, back - close)
    const place = (x: number) => on(x, close)
    sheet(place(.2), slats('#bdbfb8'), 0, 1.14, .03, 1.2, 2.28)
    for (const e of [-1, 1]) box(place(.2), frame, e * .63, 1.16, .03, .06, 2.32, .06)
    box(place(.2), frame, 0, 2.36, .05, 1.34, .16, .12)
    box(place(-1.35), steel, 0, 1.06, .012, 1, 2.12, .03)
    sheet(place(-1.35), rustyDoor(), 0, 1.03, .03, .86, 2.04)
    for (const x of [-2.6, -3.65]) bill(place(x), sash(), 0, 1.86, .9, .84)
    bill(place(-2.6), reminder(), 0, .92, .6, .8)
    for (const x of [-2.05, -4.05]) rod(g, pipes, x, deck, close - .08, x, deck + h, close - .08, .05, 10)
    reel(g, -4.5, close - .16, Math.PI)
    stand((a + b) / 2, (close + back) / 2, long, back - close, 3)

    // Shutters run around the rounded corner below a green fascia.
    const r = .9, top = 2.5, kiosk = spot(g, 0, 0, 0), lines: [number, number, number, number][] = [[b - 1.2, front, c + r, front]]
    for (let k = 0; k < 4; k++) {
      const [p, q] = [k, k + 1].map(t => t * Math.PI / 8)
      lines.push([c + r - r * Math.sin(p), front + r - r * Math.cos(p), c + r - r * Math.sin(q), front + r - r * Math.cos(q)])
    }
    lines.push([c, front + r, c, 12.3])
    for (const [i, [x1, z1, x2, z2]] of lines.entries()) {
      const long = Math.hypot(x2 - x1, z2 - z1), at = group(kiosk, (x1 + x2) / 2, 0, (z1 + z2) / 2, Math.atan2(z1 - z2, x2 - x1))
      box(at, milk, 0, top / 2, -.03, long + .02, top, .1)
      sheet(at, ribbed(), 0, 1.06, .026, long, 2.1)
      box(at, greens, 0, 2.3, .04, long + .03, .36, .2)
      if (!i) sheet(at, shopFascia(), 0, 2.3, .144, Math.min(long, 3.6), .3)
    }
    // Plywood with two grilles and posters closes its sides.
    for (const [x, z, yaw, w] of [[b - .6, front, Math.PI, 1.2], [c, (12.3 + back) / 2, -Math.PI / 2, back - 12.3]]) {
      const side = spot(g, x, z, yaw)
      box(side, ply, 0, top / 2, -.03, w, top, .1)
      if (yaw > 0) {
        for (const y of [.98, 1.5]) bill(side, grille(), -.16, y, .56, .44)
        bill(side, columnSign(6, '←'), .44, 1.3, .2, .92)
      } else for (const y of [.86, 1.6]) bill(side, prints[y > 1 ? 1 : 3 % prints.length], .2, y, .5, .68)
    }
    box(g, milk, (b + c) / 2 + .1, deck + top, (front + back) / 2 + .1, b - c - .3, .06, back - front - .25)
    stand((b + c) / 2, (front + back) / 2, b - c, back - front, 3)
    // Wall beside the stairs, up to the vault, and a pillar at their head
    box(g, pipes, c - .1, deck + 1.75, back + .02, .34, 3.5, .36)
    sheet(g, columnSign(6, '↙'), c - .275, deck + 1.3, back + .02, .24, 1.1, -Math.PI / 2)
    stand(c - .1, back + .02, .34, .36, 3)
    const beside = spot(g, (a + c) / 2, back, 0), m = Math.round((a - c) / 2.6)
    box(beside, wall, 0, 1.72, -.06, a - c, 3.44, .12)
    for (let k = 0; k < m; k++) sheet(beside, panelling(), (k + .5) * (a - c) / m - (a - c) / 2, 1.72, .004, (a - c) / m, 3.44)
  }
  // Behind it the back wall rises over the stairs, with a board for those who go down.
  const rear = hallDepth(s, -5)
  for (const x of [-3.4, -5.8]) bill(spot(g, x, rear, Math.PI), sash(), 0, 1.3, 1.9, .7)
  {
    const at = on(wide.x[0] - 1.6, rear)
    bill(at, stairBoard(islands[0], false), 0, 1.5, 2.4, .66)
    bill(at, prints[0], 1.9, 1.5, .94, 1.29)
    bill(at, restAd(), 0, 2.5, 2.8, .5)
  }
  // Advertisements hang across the stairs, in front of the wall that ends the vault.
  {
    const x = wide.x[1], us = Array.from({length: 9}, (_, k) => eaves + .02 + k * (rear - eaves - .1) / 8)
    panel(g, wall, [[eaves + .02, climb.below + .06], ...us.map(u => [u, roofY(u, 1, x - .1) + .04]), [rear - .08, climb.below + .06]], x + .06, .1, 'x')
    bill(spot(g, x, 18.25, -Math.PI / 2), restAd(), 0, .2, 5, .89, frame)
    bill(spot(g, x, 18.25, -Math.PI / 2), landscape(2), 0, 1.5, 1.7, 1.02, frame)
  }
  // Two large screens
  for (const x of [-15.4, -17.2]) {
    const at = on(x, rear)
    box(at, frame, 0, 1.15, .2, 1.62, 2.3, .4)
    sheet(at, screen(), 0, 1.15, .404, 1.56, 2.2)
    stand(x, rear - .2, 1.62, .4, 2.3)
  }
  // Machines stand back to back with the wall around the next stairs.
  const mouth = arrivals.find(w => w.side === 1 && w.island !== islands[0])!.x[1] + .22
  for (const z of [17.95, 19.1]) brew(g, mouth + .42, z, Math.PI / 2)
  vend(g, mouth + .5, 20.35, Math.PI / 2, false)
  bin(g, mouth + .3, 21.5, Math.PI / 2)
  // Towards the platform a plan of the station below the name, and two more machines
  guideStand(g, mouth - 1.45, 14.2, Math.PI)
  hang(g, 1, mouth + .4, 12.5, 2.3, .715, frame, upperName(6, false), 0, deck + 2.62)
  {
    const slim = spot(g, mouth - 3.08, 14, Math.PI), large = spot(g, mouth - 4.92, 13.95, Math.PI)
    box(slim, milk, 0, .93, -.02, .66, 1.84, .66)
    sheet(slim, slender(), 0, .93, .315, .62, 1.76)
    stand(mouth - 3.08, 14, .66, .7, 1.9)
    box(large, pillars, 0, .95, 0, 2.1, 1.84, .8)
    sheet(large, terminal(), 0, .95, .405, 2.06, 1.8)
    box(large, dark, 0, .03, 0, 2, .06, .7)
    stand(mouth - 4.92, 13.95, 2.1, .8, 1.9)
  }
  // Beside its head the wall of the hall goes on with a window.
  bill(on(-21.4, rear), grille(), 0, 1.5, 1.9, 1.14)
  passageKit(g, prints)

  // A shop with shutters stands across the corner, under a fascia in pale colours.
  {
    const [[x1, z1], [x2, z2]] = corner, long = Math.hypot(x2 - x1, z2 - z1)
    const at = spot(g, (x1 + x2) / 2, (z1 + z2) / 2, Math.atan2(z1 - z2, x2 - x1)), high = 2.9
    box(at, wall, 0, high / 2, -.08, long, high, .16)
    box(at, grey, -long / 2 + .55, 1.2, .04, 1.1, 2.4, .1)
    bill(group(at, 0, 0, .09), prints[2 % prints.length], -long / 2 + .55, 1.6, .7, .96)
    for (const [x, w] of [[-.55, 1.96], [1.45, 1.96]]) sheet(at, slats('#c3b99c'), x + .1, 1.2, .012, w, 2.4)
    box(at, milk, 0, 2.64, .1, long + .1, .46, .22)
    sheet(at, pastel(), 0, 2.64, .214, long, .4)
    // White boards close its sides.
    const side = spot(g, x2 - .02, (z2 + 16.5) / 2, -Math.PI / 2)
    box(side, milk, 0, high / 2, 0, 16.5 - z2, high, .06)
    stand(x2 + .15, 16.5, .3, .9, 3)
    const other = spot(g, x1, (z1 + rear) / 2, Math.PI / 2)
    box(other, milk, 0, high / 2, 0, rear - z1, high, .06)
    stand(x1 - .9, (z1 + rear) / 2, 1.6, rear - z1, 3)
  }
  for (const z of [20.5, 21.77]) vend(g, -33.15, z, Math.PI / 2, true)
  const back = hallDepth(s, -50)
  for (const x of [-38.3, -39.58, -42.1]) vend(g, x, back - .5, Math.PI, false)
  brew(g, -40.82, back - .42, Math.PI)
  // Shops under one fascia, a pillar of orange tiles and the lift
  {
    const [x1, x2, u] = [-43, -52.4, 13.9], x = (x1 + x2) / 2, long = x1 - x2, at = spot(g, x, u, Math.PI), deep = back - u, high = 2.75
    box(at, milk, 0, high / 2, -deep / 2, long, high, deep - .02)
    for (let k = 0; k < 4; k++) sheet(at, slats('#b6b29f'), -long / 2 + 1.9 + (k + .5) * 1.62, 1.13, .012, 1.58, 2.26)
    sheet(at, timber(), -long / 2 + .9, 1.13, .012, 1.76, 2.26)
    sheet(at, orangeTile(), long / 2 - .35, 1.2, .012, .66, 2.4)
    box(at, paint(0xf3f1ea, .5), .0 + 2.15, 1.13, .014, .2, 2.26, .02)
    box(at, greens, 0, 2.52, .06, long + .04, .46, .14)
    sheet(at, kioskFascia(), 0, 2.52, .134, long, .42)
    const end = spot(g, x1 + .004, u + deep / 2, Math.PI / 2)
    for (const e of [-1, 1]) sheet(end, timber(), e * deep / 4, 1.13, .004, deep / 2, 2.26)
    stand(x, u + deep / 2, long, deep, 3)
    // A pillar at its corner points out the stairs.
    box(g, pillars, x1 + .1, deck + 1.5, u - .3, .5, 3, .56)
    sheet(g, columnSign(6, '←'), x1 + .1, deck + 1.45, u - .586, .3, 1.38, Math.PI)
    sheet(g, columnSign(6, '→'), x1 + .356, deck + 1.45, u - .3, .3, 1.38, Math.PI / 2)
    stand(x1 + .1, u - .3, .5, .56, 3)
  }
  lift(g, s, -52.9, -57, 13.8, 16.4, 'D')
  cabinet(g, -58.1, back - .17, Math.PI)
  bill(on(-60, back), stationPlan(), 0, 1.5, 1.7, 1.38)
  bill(on(-61.7, back), waysOut(), 0, 1.5, 1.06, 1.38)
  for (const x of [-58.9, -62.4]) bill(on(x, back), sash(), 0, 2.62, 1.7, .5)
  bill(on(-68.2, back), restAd(), 0, 2.2, 4.6, .82)
}

// The passage to the north, as far as it can be seen: a noodle shop, pictures and machines
function passageKit(g: Group, prints: Material[]) {
  const {x: [x1, x2], from, shut} = passage, long = shut - from
  const shop = spot(g, x2, from + long / 2 + .1, -Math.PI / 2), n = 2
  for (let k = 0; k < n; k++) {
    const w = (long - .3) / n
    sheet(shop, noodles(), (k + .5) * w - (long - .3) / 2, 1.3, .012, w, 2.6)
  }
  // Its dark front turns the corner towards the stairs, with the name between two windows.
  {
    const navy = paint(0x2c3350, .5, .05), w = 4.6, front = spot(g, x2 + w / 2, from, Math.PI)
    box(front, navy, 0, 1.45, .02, w, 2.9, .05)
    bill(front, prints[0], w / 2 - .62, 1.7, .78, 1.07)
    for (const x of [-.1, 1]) bill(front, sash(), x - .2, 1.9, .9, .7)
    sheet(front, noodleName(), -1.5, 1.72, .05, .8, 1.4)
    box(shop, navy, -long / 2 + .1, 1.45, .02, .36, 2.9, .06)
  }
  for (const [i, z] of [26.2, 27.9].entries()) bill(spot(g, x1, z + .9, Math.PI / 2), i ? prints[0] : landscape(3), 0, 1.35, i ? .94 : 1.6, i ? 1.29 : .96)
  for (const [i, z] of [23.6, 24.94].entries()) vend(g, x1 + .5, z, Math.PI / 2, i === 0)
  // Slats of brown tiles on the floor and ribs under the ceiling
  const cols = 5, rows = 6, [w, d] = [(x2 - x1) / cols, (long - .1) / rows]
  for (let i = 0; i < cols; i++) for (let k = 0; k < rows; k++) {
    const x = x1 + (i + .5) * w, z = from + .1 + (k + .5) * d
    sheet(g, slatted(), x, deck + .0025, z, w, d, 0, -Math.PI / 2)
    sheet(g, siding('cool'), x, low - .004, z, w, d, 0, Math.PI / 2)
  }
  // An advertisement hangs over the way in.
  hang(g, 1, -30.1, from - .45, 3.7, .66, restAd(), restAd(), Math.PI, deck + 2.6)
  // Round lamps with a blue rim under a white ceiling
  for (let z = from + 1.2; z < shut; z += 2.2) for (const x of [-29.2, -32.3]) {
    rod(g, rubber, x, low - .1, z, x, low, z, .09, 14)
    rod(g, tube, x, low - .115, z, x, low - .1, z, .075, 14)
  }
  const end = spot(g, (x1 + x2) / 2, shut, Math.PI)
  box(end, frame, 0, 1.3, .05, 4.9, 2.62, .1)
  for (const e of [-1, 1]) sheet(end, slats(), e * 1.2, 1.24, .104, 2.36, 2.46)
  sheet(end, closure('電気街口', 'Electric Town Gate'), 0, 1.5, .112, 1.7, 1.1)
  strip(g, -30.2, (from + shut) / 2 - .6, long - 1.6, Math.PI / 2)
}
const slatted = () => once('sobu/slatted', () => label(512, 512, c => {
  rect(c, '#b9a184', 0, 0, 512, 512)
  for (let y = 0; y < 16; y++) for (let x = 0; x < 4; x++) rect(c, (x * 7 + y * 3) % 5 ? '#8a684c' : '#7b5b42', x * 128 + 5, y * 32 + 7, 118, 18)
}, .05))
// Name of the noodle shop, painted upright on its front
const noodleName = () => once('sobu/noodle name', () => label(256, 448, c => {
  rect(c, '#2c3350', 0, 0, 256, 448)
  for (const [i, t] of ['生', 'そ', 'ば'].entries()) txt(c, t, 128, 78 + i * 142, i ? 96 : 124, '#e9d9a8', 800)
}, .3))
