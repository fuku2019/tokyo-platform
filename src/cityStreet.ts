import { DoubleSide, Group, Mesh, MeshStandardMaterial, PlaneGeometry } from 'three'
import { edges, midline, northEnd, railNorth, railSouth, southEnd, type Side } from './layout'
import { box, label, paint, rod } from './parts'
import { sheet } from './stationArt'
import { concrete, paving } from './surface'
import { texture } from './cityAtlas'
import { tracksideBoards } from './cityScreens'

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
  box(scene, dark, x, -1.14, middle, .24, 2.2, long)
  box(scene, cast, x - edge * .28, -1.965, middle, .39, .57, long)
  for (let z = railSouth + 1.5; z < railNorth; z += 3) {
    box(scene, cast, x, -1.13, z, .3, 2.24, 2.983)
    box(scene, cap, x, 0, z, .346, .099, 2.985)
    if (z < southEnd - 30 || z > northEnd + 30) continue
    for (const y of [-.8, -.98]) rod(scene, dark, inner, y, z - 1.5, inner, y, z + 1.5, .04)
    box(scene, iron, x - edge * .22, -.88, z, .09, .42, .088)
    if ((z - 1.5) % 24 === 0) {
      box(scene, iron, x - edge * .2, -.49, z, .09, .38, .55)
      box(scene, signal, x - edge * .252, -.49, z, .51, .31, .01, 0, -edge * Math.PI / 2)
    }
  }
}

// A row of large advertisements faces platform 1 from behind the parapet, beside
// the escalators to platform 6 and north of them.
function hoardings(scene: Group) {
  const g = new Group()
  g.name = 'hoardings'
  g.userData.curved = true
  scene.add(g)
  const frame = paint(0x8a8f8f, .45, .5)
  const back = paint(0x4a4e50, .7, .3)
  const width = 4.56, height = 3.04, x = edges[1] + .34
  tracksideBoards().forEach((art, i) => {
    const y = .42 + height / 2, board = new Group()
    board.position.set(x, 0, 82.6 + i * 4.9)
    board.userData.rigid = true
    g.add(board)
    box(board, frame, .07, y, 0, .12, height + .2, width + .2)
    sheet(board, art, 0, y, 0, width, height, -Math.PI / 2)
    for (const s of [-1, 1]) {
      box(board, back, .2, (y + height / 2 - 1.9) / 2, s * 1.6, .12, y + height / 2 + 1.9, .12)
      rod(board, back, .2, y + 1, s * 1.6, 1.5, -1.2, s * 1.6, .045, 5)
    }
  })
}

// Trees and lamps stand where the real squares are: north-west of the line
// overhead, and around the bus stops in the east.
const trees = [
  [23.5, 47], [24, 61], [22.5, 74], [30, 84], [24.5, 97], [33, 108], [22, 121], [38, 62], [45, 72], [43, 104],
  [-62, 66], [-63, 80], [-62, 94], [-92, 66], [-94, 88], [-118, 48], [-120, 62], [-119, 76], [-118, 90], [-119, 104],
]
const lamps = [[19.5, 40], [20, 56], [20.5, 72], [20, 88], [20, 104], [36, 50], [37, 78], [-57, 60], [-57, 76], [-57, 92], [-58, 108]]

export function streets(scene: Group, rand: Random) {
  const asphalt = concrete('asphalt_02', 0x8b8884, .86, .4)
  const chrome = paint(0x9c9e9d, .45, .52)
  const lamp = paint(0xffecd5, .47, 0, 1.21)
  const tree = avenue(scene, rand)
  paving(scene, asphalt, midline, 30, 516, 640, 5, -7.5)
  for (const side of [1, -1] as Side[]) viaduct(scene, edges[side], side)
  hoardings(scene)
  for (const [x, z] of trees) tree(x, -7.5, z, 7.2 + rand() * 2.4)
  for (const [x, z] of lamps) {
    const side = Math.sign(x)
    rod(scene, chrome, x, -7.5, z, x, -.41, z, .081)
    rod(scene, chrome, x, -.53, z, x + side * 1.46, -.04, z, .055)
    box(scene, chrome, x + side * 1.49, -.08, z, .74, .16, .37)
    box(scene, lamp, x + side * 1.49, -.17, z, .625, .068, .33)
  }
}
