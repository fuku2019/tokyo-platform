import { Color, Group, type Material, type Object3D } from 'three'
import { hazardBand, roofing } from './canopy'
import { pierLines } from './climb'
import { climb, eastEdge, islands, midline, sobu, westEdge } from './layout'
import { box, label, once, obstacles, paint, random, rod, slab, upperObstacles } from './parts'
import { barrierSign, downSign, trackBoard, upperDepartures, upperName, type Upper } from './sobuArt'
import { seating, shell } from './station'
import { group, rect, sheet, txt } from './stationArt'
import { machine, machineGraphics } from './stationDrinks'
import { concrete, paving } from './surface'

// The Chūō-Sōbu Line crosses above the middle of both platforms: two tracks
// between platforms 5 and 6, on girders carried by the piers below. Local x
// is the same as in the world, z is measured from halfway between the tracks.
const {underside, rail, deck, track, edge, lane, side, west, east, open} = sobu
const girder = 1.3
const reach = 118
// The outer row of columns stands just behind the railings of the stairs.
const row = lane - .32

const beam = paint(0xb9ad97, .58, .24)
const plate = paint(0xa89c86, .62, .3)
const rib = paint(0x8f8674, .64, .32)
const dark = paint(0x3c4242, .74, .3)
const soffit = paint(0x99948a, .9, .04)
const pale = paint(0xc9c8bd, .72, .08)
const white = paint(0xd3d3ca, .56, .08)
const steel = paint(0x8b8f8d, .45, .55)
const bright = paint(0xa4a8a6, .28, .8)
const cream = paint(0xc6c6b9, .6, .24)
const web = paint(0xb3b4aa, .68, .29)
const ballast = paint(0x5d5750, .95, .03)
const sleeper = paint(0x77736a, .92, .03)
const rust = paint(0x6d4a35, .7, .45)
const wire = paint(0x222425, .55, .1)
const enamel = paint(0xcac8ae, .29, .04)
const yellow = paint(0xe0ab26, .5, .08)
const milk = paint(0xe0e3dd, .53, .02)
const tube = paint(0xe6fcff, .29, .07, 6.7)

export const bay = 5.75
const roofY = (z: number) => z < 7.2 ? 11.62 + (z - 2.8) * .2 : 12.5 - (z - 7.2) * .14

// Stretches of the outer lane not taken up by the stairs.
export const lanes = (() => {
  const wells = islands.map(({x}) => [x + climb.arrival, x + climb.half + .14])
  const spans: number[][] = []
  let from = west
  for (const [a, b] of wells) {
    spans.push([b, from])
    from = a
  }
  spans.push([east, from])
  return {wells, spans}
})()

function cladding() {
  return label(1024, 384, c => {
    rect(c, '#c9cac1', 0, 0, 1024, 384)
    for (let x = 0; x < 1024; x += 16) {
      rect(c, '#dadbd2', x, 0, 5, 384)
      rect(c, '#a7aba4', x + 11, 0, 3, 384)
    }
    rect(c, '#f3c81b', 0, 246, 1024, 40)
    rect(c, '#2a2320', 0, 372, 1024, 12)
  }, .02)
}

function girders(part: Group) {
  for (const s of [-1, 1]) for (const u of pierLines) {
    const z = s * u
    box(part, beam, 0, underside + girder / 2, z, bay, girder, .06)
    for (const y of [underside + .025, underside + girder - .025]) box(part, plate, 0, y, z, bay, .05, .46)
    for (let j = 0; j < 4; j++) {
      const x = (j - 1.5) * bay / 4
      box(part, rib, x, underside + girder / 2, z, .035, girder - .1, .4)
      for (const t of [-1, 1]) for (const y of [.13, 1.16]) {
        rod(part, plate, x + .2, underside + y, z + t * .03, x + .2, underside + y, z + t * .055, .028, 6)
      }
    }
  }
  for (const x of [-bay / 4, bay / 4]) {
    box(part, rib, x, underside + .92, 0, .05, .62, 2 * pierLines[1])
    box(part, plate, x, underside + .63, 0, .26, .04, 2 * pierLines[1])
  }
}

// Everything that repeats along the station is divided into bays, so that the
// ruined version can let single ones fall.
function stationBay(part: Group, i: number, tactile: Material) {
  girders(part)
  box(part, soffit, 0, underside + girder + .06, 0, bay, .12, 2 * pierLines[0]).name = 'slab'
  for (const s of [-1, 1]) {
    // Platform slab and the wall below its edge.
    box(part, pale, 0, deck - .16, s * (edge + lane) / 2, bay, .3, lane - edge).name = 'slab'
    box(part, dark, 0, (deck + underside + girder) / 2 - .15, s * (edge + .1), bay, deck - underside - girder - .3, .2)
    box(part, rib, 0, underside + girder + .5, s * 9.4, bay, 1.05, .3)
    box(part, milk, 0, deck + .004, s * (edge + .1), bay, .008, .1)
    const n = 4
    for (let j = 0; j < n; j++) sheet(part, tactile, (j + .5) * bay / n - bay / 2, deck + .006, s * (edge + 1.12), bay / n - .006, .3, 0, -Math.PI / 2)
    // Low bars along the edge, as fitted on this line in 2026.
    const post = bay / 2 - .2
    slab(part, white, post, deck + .66, s * (edge + .42), .34, 1.32, .2, .02)
    box(part, paint(0x3b4244, .5, .2), post, deck + .92, s * (edge + .525), .2, .16, .012)
    for (const y of [.42, .78, 1.12]) {
      rod(part, bright, -bay / 2 - .03, deck + y, s * (edge + .42), post - .17, deck + y, s * (edge + .42), .034, 8)
      rod(part, yellow, post - .42, deck + y, s * (edge + .42), post - .17, deck + y, s * (edge + .42), .037, 8)
    }
    // Roof of corrugated sheet on riveted trusses.
    for (const [a, b] of [[2.8, 7.2], [7.2, 13]]) {
      const z = (a + b) / 2, slope = Math.atan2(roofY(b - .001) - roofY(a), b - a)
      const sheetMesh = box(part, roofing(), 0, (roofY(a) + roofY(b - .001)) / 2 + .04, s * z, Math.hypot(b - a, .8), .05, bay, 0, Math.PI / 2, 0)
      sheetMesh.rotation.set(0, Math.PI / 2, -s * slope, 'YXZ')
      sheetMesh.name = 'roof'
    }
    for (const u of [3.1, 5, 7.2, 9.9, 12.5]) box(part, web, 0, roofY(u) - .06, s * u, bay, .12, .07).name = 'roof'
    box(part, cream, 0, roofY(2.8) - .02, s * 2.8, bay, .26, .05).name = 'roof'
    box(part, cream, 0, roofY(12.99) - .02, s * 13, bay, .3, .05).name = 'roof'
    // Longitudinal beams and the truss at one end of the bay.
    for (const u of [5.7, row]) {
      box(part, web, 0, roofY(u) - .42, s * u, bay, .22, .04)
      for (const y of [.31, .53]) box(part, cream, 0, roofY(u) - y, s * u, bay, .03, .15)
    }
    const x = -bay / 2
    const chord = (u1: number, y1: number, u2: number, y2: number, h = .07, w = .13) =>
      box(part, cream, x, (y1 + y2) / 2, s * (u1 + u2) / 2, w, h, Math.hypot(u2 - u1, y2 - y1) + .03, -s * Math.atan2(y2 - y1, u2 - u1))
    chord(2.8, roofY(2.8) - .14, 7.2, roofY(7.2) - .16)
    chord(7.2, roofY(7.2) - .16, 13, roofY(12.99) - .14)
    const arc = (t: number) => [5.7 + (row - 5.7) * t, deck + 3.0 + .72 * Math.sqrt(1 - (2 * t - 1) ** 2)]
    for (let k = 0; k < 8; k++) {
      const [u1, y1] = arc(.5 - .5 * Math.cos(k / 8 * Math.PI)), [u2, y2] = arc(.5 - .5 * Math.cos((k + 1) / 8 * Math.PI))
      chord(u1, y1, u2, y2, .06, .12)
      if (k % 2) chord(u1, y1, u1 + .35, roofY(u1 + .35) - .18, .05, .05)
    }
    for (const [u, d] of [[5.7, -1], [row, 1]]) {
      for (let k = 0; k < 5; k++) {
        const at = (t: number) => [u + d * 2.5 * (1 - Math.cos(t * Math.PI / 2)), deck + 2.75 + .72 * Math.sin(t * Math.PI / 2)]
        const [u1, y1] = at(k / 5), [u2, y2] = at((k + 1) / 5)
        chord(u1, y1, u2, y2, .06, .12)
      }
      box(part, cream, x, (deck + roofY(u)) / 2 - .2, s * u, .27, roofY(u) - deck - .4, .27)
      box(part, web, x, (deck + roofY(u)) / 2 - .2, s * u, .29, roofY(u) - deck - .5, .16)
      box(part, paint(0x8c8a82, .93, .03), x, deck + .09, s * u, .46, .18, .46)
      box(part, hazardBand(), x, deck + 2.5, s * u, .3, .28, .3)
    }
    // Tubes in two rows.
    for (const u of [4.7, 8.1]) {
      box(part, web, 0, deck + 3.32, s * u, 2.7, .09, .13)
      for (const e of [-1, 1]) rod(part, dark, e * 1.05, deck + 3.34, s * u, e * 1.05, roofY(u) - .05, s * u, .012)
      if (i % 5 !== 2 || u < 5) rod(part, tube, -1.28, deck + 3.25, s * u, 1.28, deck + 3.25, s * u, .022, 8)
      else rod(part, milk, -1.28, deck + 3.25, s * u, 1.28, deck + 3.25, s * u, .022, 8)
    }
  }
}

// Beyond the station only the two tracks continue across the streets.
function viaductBay(part: Group) {
  box(part, soffit, 0, underside + girder + .06, 0, bay, .12, 9)
  for (const s of [-1, 1]) {
    const z = s * 4.5
    box(part, beam, 0, underside + girder / 2, z, bay, girder, .07)
    for (const y of [underside + .03, underside + girder - .03]) box(part, plate, 0, y, z, bay, .06, .46)
    for (let j = 0; j < 4; j++) box(part, rib, (j - 1.5) * bay / 4, underside + girder / 2, z + s * .1, .035, girder - .1, .17)
    box(part, pale, 0, underside + girder + .5, z - s * .04, bay, 1.05, .12)
    rod(part, steel, -bay / 2, underside + girder + 1.28, z - s * .04, bay / 2, underside + girder + 1.28, z - s * .04, .03, 6)
  }
  box(part, rib, 0, underside + .42, 0, .16, .5, 8.8)
}

function tracks(part: Group) {
  box(part, ballast, 0, underside + girder + .16, 0, bay, .1, 6.6).name = 'slab'
  for (const s of [-1, 1]) {
    for (let j = 0; j < 9; j++) box(part, sleeper, (j - 4) * bay / 9, rail - .09, s * track, .24, .14, 2.1).name = 'sleeper'
    for (const t of [-1, 1]) {
      box(part, rust, 0, rail - .07, s * track + t * .5335, bay, .14, .062)
      box(part, bright, 0, rail, s * track + t * .5335, bay, .012, .05)
    }
    rod(part, wire, -bay / 2, rail + 5, s * track, bay / 2, rail + 5, s * track, .012, 4)
    rod(part, wire, -bay / 2, rail + 5.8, s * track, bay / 2, rail + 5.8, s * track, .016, 4)
    rod(part, wire, 0, rail + 5, s * track, 0, rail + 5.8, s * track, .008, 4)
  }
}

// Lattice arches reach from roof to roof and hold the wires.
function arch(g: Group, x: number) {
  const at = (t: number, up: number) => [-3.2 + 6.4 * t, 12.25 + up + 1.15 * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2))]
  const n = 14
  for (let i = 0; i < n; i++) for (const up of [0, .3]) {
    const [z1, y1] = at(i / n, up), [z2, y2] = at((i + 1) / n, up)
    box(g, cream, x, (y1 + y2) / 2, (z1 + z2) / 2, .12, .05, Math.hypot(z2 - z1, y2 - y1) + .02, -Math.atan2(y2 - y1, z2 - z1))
    if (up) continue
    const [z3, y3] = at((i + (i % 2 ? 0 : 1)) / n, .3), [z4, y4] = at((i + (i % 2 ? 1 : 0)) / n, 0)
    box(g, web, x, (y3 + y4) / 2, (z3 + z4) / 2, .04, .035, Math.hypot(z3 - z4, y3 - y4), -Math.atan2(y3 - y4, z3 - z4))
  }
  for (const s of [-1, 1]) {
    rod(g, enamel, x, rail + 5.9, s * track, x, rail + 6.25, s * track, .06, 8)
    rod(g, steel, x, rail + 6.25, s * track, x, 13.15, s * track, .03, 6)
    rod(g, steel, x, rail + 5.03, s * track, x, rail + 5.03, s * (track + 1.3), .025, 6)
    rod(g, steel, x, rail + 5.03, s * (track + 1.3), x, 12.35, s * 3.15, .025, 6)
  }
}

function hang(g: Group, x: number, z: number, w: number, h: number, front: Material, back: Material, ry: number, y = deck + 2.5) {
  const sign = group(g, x, y, z, ry)
  slab(sign, dark, 0, 0, 0, w + .06, h + .06, .15, .015)
  sheet(sign, front, 0, 0, .079, w, h)
  sheet(sign, back, 0, 0, -.079, w, h, Math.PI)
  for (const s of [-1, 1]) rod(sign, steel, s * w * .36, h / 2, 0, s * w * .36, 12.1 - y, 0, .017)
}

// Railings along the wells of the stairs, the lane parapet and the floor.
function lanesOf(g: Group, s: number, floor: Material, wall: Material) {
  const railing = (x1: number, z1: number, x2: number, z2: number) => {
    for (const y of [.12, .56, 1.08]) rod(g, bright, x1, deck + y, z1, x2, deck + y, z2, y > 1 ? .036 : .02, 8)
    const n = Math.max(1, Math.round(Math.hypot(x2 - x1, z2 - z1) / .125))
    for (let i = 0; i <= n; i++) {
      const x = x1 + (x2 - x1) * i / n, z = z1 + (z2 - z1) * i / n
      rod(g, bright, x, deck, z, x, deck + 1.08, z, i % 10 ? .009 : .028, 6)
    }
  }
  for (const [from, to] of lanes.spans) {
    const x = (from + to) / 2, w = to - from
    box(g, pale, x, deck - .16, s * (lane + side) / 2, w, .3, side - lane)
    box(g, rib, x, deck - .62, s * (side - .16), w, .66, .3)
    const n = Math.max(1, Math.round(w / 5.75))
    for (let i = 0; i < n; i++) {
      const px = from + (i + .5) * w / n
      box(g, wall, px, deck - .1, s * (side + .02), w / n - .01, 2.5, .08)
      box(g, steel, px, deck + 1.17, s * (side + .02), w / n, .05, .16)
      if (i) rod(g, steel, from + i * w / n, deck + 1.1, s * side, from + i * w / n, roofY(side) - .1, s * side, .05, 8)
    }
    for (let u = lane + .4; u < side; u += .7) box(g, rib, x, deck - .36, s * u, w, .1, .08)
  }
  for (const [a, b] of lanes.wells) {
    railing(a, s * (lane + .02), b, s * (lane + .02))
    railing(b, s * (lane + .02), b, s * (side - .08))
  }
  for (const x of bays) if (station(x)) paving(g, floor, x, s * (edge + lane) / 2, bay, lane - edge, 3.54, deck).name = 'floor'
  for (const [from, to] of lanes.spans) paving(g, floor, (from + to) / 2, s * (lane + side) / 2, to - from, side - lane, 3.54, deck)
}

// Platform furniture is assembled by the same code as below. Move its
// obstacles to the list for the upper level.
function furnish(g: Group, x: number, z: number, build: (at: Group) => void) {
  const first = obstacles.length
  const at = group(g, x, deck, z, Math.PI / 2)
  build(at)
  for (const {x: ox, z: oz, w, d, height} of obstacles.splice(first)) {
    // A quarter turn swaps the axes.
    upperObstacles.push({x: x + oz, z: sobu.z + z - ox, w: d, d: w, height})
  }
}

function fittings(g: Group) {
  const seat = once('seat', shell)
  const tint = paint(0xcead79, .4, .055)
  const art = once('vending', machineGraphics)
  for (const s of [-1, 1]) {
    const number: Upper = s < 0 ? 5 : 6
    // Signs face along the platform and across it from the tracks.
    for (const {x} of islands) {
      const sign = downSign(islands.find(i => i.x === x)!)
      const at = x + climb.arrival - .72
      hang(g, at, s * (row - .3), 2.2, .344, sign, sign, 0, deck + 2.55)
      box(g, dark, x + climb.arrival + .06, deck + 2.62, s * (lane + side) / 2, .1, .36, 2.1)
      sheet(g, sign, x + climb.arrival, deck + 2.62, s * (lane + side) / 2, 2.04, .32, -Math.PI / 2)
    }
    const board = trackBoard(number), led = upperDepartures(number)
    for (const x of [-4.4, -26.6]) hang(g, x, s * 4.75, 1.7, .476, board, board, Math.PI / 2, deck + 2.6)
    for (const x of [4.6, -17.2]) hang(g, x, s * 5.2, 2, .557, led, led, Math.PI / 2, deck + 2.64)
    for (const x of [-11.4, 7.4, -31]) hang(g, x, s * 6.7, 2.3, .715, upperName(number, true), upperName(number, false), 0, deck + 2.62)
    furnish(g, -11.6, s * 7.8, at => seating(at, 0, 5, seat, tint))
    furnish(g, 5.6, s * 7.8, at => seating(at, 0, 4, seat, tint))
    furnish(g, -30.2, s * 7.8, at => seating(at, 0, 4, seat, tint))
    furnish(g, 2.4, s * 11.1, at => machine(at, art, 0, s < 0 ? -1 : 1, s < 0))
    for (const x of columnLines()) if (x > open[0] - 1 && x < open[1] + 1) {
      upperObstacles.push({x, z: sobu.z + s * 5.7, w: .2, d: .2, height: 3})
      upperObstacles.push({x, z: sobu.z + s * row, w: .2, d: .2, height: 3})
    }
    // Works close off the platform at both ends.
    const stop = barrierSign()
    for (const [x, turn] of [[open[0], 1], [open[1], -1]]) {
      const from = edge + .3, wide = side - from
      box(g, white, x, deck + 1, s * (from + wide / 2), .06, 2, wide)
      box(g, steel, x, deck + 2.02, s * (from + wide / 2), .1, .06, wide + .04)
      for (let i = 0; i <= 4; i++) box(g, steel, x + turn * .05, deck + 1, s * (from + i * wide / 4), .07, 2, .07)
      for (let i = 0; i < 4; i += 2) sheet(g, stop, x + turn * .034, deck + 1.35, s * (from + (i + .5) * wide / 4), 1.5, .75, turn * Math.PI / 2)
    }
  }
}

const station = (x: number) => x > east && x < west
const bays = Array.from({length: Math.round(2 * reach / bay)}, (_, i) => west - bay * (i + .5) + bay * Math.ceil((reach + midline - west) / bay))
const columnLines = () => bays.filter(station).map(x => x - bay / 2)

export function buildOverpass(root: Group) {
  const g = new Group()
  g.name = 'overpass'
  g.position.z = sobu.z
  root.add(g)
  const cast = concrete('concrete_floor_worn_001', 0xe4e0d8, .84, .4)
  const floor = concrete('concrete_floor', new Color(0xffeedb).multiplyScalar(1.5), .62, .45, 'floor')
  const wall = cladding()
  const tactile = label(640, 128, c => {
    rect(c, '#d9a322', 0, 0, 640, 128)
    for (let i = 0; i < 5; i++) {
      rect(c, '#b98516', i * 128, 0, 2, 128)
      for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) {
        c.fillStyle = '#a87812'
        c.beginPath()
        c.arc(i * 128 + 14 + a * 25, 15 + b * 25, 6.5, 0, 7)
        c.fill()
        c.fillStyle = '#f0be3c'
        c.beginPath()
        c.arc(i * 128 + 13 + a * 25, 13.4 + b * 25, 5.4, 0, 7)
        c.fill()
      }
    }
  })
  bays.forEach((x, i) => {
    const part = group(g, x, 0, 0)
    part.name = 'bay'
    if (station(x)) stationBay(part, i, tactile)
    else viaductBay(part)
    tracks(part)
    if (station(x) && i % 2 === 0) arch(part, -bay / 2)
  })
  const lines = new Group()
  lines.name = 'lanes'
  g.add(lines)
  for (const s of [-1, 1]) lanesOf(lines, s, floor, wall)
  const kit = new Group()
  kit.name = 'fittings'
  g.add(kit)
  fittings(kit)

  // Piers beside the tracks and in the streets beyond.
  for (const x of [westEdge + .95, 21, east + 8.5, eastEdge - .95]) {
    for (const s of [-1, 1]) for (const u of pierLines) {
      const base = -7.5
      box(g, cast, x, (base + underside - .5) / 2, s * u, 1.1, underside - .5 - base, 1.1)
      box(g, plate, x, underside - .25, s * u, 1.7, .5, .8)
    }
  }
  for (const x of [38, 56, 74, 92, east - 11, east - 29, east - 47, east - 62]) {
    for (const s of [-1, 1]) box(g, cast, x, -1.3, s * 3.4, 1.25, 12.4, 1.25)
    box(g, cast, x, underside - .3, 0, 1.45, .6, 8.6)
  }

  const name = label(1536, 256, c => {
    rect(c, '#f7f7ef', 0, 0, 1536, 256)
    rect(c, '#f3c81b', 0, 196, 1536, 60)
    txt(c, '秋葉原駅', 420, 104, 128, '#171a1c', 800)
    txt(c, 'Akihabara Station', 1060, 108, 76, '#171a1c')
  }, .32)
  const clearance = label(768, 128, c => {
    rect(c, '#e9b418', 0, 0, 768, 128)
    for (let i = -1; i < 14; i++) {
      c.fillStyle = '#1b1b19'
      c.beginPath()
      c.moveTo(i * 64, 128)
      c.lineTo(i * 64 + 32, 128)
      c.lineTo(i * 64 + 64, 0)
      c.lineTo(i * 64 + 32, 0)
      c.fill()
    }
    rect(c, '#fafbf3', 214, 18, 340, 92, 6)
    txt(c, '架線注意', 384, 66, 66, '#b5281b', 800)
  })
  for (const s of [-1, 1]) {
    for (const x of [16, -34]) {
      box(g, dark, x, deck + .32, s * (side + .09), 6.3, 1.08, .1)
      sheet(g, name, x, deck + .32, s * (side + .15), 6.16, 1, s > 0 ? 0 : Math.PI)
    }
    for (const {x} of islands) for (const t of [-5.99, 5.99]) {
      box(g, dark, x + t, underside + .42, s * (9.4 + .27), 1.94, .36, .05)
      sheet(g, clearance, x + t, underside + .42, s * (9.4 + .3), 1.9, .32, s > 0 ? 0 : Math.PI)
    }
  }
}

// Above one track beside each lower platform a bay has lost its slabs. The sun
// of 2126 falls through the holes onto the platforms.
export const fallen = (x: number, z: number) =>
  [6.875, -10.375].some(at => Math.abs(x - at) < bay / 2) && z > -edge - .4 && z < lane

// A century later the roof is mostly gone and two bays over the western
// tracks have dropped at one end.
export function ruinOverpass(root: Object3D) {
  const g = root.children.find(o => o.name === 'overpass')
  if (!g) return
  const rand = random(40917)
  const corroded = paint(0x5a3a26, .84, .44)
  for (const part of g.children) {
    if (part.name === 'fittings') {
      for (const o of part.children) if (rand() < .55 || o.position.y > deck + 2 || fallen(o.position.x, o.position.z)) o.visible = false
      continue
    }
    if (part.name === 'lanes') {
      for (const o of part.children) {
        if (o.position.y > deck + .2 && rand() < .5 || o.name === 'floor' && fallen(o.position.x, o.position.z)) o.visible = false
      }
      continue
    }
    if (part.name !== 'bay' || !station(part.position.x)) continue
    const x = part.position.x
    const lost = x > 11 && x < 24
    const holed = fallen(x, 0)
    for (const o of part.children) {
      const {y, z} = o.position
      // The girders and the rails still span the gap.
      if (holed && (o.name === 'slab' && z > -1 || o.name === 'sleeper' && rand() < .7
        || y > deck - .1 && y < deck + 1.5 && fallen(x, z) || o.name === 'roof' && z > 0)) o.visible = false
      if (o.name === 'roof' && rand() < (lost ? 1 : .62)) o.visible = false
      else if (y > deck + .3 && rand() < (lost ? .9 : .3)) o.visible = false
      if (o.name === 'roof' && o.visible && rand() < .4) {
        o.rotation.x += rand() * .3 - .15
        o.position.y -= rand() * .3
      }
    }
    for (let i = 0; i < 6; i++) {
      const s = rand() < .5 ? -1 : 1, z = s * (3 + rand() * 9), top = deck + 3 + rand()
      const px = (rand() - .5) * bay
      rod(part, corroded, px, top, z, px + rand() - .5, top - .6 - rand() * 1.4, z + rand() - .5, .018, 5)
    }
    if (holed) {
      // What fell lies tilted across the track below.
      for (let i = 0; i < 9; i++) {
        const w = 1 + rand() * 1.7, d = .8 + rand() * 1.5
        box(part, i % 3 ? pale : soffit, -.9 + rand() * 1.5, -1.3 + rand() * .35, -1 + i * 1.15 + rand() * .5, w, .3, d,
          rand() * .7 - .35, rand() * 3, rand() * .8 - .4)
      }
      for (let i = 0; i < 26; i++) {
        const z = rand() < .5 ? -.2 + rand() * 3 : 4.4 + rand() * 5, x1 = (rand() < .5 ? -1 : 1) * bay / 2
        const y = z > edge ? deck - .16 : underside + girder + .05, l = .3 + rand() * .9
        rod(part, corroded, x1, y, z, x1 - Math.sign(x1) * l, y - rand() * l, z + rand() * .3 - .15, .011, 4)
      }
    }
    if (!lost) continue
    part.rotation.z = -.2 - rand() * .1
    part.position.y -= 1.1 + rand() * .8
    part.rotation.x = rand() * .06 - .03
    for (let i = 0; i < 7; i++) {
      const s = rand() < .5 ? -1 : 1
      const px = 2.4 + rand() * .5, y = underside + rand() * girder
      rod(part, corroded, px, y, s * 9.4, px + .5 + rand(), y - .3 - rand() * .8, s * 9.4 + rand() * .3, .025, 5)
    }
  }
}
