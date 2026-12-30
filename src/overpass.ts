import { Group, type Object3D } from 'three'
import { eastEdge, midline, westEdge } from './layout'
import { box, label, paint, random, rod } from './parts'
import { rect, txt, white } from './stationArt'
import { concrete } from './surface'

// The Chūō-Sōbu Line crosses above the south end of the platforms. Only its
// outside is modelled: girders, piers and the wall of the upper station.
const z = -47
const halfWidth = 5.1
const underside = 6.95
const girder = 1.55
const top = underside + girder
const reach = 118

const beam = paint(0x7d8f8b, .58, .42)
const rib = paint(0x6b7b78, .6, .42)
const dark = paint(0x3c4242, .74, .3)
const pale = paint(0xc9c8bd, .72, .08)
const steel = paint(0x8b8f8d, .45, .55)

function cladding() {
  return label(1024, 384, c => {
    rect(c, '#c3c5bc', 0, 0, 1024, 384)
    for (let x = 0; x < 1024; x += 16) {
      rect(c, '#d5d6cd', x, 0, 5, 384)
      rect(c, '#9fa39c', x + 11, 0, 3, 384)
    }
    rect(c, '#f3c81b', 0, 292, 1024, 34)
    rect(c, '#3d4748', 0, 74, 1024, 150)
    for (let i = 0; i < 8; i++) {
      rect(c, i % 3 ? '#6e7f83' : '#a89a72', i * 128 + 5, 81, 118, 136)
      rect(c, '#ffffff22', i * 128 + 5, 81, 118, 30)
    }
    rect(c, '#2a2320', 0, 372, 1024, 12)
  }, .1)
}

export function buildOverpass(root: Group) {
  const g = new Group()
  g.name = 'overpass'
  g.position.set(midline, 0, z)
  root.add(g)
  const cast = concrete('concrete_floor_worn_001', 0xa6a3a0, .84, .4)
  const west = westEdge - midline, east = eastEdge - midline

  // Everything along the crossing is divided into bays, so the ruined
  // version can let single bays fall.
  const bay = 5.9
  const count = Math.round(2 * reach / bay)
  const wall = cladding()
  for (let i = 0; i < count; i++) {
    const x = (i + .5) * bay - reach
    const part = new Group()
    part.name = 'bay'
    part.position.x = x
    g.add(part)
    box(part, dark, 0, underside + .74, 0, bay, .3, 2 * halfWidth - .3)
    for (const s of [-1, 1]) {
      const face = s * halfWidth
      box(part, beam, 0, underside + girder / 2, face, bay, girder, .07)
      box(part, beam, 0, underside + .03, face, bay, .06, .46)
      box(part, beam, 0, top - .03, face, bay, .06, .46)
      for (let j = 0; j < 4; j++) box(part, rib, (j - 1.5) * bay / 4, underside + girder / 2, face + s * .1, .035, girder - .1, .17)
      // Longitudinal stringers seen from the platforms below.
      box(part, rib, 0, underside + .38, s * 1.7, bay, .44, .24)
      // The upper platforms stand over the tracks, with open track beyond.
      const station = x > east - 9 && x < west + 13
      if (station) {
        box(part, pale, 0, top + .5, face - s * .04, bay, 1.02, .12)
        box(part, wall, 0, top + 1.98, face - s * .04, bay, 1.96, .1)
      } else {
        box(part, pale, 0, top + .52, face - s * .04, bay, 1.05, .12)
        rod(part, steel, -bay / 2, top + 1.3, face - s * .04, bay / 2, top + 1.3, face - s * .04, .03, 6)
      }
      if (i % 4 === 0) {
        rod(part, steel, 0, top, s * 3.9, 0, top + 5.4, s * 3.9, .1, 8)
        if (s > 0) box(part, steel, 0, top + 5.2, 0, .12, .16, 7.8)
      }
    }
    if (x > east - 9 && x < west + 13) {
      box(part, steel, 0, top + 3.08, 0, bay + .04, .13, 2 * halfWidth + 1.1, .02)
    }
    box(part, rib, 0, underside + .42, 0, .16, .5, 2 * halfWidth - .2)
    for (const wire of [-2.2, 2.2]) rod(part, dark, -bay / 2, top + 4.6, wire, bay / 2, top + 4.6, wire, .017, 4)
  }

  // Portal piers stand clear of the tracks: outside the viaduct and in the
  // narrow strip between tracks 2 and 3.
  for (const x of [-96, -74, -52, -34, east - .95, 0, west + .95, 34, 52, 74, 96]) {
    const inside = x === 0
    const base = inside ? -1.35 : -7.5
    for (const s of [-1, 1]) {
      const pz = s * 3.6
      if (inside) {
        rod(g, beam, x, base, pz, x, underside, pz, .34, 14)
        rod(g, dark, x, base, pz, x, base + .5, pz, .46, 14)
      } else {
        box(g, cast, x, (base + underside - .5) / 2, pz, 1.25, underside - .5 - base, 1.25)
      }
    }
    box(g, inside ? beam : cast, x, underside - .3, 0, inside ? .62 : 1.45, .6, 2 * halfWidth - .5)
  }

  const plate = label(1536, 256, c => {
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
    rect(c, white, 214, 18, 340, 92, 6)
    txt(c, '架線注意', 384, 66, 66, '#b5281b', 800)
  })
  for (const s of [-1, 1]) {
    box(g, dark, west + 7.4, top + .53, s * (halfWidth + .06), 6.3, 1.08, .12)
    box(g, plate, west + 7.4, top + .53, s * (halfWidth + .13), 6.16, 1, .02)
    for (const x of [-9.2, 9.2]) {
      box(g, clearance, x, underside + .42, s * (halfWidth + .2), 1.9, .32, .02)
    }
  }
}

// A century later two of the bays over the outer track have dropped at one end.
export function ruinOverpass(root: Object3D) {
  const g = root.children.find(o => o.name === 'overpass')
  if (!g) return
  const rand = random(40917)
  const rust = paint(0x5a3a26, .84, .44)
  const bays = g.children.filter(o => o.name === 'bay')
  for (const part of bays) {
    const world = part.position.x + midline
    if (Math.abs(world) > 60) continue
    const lost = world > 9 && world < 20
    for (const o of part.children) {
      if (o.position.y > top + .9 && rand() < (lost ? 1 : .42)) o.visible = false
    }
    if (!lost) continue
    part.rotation.z = -.22 - rand() * .12
    part.position.y -= 1.6 + rand() * 1.2
    part.rotation.x = rand() * .08 - .04
    for (let i = 0; i < 5; i++) {
      const s = rand() < .5 ? -1 : 1
      const x = 2.4 + rand() * .5, y = underside + rand() * girder
      rod(part, rust, x, y, s * halfWidth, x + .5 + rand(), y - .3 - rand() * .8, s * halfWidth + rand() * .3, .025, 5)
    }
  }
}
