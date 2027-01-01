import { DoubleSide, Group, Mesh, MeshStandardMaterial, PlaneGeometry } from 'three'
import { edges, midline, northEnd, railNorth, railSouth, southEnd, westEdge, type Side } from './layout'
import { box, label, paint, rod } from './parts'
import { sheet } from './stationArt'
import { concrete, paving } from './surface'
import { texture } from './cityAtlas'

type Random = () => number

// Branchlets drawn at several depths in each crown. Each twig forks into
// smaller clusters so the outlines remain irregular against a bright sky.
function leaves(rand: Random) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const c = canvas.getContext('2d')!
  const colors = ['#72833a', '#51672d', '#44572a', '#687e38', '#8e9241', '#39472b']
  function fork(x: number, y: number, length: number, angle: number, level: number) {
    const endX = x + Math.sin(angle) * length
    const endY = y - Math.cos(angle) * length
    c.beginPath()
    c.strokeStyle = '#423927'
    c.lineWidth = level * 1.3
    c.moveTo(x, y)
    c.lineTo(endX, endY)
    c.stroke()
    if (level > 1) {
      for (const dir of [-1, 0, 1]) fork(endX, endY, length * .64, angle + (dir + rand() - .5) * .7, level - 1)
      return
    }
    for (let i = 0; i < 83; i++) {
      const radius = Math.sqrt(rand()) * 62
      const a = rand() * Math.PI * 2
      c.fillStyle = colors[Math.floor(rand() * colors.length)]
      c.beginPath()
      c.ellipse(endX + radius * Math.sin(a), endY + radius * Math.cos(a),
        1 + rand() * 4, 4 + rand() * 8, rand() * Math.PI, 0, Math.PI * 2)
      c.fill()
    }
  }
  for (const dir of [-1, 0, 1]) fork(256, 443, 118, dir * .55, 4)
  const map = texture(c)
  const m = new MeshStandardMaterial({
    map, alphaTest: .48, roughness: .82, side: DoubleSide,
  })
  m.userData = { organic: true, finish: 'crown' }
  return m
}

function avenue(scene: Group, rand: Random) {
  const branch = paint(0x45372a, .82)
  const crown = leaves(rand)
  const plane = new PlaneGeometry()
  return (x: number, y: number, z: number, h: number) => {
    rod(scene, branch, x, y, z, x, y + .81 * h, z, .18, 7)
    for (let i = 0; i < 12; i++) {
      const angle = 2.4 * i
      const reach = (1 - i / 15) * h * (.175+.107*rand())
      const px = x + reach * Math.cos(angle)
      const pz = z + reach * Math.sin(angle)
      const py = y + h * (.5 + .032 * i)
      rod(scene, branch, x, py - .17 * h, z, px, py, pz, .069, 5)
      for (let j = 0; j < 5; j++) {
        const mesh = new Mesh(plane, crown)
        const s = (.19 + rand() * .23) * h
        mesh.position.set(px, py + .074 * h, pz)
        mesh.rotation.set(rand() * 1.6 - .8, j * .79 + angle, rand() * 2 - 1)
        mesh.scale.set(s, s, 1)
        scene.add(mesh)
      }
    }
  }
}

// Where the western wall is lower, and how high it is there: just above the water of 2126
export const lowWall = {from: 78, top: -.42}

function viaduct(root: Group, x: number, edge: Side) {
  // The walls follow the outer tracks.
  const scene = new Group(), middle = (railSouth + railNorth) / 2, long = railNorth - railSouth
  scene.userData.curved = true
  root.add(scene)
  const cast = concrete('concrete_floor_worn_001', 0xa6a3a0, .84, .4)
  const iron = paint(0x63635e, .55, .32)
  const dark = paint(0x47433d, .88)
  const cap = paint(0xaca9a1, .82)
  const signal = label(256, 128, c => {
    c.fillStyle = '#d7d4c0'
    c.fillRect(0, 0, 256, 128)
    c.fillStyle = '#292624'
    c.font = '800 101px sans-serif'
    c.fillText('1 5', 81, 96)
    c.fillRect(14, 22, 17, 81)
    c.fillRect(41, 22, 11, 81)
  })
  const inner = x - edge * .18
  // North of the crossing, the wall beside track 1 is lower and carries a railing.
  const step = edge > 0 ? lowWall.from : railNorth, drop = (z: number) => z > step ? -lowWall.top : 0
  for (const [a, b] of [[railSouth, step], [step, railNorth]]) if (b > a) {
    const low = drop((a + b) / 2)
    box(scene, dark, x, -1.14 - low / 2, (a + b) / 2, .24, 2.2 - low, b - a)
  }
  box(scene, cast, x - edge * .28, -1.965, middle, .39, .57, long)
  for (let z = railSouth + 1.5; z < railNorth; z += 3) {
    const low = drop(z)
    box(scene, cast, x, -1.13 - low / 2, z, .3, 2.24 - low, 2.983)
    box(scene, cap, x, -low, z, .346, .099, 2.985)
    if (z < southEnd - 30 || z > northEnd + 30) continue
    for (const y of [-.8, -.98]) rod(scene, dark, inner, y, z - 1.5, inner, y, z + 1.5, .04)
    box(scene, iron, x - edge * .22, -.88, z, .09, .42, .088)
    if ((z - 1.5) % 96 === 0) {
      box(scene, iron, x - edge * .2, -.49, z, .09, .38, .55)
      box(scene, signal, x - edge * .252, -.49, z, .51, .31, .01, 0, -edge * Math.PI / 2)
    }
  }
}

// A row of large advertisements faces platform 1 from behind the parapet, beside
// the escalators to platform 6 and north of them.
function hoardings(scene: Group, art: MeshStandardMaterial[]) {
  const g = new Group()
  g.name = 'hoardings'
  g.userData.curved = true
  scene.add(g)
  const cream = paint(0xded5bb, .6, .2)
  const maroon = paint(0x6b3c44, .65, .15)
  const steel = paint(0x7d8284, .6, .4)
  const width = 3.18, height = 2.46, x = edges[1] + .34, pitch = 3.86
  const wide = width + .4, tall = height + .4, y = .68 + tall / 2
  // Two of the panels are bare. The platform doors hide their lower edges.
  ;[0, 1, 5, 2, 3, 4, 5, 0].forEach((which, i) => {
    const board = new Group()
    board.position.set(x, 0, 82.6 + i * pitch)
    board.userData.rigid = true
    g.add(board)
    box(board, maroon, .03, y, 0, .04, height + .12, width + .12)
    box(board, steel, .07, y, 0, .035, tall - .2, wide - .2)
    sheet(board, art[which], 0, y, 0, width, height, -Math.PI / 2)
    for (const s of [-1, 1]) {
      box(board, cream, .03, y + s * (tall / 2 - .07), 0, .14, .14, wide)
      box(board, cream, .03, y, s * (wide / 2 - .07), .14, tall - .28, .14)
      // Posts behind the frame, held to the wall of the viaduct
      box(board, cream, .16, (y + tall / 2 - 1.9) / 2, s * 1.62, .12, y + tall / 2 + 1.9, .12)
      for (const at of [-.35, -1.6]) box(board, cream, -.09, at, s * 1.62, .38, .09, .09)
    }
    box(board, cream, .16, .5, 0, .08, .08, pitch)
  })
}

// The wide street between the two towers of the north-west runs under the
// railway. A deck at second-floor level crosses it.
function crossStreet(scene: Group) {
  const slab = paint(0xd4d3cd, .75, .08)
  const white = paint(0xe8e9e5, .5, .2)
  const pane = paint(0x8fa6ac, .2, .4)
  const pillar = paint(0x9b9d9b, .6, .2)
  const front = paint(0x3f4c53, .3, .4)
  const stripe = paint(0xe6e5de, .8, 0)
  const top = -1.1
  // A stretch of deck with railings along the named edges.
  function deck(x0: number, x1: number, z0: number, z1: number, rails: string) {
    const x = (x0 + x1) / 2, z = (z0 + z1) / 2
    box(scene, slab, x, top - .35, z, x1 - x0, .7, z1 - z0)
    for (const edge of rails) {
      const along = edge === 'w' || edge === 'e'
      const length = along ? z1 - z0 : x1 - x0
      const px = edge === 'e' ? x0 + .08 : edge === 'w' ? x1 - .08 : x
      const pz = edge === 's' ? z0 + .08 : edge === 'n' ? z1 - .08 : z
      const size = (t: number) => along ? [t, length] : [length, t]
      const [pw, pd] = size(.04), [rw, rd] = size(.1)
      box(scene, pane, px, top + .52, pz, pw, .8, pd)
      box(scene, white, px, top + 1.06, pz, rw, .1, rd)
      const n = Math.ceil(length / 2.2)
      for (let i = 0; i <= n; i++) {
        const t = (i / n - .5) * (length - .1)
        box(scene, white, along ? px : px + t, top + .52, along ? pz + t : pz, .09, 1.06, .09)
      }
    }
  }
  // Along the front of the north-western tower, across the street, and back
  // to the tower on its south side.
  deck(25.4, 27, 165.2, 306, 'es')
  deck(27, 31.4, 165.2, 306, '')
  deck(31.4, 37.4, 165.2, 306, 's')
  box(scene, front, 32.4, -4.75, 235.8, 9, 5.5, 140)
  deck(27, 31.4, 124.8, 165.2, 'ew')
  deck(27, 31.4, 120.4, 124.8, 'se')
  deck(31.4, 58.4, 120.4, 124.8, 'sn')
  for (const [x, z] of [[29.2, 130], [29.2, 162], [29.2, 122.6], [45, 122.6], [56, 122.6]]) {
    rod(scene, pillar, x, -7.5, z, x, top - .65, z, .35, 8)
  }
  for (let z = 169; z < 306; z += 9) rod(scene, pillar, 26.4, -7.5, z, 26.4, top - .65, z, .3, 8)
  // The crossing next to the viaduct and the line down the middle of the road
  for (let z = 135.5; z < 158; z += 1.1) box(scene, stripe, 13.5, -7.475, z, 4.2, .02, .55)
  for (let x = 19; x < 120; x += 7) box(scene, stripe, x, -7.475, 146, 3.5, .02, .18)
  for (const z of [133.6, 159.4]) box(scene, slab, 70, -7.44, z, 106, .1, .35)
}

// A pale railing with wire mesh guards the edge of the viaduct beside the north
// of track 1. It shows through the glass of the platform doors.
function guard(scene: Group) {
  const g = new Group()
  g.userData.curved = true
  scene.add(g)
  const cream = paint(0xd9d6c8, .55, .2), {from, top} = lowWall
  const wires = label(256, 128, c => {
    c.strokeStyle = '#d3d1c4'
    c.lineWidth = 3
    for (let x = 0; x <= 256; x += 16) c.strokeRect(x, -2, 0, 132)
    for (let y = 8; y <= 128; y += 28) c.strokeRect(-2, y, 260, 0)
  })
  wires.alphaTest = .35
  wires.side = DoubleSide
  const x = westEdge + .06
  for (let z = from + .1; z < northEnd + 30; z += 2) {
    box(g, cream, x, top + .48, z, .08, .96, .08)
    for (const y of [.12, .62, .78, .94]) box(g, cream, x, top + y, z + 1, .05, .05, 2)
    sheet(g, wires, x, top + .37, z + 1, 1.9, .48, Math.PI / 2)
  }
}

// Small trees stand about the paved square west of the station and along the
// street north of it, taller ones around the bus stops in the east.
const saplings = [[24, 52], [38, 62], [24, 83], [43, 104], [19, 130], [40, 131], [52, 131], [19, 161], [21.5, 142]]
const trees = [
  [-62, 66], [-63, 80], [-62, 94], [-92, 66], [-94, 88], [-118, 48], [-120, 62], [-119, 76], [-118, 90], [-119, 104],
]
const lamps = [[19.5, 40], [20, 56], [20.5, 72], [20, 88], [20, 104], [36, 50], [37, 78], [-57, 60], [-57, 76], [-57, 92], [-58, 108]]

export function streets(scene: Group, rand: Random, art: MeshStandardMaterial[]) {
  const asphalt = concrete('asphalt_02', 0x8b8884, .86, .4)
  const chrome = paint(0x9c9e9d, .45, .52)
  const lamp = paint(0xffecd5, .47, 0, 1.21)
  const tree = avenue(scene, rand)
  paving(scene, asphalt, midline, 30, 516, 640, 5, -7.5)
  for (const side of [1, -1] as Side[]) viaduct(scene, edges[side], side)
  hoardings(scene, art)
  crossStreet(scene)
  guard(scene)
  // The square is paved with pale slabs.
  paving(scene, concrete('concrete_floor_worn_001', 0xc2bbb0, .85, .3), 34, 80, 44, 92, 4, -7.49)
  for (const [x, z] of trees) tree(x, -7.5, z, 7.2 + rand() * 2.4)
  for (const [x, z] of saplings) tree(x, -7.5, z, 4 + rand() * 1.2)
  for (const [x, z] of lamps) {
    const side = Math.sign(x)
    rod(scene, chrome, x, -7.5, z, x, -.41, z, .081)
    rod(scene, chrome, x, -.53, z, x + side * 1.46, -.04, z, .055)
    box(scene, chrome, x + side * 1.49, -.08, z, .74, .16, .37)
    box(scene, lamp, x + side * 1.49, -.17, z, .625, .068, .33)
  }
}
