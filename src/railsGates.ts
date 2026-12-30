import { BufferAttribute, BufferGeometry, Group, Mesh, Path, Shape, ShapeGeometry } from 'three'
import type { Island, Side, Track } from './layout'
import { ball, box, once, rod, paint } from './parts'
import { casingArt, doorArt, face, routeArt } from './railsArt'
import { lines } from './stationArt'

const white = paint(0xe9ebe8, .33, .06)
const alloy = paint(0xb9bdbd, .36, .52)
const chrome = paint(0xd5d8d6, .2, .8)
const black = paint(0x1d2021, .72)
const rubber = paint(0x2b2e30, .84)
const plinth = paint(0x55585a, .6, .4)
const joint = paint(0x4b4f50, .8)
const red = paint(0xbf2314, .45)
const light = paint(0xa1fdb6, .18, .15, 1.4)

// Conventional JR East doors: 1.3 m casings beside 2 m openings, with leaves
// 1.2 m high that clear the platform by 15 cm. One casing fills the space
// between two openings, assembled from a unit beside each door and a wide one
// in the middle. Everything within `opening` of the centre moves with the door.
const pitch = 5
export const opening = 1
export const seam = 1.75
const depth = .36
const front = depth / 2

type Style = {
  body: string
  // Heights and widths of the coloured bands
  bands: [number, number][]
  // Glazed leaves have a slim frame and a kick plate of this height.
  frame?: ReturnType<typeof paint>
  kick: number
}
// The four edges were fitted out at different times and don't match.
const styles: Record<Track['number'], Style> = {
  1: {body: '#c3c7c7', bands: [[1.117, .078]], frame: paint(0x1b93c9, .42, .04), kick: .1},
  2: {body: '#c9cccb', bands: [[1.093, .126]], frame: alloy, kick: .27},
  3: {body: '#e9ebe8', bands: [[1.134, .03], [1.071, .03]], kick: 0},
  4: {body: '#d9dcda', bands: [[1.117, .078]], frame: paint(0x2ba2da, .42, .04), kick: .1},
}
type Graphics = ReturnType<typeof doorArt> & ReturnType<typeof casingArt> & Style & {
  shell: ReturnType<typeof paint>
  stripe: ReturnType<typeof paint>
  route?: ReturnType<typeof routeArt>
}

// Straight extrusion of a convex outline, given as [z, y] pairs.
function profile(outline: [number, number][], width: number) {
  const position: number[] = []
  const tri = (...points: [number, number, number][]) => {
    for (const [x, y, z] of points) position.push(x, y, z)
  }
  const w = width / 2
  outline.forEach(([z, y], i) => {
    const [z2, y2] = outline[(i + 1) % outline.length]
    tri([-w, y, z], [w, y, z], [w, y2, z2])
    tri([-w, y, z], [w, y2, z2], [-w, y2, z2])
    if (i === 0 || i === outline.length - 1) return
    const [z0, y0] = outline[0]
    tri([w, y0, z0], [w, y2, z2], [w, y, z])
    tri([-w, y0, z0], [-w, y, z], [-w, y2, z2])
  })
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(position), 3))
  geometry.setAttribute('uv', new BufferAttribute(new Float32Array(position.length / 3 * 2), 2))
  geometry.computeVertexNormals()
  return geometry
}

// The cover slopes on both sides so that nothing can be left on it.
const cover = (width: number) => once('doors/cover/' + width, () => profile(
  [[front, 1.158], [front, 1.226], [.122, 1.3], [-.122, 1.3], [-front, 1.226], [-front, 1.158]], width))

// Joint between two units, standing a millimetre proud all the way around
const rib = () => once('doors/rib', () => profile(
  [[front + .001, .054], [front + .001, 1.2265], [.1226, 1.3012], [-.1226, 1.3012],
    [-front - .001, 1.2265], [-front - .001, .054]], .005))

// Steel sheet with one rounded window
const windowed = () => once('doors/window', () => {
  const sheet = new Shape()
  sheet.moveTo(-.49, -.525)
  sheet.lineTo(.49, -.525)
  sheet.lineTo(.49, .525)
  sheet.lineTo(-.49, .525)
  sheet.closePath()
  const x = .345, low = -.31, high = .27, r = .12
  const hole = new Path()
  hole.moveTo(-x + r, low)
  hole.lineTo(x - r, low)
  hole.absarc(x - r, low + r, r, -Math.PI / 2, 0)
  hole.lineTo(x, high - r)
  hole.absarc(x - r, high - r, r, 0, Math.PI / 2)
  hole.lineTo(-x + r, high)
  hole.absarc(-x + r, high - r, r, Math.PI / 2, Math.PI)
  hole.lineTo(-x, low + r)
  hole.absarc(-x + r, low + r, r, Math.PI, Math.PI * 1.5)
  sheet.holes.push(hole)
  return new ShapeGeometry(sheet, 5)
})

// The leaves run in a slot in the middle of the casings.
const track = -.035
function leaf(g: Group, dir: number, art: Graphics) {
  const x = dir * .502
  if (!art.frame) {
    for (const s of [-1, 1]) {
      const sheet = new Mesh(windowed(), white)
      sheet.position.set(x, .675, track + s * .021)
      if (s < 0) sheet.rotation.y = Math.PI
      g.add(sheet)
    }
    box(g, white, x, 1.194, track, .98, .012, .042)
    box(g, plinth, x, .156, track, .98, .012, .042)
    face(g, art.glass, x, .655, track, .72, .61)
  } else {
    const {frame, kick} = art
    const low = .15 + kick, high = 1.126
    box(g, frame, x, 1.163, track, .984, .074, .046)
    box(g, frame, x, .15 + kick / 2, track, .984, kick, .046)
    for (const s of [-1, 1]) {
      box(g, frame, x + s * .469, (low + high) / 2, track, .046, high - low, .046)
      box(g, black, x + s * .439, (low + high) / 2, track, .014, high - low, .034)
    }
    for (const y of [low + .006, high - .006]) box(g, black, x, y, track, .892, .013, .034)
    face(g, art.glass, x, (low + high) / 2, track, .87, high - low - .02)
  }
  box(g, rubber, dir * .006, .675, track, .01, 1.044, .036)
}

// One closed unit of the casing, printed on the side of the platform.
function unit(g: Group, x: number, width: number, art: Graphics, print: ReturnType<typeof paint>) {
  box(g, plinth, x, .027, 0, width, .054, depth - .05)
  box(g, art.shell, x, .606, 0, width, 1.104, depth - .008)
  g.add(new Mesh(cover(width), white).translateX(x))
  face(g, print, x, .606, front - .002, width, 1.1)
  for (const [y, h] of art.bands) box(g, art.stripe, x, y, front - .002, width, h, .005)
}

function lock(g: Group, x: number, y: number) {
  rod(g, chrome, x, y, front - .004, x, y, front + .006, .017, 10)
  box(g, black, x, y, front + .0065, .004, .015, .002)
}

function besideDoor(g: Group, dir: number, n: number, art: Graphics) {
  const x = dir * (opening + seam) / 2
  unit(g, x, seam - opening, art, art.panels[(n + dir + 2) % 2])
  // Brush seal around the slot that swallows the leaf, raised from the casing
  box(g, black, dir * 1.0005, .675, track, .009, 1.07, .078)
  box(g, light, dir * 1.0005, .84, .096, .012, .034, .016)
  lock(g, x + dir * .29, .915)
  lock(g, x - dir * .3, .118)
  if (dir < 0) {
    face(g, art.boards, -1.166, .868, front + .001, .238, .306, n)
    // Status lamp for the train crew
    ball(g, white, -1.21, 1.3, .03, .062, .017, .034)
    box(g, light, -1.21, 1.309, .057, .044, .007, .012)
  } else {
    face(g, art.notice, 1.36, 1.3015, .01, .31, .081).rotation.x = -Math.PI / 2
  }
  // Release for passengers on the track side
  box(g, red, dir * 1.3, .86, -front, .13, .1, .008)
  box(g, chrome, dir * 1.3, .86, -front - .008, .071, .021, .014)
}

function middle(g: Group, x: number, width: number, n: number, art: Graphics) {
  unit(g, x, width, art, art.wide[n % 2])
  for (const s of [-1, 1]) g.add(new Mesh(rib(), joint).translateX(x + s * width / 2))
  lock(g, x - width * .43, .73)
  if (art.route && n % 2 === 0) face(g, art.route, x + .06, .83, front + .001, .57, .4)
}

// 21 openings on each platform edge. Left-hand geometry is rotated, not mirrored,
// so lettering and the order of cars stay readable.
export function buildGates(scene: Group, island: Island) {
  for (const side of [1, -1] as Side[]) {
    const {line, number} = island.tracks[side]
    const style = styles[number]
    const art: Graphics = {
      ...once('doors', doorArt), ...style,
      ...once('doors/' + number, () => casingArt(style.body)),
      shell: paint(style.body, .4, .12),
      stripe: paint(lines[line].color, .42),
      route: line === 'yamanote' ? once('doors/route', routeArt) : undefined,
    }
    for (let i = 0; i <= 20; i++) {
      const g = new Group()
      g.rotation.y = -side * Math.PI / 2
      g.position.set(side * 3.9, 0, (i - 10) * pitch * side)
      scene.add(g)
      for (const dir of [-1, 1]) {
        leaf(g, dir, art)
        besideDoor(g, dir, i, art)
      }
      // Slotted plates let rain drain from the threshold.
      face(g, art.sill, 0, .0045, 0, 2 * opening - .02, .31).rotation.x = -Math.PI / 2
      if (i < 20) middle(g, pitch / 2, pitch - 2 * seam, i, art)
      // The last casings close the gap to the fence at the end of the platform.
      if (i === 0) middle(g, -2.71, 1.92, 1, art)
      if (i === 20) middle(g, 2.71, 1.92, 1, art)
    }
  }
}
