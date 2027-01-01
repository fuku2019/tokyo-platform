import { Box3, Color, Group, type Material, type Object3D } from 'three'
import { eastEdge, girders as pierLines, hallDepth, hallLines, islands, midline, shellLines, sobu, trackX, westEdge, type Side } from './layout'
import { box, label, paint, random, rod, sunken } from './parts'
import { buildSobuGates, layCurb, layTape } from './sobuGates'
import { bay, furnishHalls, rearBay, shellBay, stripBay, stripFloor } from './sobuHall'
import { group, rect, sheet, txt } from './stationArt'
import { concrete } from './surface'

// The Chūō-Sōbu Line crosses above the middle of both platforms: two tracks
// between platforms 5 and 6, on girders carried by the piers below. Local x
// is the same as in the world, z is measured from halfway between the tracks.
const {underside, rail, deck, track, edge, lane, west, east, halls, shell} = sobu
const girder = 1.3
const reach = 118

const beam = paint(0xb9ad97, .58, .24)
const plate = paint(0xa89c86, .62, .3)
const rib = paint(0x8f8674, .64, .32)
const dark = paint(0x3c4242, .74, .3)
const soffit = paint(0x99948a, .9, .04)
const pale = paint(0xc9c8bd, .72, .08)
const steel = paint(0x8b8f8d, .45, .55)
const bright = paint(0xa4a8a6, .28, .8)
const oxide = paint(0x9a6a45, .7, .3)
const cream = paint(0xc6c6b9, .6, .24)
const ballast = paint(0x5d5750, .95, .03)
const sleeper = paint(0x77736a, .92, .03)
const rust = paint(0x6d4a35, .7, .45)
const wire = paint(0x222425, .55, .1)
const enamel = paint(0xcac8ae, .29, .04)

function girders(part: Group) {
  for (const s of [-1, 1]) for (const u of pierLines) {
    const z = s * u
    box(part, beam, 0, underside + girder / 2, z, bay, girder - .06, .06)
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
    box(part, rib, x, underside + .94, 0, .05, .6, 2 * pierLines[1] - .06)
    box(part, plate, x, underside + .63, 0, .26, .04, 2 * pierLines[1] - .06)
  }
}

// Everything that repeats along the station is divided into bays, so that the
// ruined version can let single ones fall.
function stationBay(part: Group, i: number, x: number, floor: Material) {
  girders(part)
  box(part, soffit, 0, underside + girder + .06, 0, bay, .12, 2 * pierLines[0]).name = 'slab'
  layCurb(part, 0, bay)
  stripFloor(part, floor)
  for (const s of [-1, 1] as Side[]) {
    // The wall below the edge, with a riveted channel along the slab.
    box(part, dark, 0, (deck + underside + girder) / 2 - .14, s * (edge + .11), bay, deck - underside - girder - .36, .2)
    box(part, plate, 0, deck - .17, s * (edge - .012), bay, .26, .024)
    for (const y of [.06, .28]) box(part, plate, 0, deck - y, s * (edge - .03), bay, .025, .06)
    for (let k = 0; k < 10; k++) rod(part, plate, (k - 4.5) * bay / 10, deck - .17, s * (edge - .024), (k - 4.5) * bay / 10, deck - .17, s * (edge - .036), .016, 5)
    rod(part, steel, -bay / 2, deck - .62, s * (edge - .07), bay / 2, deck - .62, s * (edge - .07), .022, 6)
    box(part, rib, 0, underside + girder + .5, s * 9.4, bay, 1.05, .3)
    stripBay(part, s, i, x)
    rearBay(part, s, i, x, floor)
  }
  if (x > shell.x[0] && x < shell.x[1]) shellBay(part, x)
}

// Beyond the station only the two tracks continue across the streets.
function viaductBay(part: Group) {
  box(part, soffit, 0, underside + girder + .06, 0, bay, .12, 9)
  for (const s of [-1, 1]) {
    const z = s * 4.5
    box(part, beam, 0, underside + girder / 2, z, bay, girder - .08, .07)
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
    box(g, i % 7 === 3 ? oxide : cream, x, (y1 + y2) / 2, (z1 + z2) / 2, .12, .05, Math.hypot(z2 - z1, y2 - y1) + .02, -Math.atan2(y2 - y1, z2 - z1))
    if (up) continue
    const [z3, y3] = at((i + (i % 2 ? 0 : 1)) / n, .3), [z4, y4] = at((i + (i % 2 ? 1 : 0)) / n, 0)
    box(g, oxide, x, (y3 + y4) / 2, (z3 + z4) / 2, .04, .035, Math.hypot(z3 - z4, y3 - y4), -Math.atan2(y3 - y4, z3 - z4))
  }
  for (const s of [-1, 1]) {
    rod(g, enamel, x, rail + 5.9, s * track, x, rail + 6.25, s * track, .06, 8)
    rod(g, steel, x, rail + 6.25, s * track, x, 13.15, s * track, .03, 6)
    rod(g, steel, x, rail + 5.03, s * track, x, rail + 5.03, s * (track + 1.3), .025, 6)
    rod(g, steel, x, rail + 5.03, s * (track + 1.3), x, 12.35, s * 3.15, .025, 6)
  }
}

const station = (x: number) => x > east && x < west
const bays = Array.from({length: Math.round(2 * reach / bay)}, (_, i) => west - bay * (i + .5) + bay * Math.ceil((reach + midline - west) / bay))
const columnLines = () => bays.filter(station).map(x => x - bay / 2)

export async function buildOverpass(root: Group) {
  const g = new Group()
  g.name = 'overpass'
  g.position.z = sobu.z
  root.add(g)
  const cast = concrete('concrete_floor_worn_001', 0xe4e0d8, .84, .4)
  const floor = concrete('concrete_floor', new Color(0xf4e9e6).multiplyScalar(2.1), .4, .24, 'hall')
  bays.forEach((x, i) => {
    const part = group(g, x, 0, 0)
    part.name = 'bay'
    if (station(x)) stationBay(part, i, x, floor)
    else viaductBay(part)
    tracks(part)
    if (station(x) && i % 2 === 0) arch(part, -bay / 2)
  })
  buildSobuGates(g)
  const kit = new Group()
  kit.name = 'fittings'
  g.add(kit)
  layTape(kit)
  await furnishHalls(kit, columnLines())

  // Piers beside the tracks and in the streets beyond.
  for (const x of [westEdge + .95, 21, 33, eastEdge - .95, -36, -49, -62]) {
    const base = -7.5
    const lines = pierLines.flatMap(u => [u, -u])
    for (const s of [-1, 1] as Side[]) if (hallDepth(s, x) > lane + 2) lines.push(s * (halls[s].depth - .7))
    // The rooms behind the halls rest on a row beside track 4.
    if (x === eastEdge - .95) lines.push(...[...hallLines, ...shellLines].map(z => z - sobu.z))
    for (const z of lines) {
      const top = Math.abs(z) > pierLines[1] ? 6.95 : underside
      box(g, cast, x, (base + top - .5) / 2, z, 1.1, top - .5 - base, 1.1)
      box(g, plate, x, top - .25, z, 1.7, .5, .8)
    }
  }
  // Columns between tracks 2 and 3 carry the halls over the platforms.
  const middle = ([-1, 1] as Side[]).flatMap(s => [12.5, halls[s].depth - .25].map(u => [s * u, 6.7]))
  middle.push(...[...hallLines, ...shellLines].map(z => [z - sobu.z, underside - .15]), [24.5, 6.7])
  for (const [z, top] of middle) {
    rod(g, beam, midline, -1.4, z, midline, top, z, .19, 14)
    box(g, plate, midline, top + .12, z, 1.3, .26, .5)
    box(g, cast, midline, -1.2, z, .7, .6, .7)
    sunken.push({x: midline, z: sobu.z + z, w: .35, d: .35, height: top})
  }
  for (const x of [47, 62, 77, 92, east - 8, east - 23, east - 38]) {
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
  for (const s of [-1, 1] as Side[]) {
    // On the street side of the hall, and on the entrance hall towards Okachimachi
    for (const [x, u] of [[12.6, hallDepth(s, 12.6) + .26], s < 0 ? [-42, halls[s].depth + .26] : [-13.25, shell.to + .26]]) {
      box(g, dark, x, deck + .32, s * u, 6.3, 1.08, .1)
      sheet(g, name, x, deck + .32, s * (u + .06), 6.16, 1, s > 0 ? 0 : Math.PI)
    }
    // The stairs pass in front of the girder above the other two tracks.
    for (const {x} of islands) {
      box(g, dark, x + trackX, underside + .42, s * (9.4 + .27), 1.94, .36, .05)
      sheet(g, clearance, x + trackX, underside + .42, s * (9.4 + .3), 1.9, .32, s > 0 ? 0 : Math.PI)
    }
  }
}

// Above one track beside each lower platform a bay has lost its slabs. The sun
// of 2126 falls through the holes onto the platforms.
export const fallen = (x: number, z: number) =>
  [6.875, -10.375].some(at => Math.abs(x - at) < bay / 2) && z > -edge - .4 && z < lane
// The halls behind the stairs have come down where they crossed the platforms
// and the tracks. Two bays further west have dropped at one end.
export const torn = (x: number, z: number) => x > -31 && x < 10 && Math.abs(z) > lane
const sunk = (x: number) => x > 11 && x < 24

// A century later the roof is mostly gone.
export function ruinOverpass(root: Object3D) {
  const g = root.children.find(o => o.name === 'overpass')
  if (!g) return
  const rand = random(40917)
  const corroded = paint(0x5a3a26, .84, .44)
  const bounds = new Box3()
  for (const part of g.children) {
    if (part.name === 'fittings') {
      for (const o of part.children) {
        const {x, y, z} = o.position
        if (rand() < .55 || y > deck + 2 || fallen(x, z) || torn(x, z) || sunk(x)) o.visible = false
      }
      continue
    }
    if (part.name === 'gates') {
      for (const o of part.children) {
        if (rand() < .5 || fallen(o.position.x, o.position.z) || sunk(o.position.x)) o.visible = false
        else {
          o.rotation.z = rand() * .05 - .025
          o.rotation.x = rand() * .16 - .08
        }
      }
      continue
    }
    if (part.name !== 'bay' || !station(part.position.x)) continue
    const x = part.position.x
    const lost = sunk(x)
    const holed = fallen(x, 0)
    for (const o of part.children) {
      const {y, z} = o.position
      const roof = o.name.endsWith('roof')
      // The girders and the rails still span the gap.
      if (holed && (o.name === 'slab' && z > -1 || o.name === 'sleeper' && rand() < .7
        || y > deck - .1 && y < deck + 1.5 && fallen(x, z) || o.name === 'roof' && z > 0)) o.visible = false
      if (torn(x, z) && o.name !== 'rear girder' && (o.name !== 'rear joist' || rand() < .45)) o.visible = false
      if (roof && rand() < (lost ? 1 : .62)) o.visible = false
      else if (y > deck + .3 && rand() < (lost ? .9 : .3)) o.visible = false
      if (roof && o.visible && rand() < .4) {
        o.rotation.x += rand() * .3 - .15
        o.position.y -= rand() * .3
      }
    }
    // Reinforcement hangs from what is left of the slabs.
    if (torn(x, lane + 1)) for (let i = 0; i < 18; i++) {
      const s = rand() < .5 ? -1 : 1, z = s * (lane + .1), l = .4 + rand() * 1.2, at = (rand() - .5) * bay
      rod(part, corroded, at, deck - .2, z, at + rand() * .3 - .15, deck - .2 - rand() * l, z + s * l, .011, 4)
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
        const piece = box(part, i % 3 ? pale : soffit, -.9 + rand() * 1.5, -1.3 + rand() * .35, -1 + i * 1.15 + rand() * .5, w, .3, d,
          rand() * .7 - .35, rand() * 3, rand() * .8 - .4)
        const reach = .36 * Math.min(w, d) + .1 * Math.max(w, d)
        sunken.push({x: x + piece.position.x, z: sobu.z + piece.position.z, w: reach, d: reach,
          height: bounds.setFromObject(piece).max.y})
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
