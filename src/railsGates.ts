import { BufferAttribute, BufferGeometry, Group, Mesh, Path, Shape, ShapeGeometry } from 'three'
import { doorsAt, fenceStart, limits, type Door, type Island, type Side, type Track } from './layout'
import { ball, box, once, rod, paint } from './parts'
import { backPlate, casingArt, doorArt, face } from './railsArt'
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

// Conventional JR East doors: 1.3 m casings with leaves 1.2 m high that clear
// the platform by 15 cm. One casing fills the space between two openings,
// assembled from a unit beside each door and a wide one in the middle.
const beside = .75
const depth = .36
const front = depth / 2

type Style = {
  body: string
  // Heights and widths of the coloured bands
  bands: [number, number][]
  // Glazed leaves have a frame with a top rail and a kick plate of these heights.
  frame: ReturnType<typeof paint>
  rail: number
  kick: number
}
// Each line has its own ordinary leaves, glazed almost to the edge. The loop line
// uses closed ones with a small window next to the wide openings, the other
// line a half-glazed one. Broad band on track 2, a pair of thin ones on track 3.
const styles: Record<Track['number'], Style> = {
  1: {body: '#c3c7c7', bands: [[1.155, .1]], frame: paint(0x1b93c9, .42, .04), rail: .11, kick: .13},
  2: {body: '#c9cccb', bands: [[1.165, .11]], frame: alloy, rail: .074, kick: .27},
  3: {body: '#dcdfdd', bands: [[1.22, .022], [1.16, .022]], frame: alloy, rail: .074, kick: .27},
  4: {body: '#d9dcda', bands: [[1.155, .1]], frame: paint(0x2ba2da, .42, .04), rail: .11, kick: .13},
}
type Graphics = ReturnType<typeof doorArt> & ReturnType<typeof casingArt> & Style & {
  shell: ReturnType<typeof paint>
  stripe: ReturnType<typeof paint>
  // Only the other platform with the same line looks at the backs.
  back?: ReturnType<typeof backPlate>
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

// The top is nearly flat, with rounded edges and a slight fall to the track.
const cover = (width: number) => once('doors/cover/' + width, () => profile(
  [[front, 1.235], [front, 1.258], [front - .01, 1.28], [front - .035, 1.29], [.035 - front, 1.272],
    [.01 - front, 1.263], [-front, 1.245], [-front, 1.235]], width))

// Joint between two units, standing a millimetre proud all the way around
const rib = () => once('doors/rib', () => profile(
  [[front + .001, .054], [front + .001, 1.2585], [front - .0095, 1.281], [front - .035, 1.2912],
    [.035 - front, 1.2732], [.0095 - front, 1.264], [-front - .001, 1.2455], [-front - .001, .054]], .005))

// Steel sheet with one rounded window, which stays small on a long leaf.
const windowed = (width: number, at: number) => once(`doors/window/${width.toFixed(3)}/${at}`, () => {
  const sheet = new Shape(), w = width / 2
  sheet.moveTo(-w, -.525)
  sheet.lineTo(w, -.525)
  sheet.lineTo(w, .525)
  sheet.lineTo(-w, .525)
  sheet.closePath()
  const x = pane(width) / 2, low = -.31, high = .27, r = .12
  const hole = new Path()
  hole.moveTo(at - x + r, low)
  hole.lineTo(at + x - r, low)
  hole.absarc(at + x - r, low + r, r, -Math.PI / 2, 0)
  hole.lineTo(at + x, high - r)
  hole.absarc(at + x - r, high - r, r, 0, Math.PI / 2)
  hole.lineTo(at - x + r, high)
  hole.absarc(at - x + r, high - r, r, Math.PI / 2, Math.PI)
  hole.lineTo(at - x, low + r)
  hole.absarc(at - x + r, low + r, r, Math.PI, Math.PI * 1.5)
  sheet.holes.push(hole)
  return new ShapeGeometry(sheet, 5)
})
const pane = (width: number) => Math.min(.69, width - .26)

// The leaves run in a slot in the middle of the casings.
const track = -.035
function closedLeaf(g: Group, x: number, w: number, dir: number, art: Graphics) {
  // The window of a long leaf sits near the middle of the opening.
  const at = -dir * Math.max(0, (w - 1.1) / 2)
  for (const s of [-1, 1]) {
    const sheet = new Mesh(windowed(w, at * s), white)
    sheet.position.set(x, .675, track + s * .021)
    if (s < 0) sheet.rotation.y = Math.PI
    g.add(sheet)
  }
  box(g, white, x, 1.194, track, w, .012, .042)
  box(g, plinth, x, .156, track, w, .012, .04)
  face(g, art.glass, x + at, .655, track, pane(w) + .03, .61)
}
function glazed(g: Group, x: number, w: number, art: Graphics) {
  const {frame, rail, kick} = art
  const low = .15 + kick, high = 1.2 - rail
  box(g, frame, x, 1.2 - rail / 2, track, w + .004, rail, .046)
  box(g, frame, x, .15 + kick / 2, track, w + .004, kick, .046)
  for (const s of [-1, 1]) {
    box(g, frame, x + s * (w / 2 - .021), (low + high) / 2, track, .046, high - low, .046)
    box(g, black, x + s * (w / 2 - .051), (low + high) / 2, track, .014, high - low, .034)
  }
  for (const y of [low + .006, high - .006]) box(g, black, x, y, track, w - .088, .013, .034)
  face(g, art.glass, x, (low + high) / 2, track, w - .11, high - low - .02)
}
// Glass towards the middle of the opening and a closed panel behind it, blue
// on the side of the platform and white on that of the track
function halfGlazed(g: Group, x: number, w: number, dir: number, art: Graphics) {
  const clear = w * .5, closed = w - clear
  glazed(g, x - dir * closed / 2, clear, art)
  const cx = x + dir * clear / 2
  box(g, art.frame, cx, .675, track + .004, closed, 1.05, .04)
  box(g, white, cx, .675, track - .02, closed - .01, 1.04, .012)
}

// A leaf from where the two meet to the edge of the opening
function leaf(g: Group, dir: number, {half, plain}: Door, meet: number, loop: boolean, art: Graphics) {
  const w = dir > 0 ? half - meet : half + meet
  const x = dir * half - dir * w / 2
  if (plain) glazed(g, x + dir * .002, w - .02, art)
  else if (loop) closedLeaf(g, x + dir * .002, w - .02, dir, art)
  else if (w > half) halfGlazed(g, x + dir * .002, w - .02, dir, art)
  else glazed(g, x + dir * .002, w - .02, art)
  box(g, rubber, meet + dir * .006, .675, track, .01, 1.044, .036)
}

// One closed unit of the casing, printed on the side of the platform.
function unit(g: Group, x: number, width: number, art: Graphics, print: ReturnType<typeof paint>) {
  box(g, plinth, x, .027, 0, width, .054, depth - .05)
  box(g, art.shell, x, .6445, 0, width, 1.181, depth - .008)
  g.add(new Mesh(cover(width), white).translateX(x))
  face(g, print, x, .6445, front - .002, width, 1.18)
  for (const [y, h] of art.bands) box(g, art.stripe, x, y, front - .002, width, h, .005)
}

function lock(g: Group, x: number, y: number, z = front) {
  rod(g, chrome, x, y, z - .004, x, y, z + .006, .017, 10)
  box(g, black, x, y, z + .0065, .004, .015, .002)
}

// Small locked hatch for maintenance, set off by the gap around it
function flap(g: Group, x: number, art: Graphics) {
  box(g, joint, x, .85, front - .002, .25, .25, .004)
  box(g, art.shell, x, .85, front + .001, .238, .238, .006)
  lock(g, x + .07, .85, front + .004)
}

function besideDoor(g: Group, dir: number, {car, door, half}: Door, art: Graphics) {
  const edge = dir * half, x = edge + dir * beside / 2, n = door + car * 4
  unit(g, x, beside, art, art.panels[(n + dir + 2) % 2])
  // Brush seal around the slot that swallows the leaf, raised from the casing
  box(g, black, edge + dir * .0005, .675, track, .009, 1.07, .078)
  box(g, light, edge + dir * .0005, .84, .096, .012, .034, .016)
  lock(g, x + dir * .29, art.bands[0][0])
  lock(g, x - dir * .3, .118)
  if (dir < 0) {
    if (art.back) face(g, art.back, x - .04, .98, -front - .002, .42, .19).rotation.y = Math.PI
    face(g, art.boards, edge - .166, .9, front + .001, .238, .306, (car - 1) * 4 + door - 1, 4, 11)
    // Status lamp for the train crew
    ball(g, white, edge - .21, 1.285, .03, .062, .017, .034)
    box(g, light, edge - .21, 1.294, .057, .044, .007, .012)
  } else {
    face(g, art.notice, edge + .36, 1.2856, .01, .31, .081).rotation.x = -Math.PI / 2 - .062
    flap(g, x, art)
  }
  // Release for passengers on the track side
  box(g, red, edge + dir * .3, .86, -front, .13, .1, .008)
  box(g, chrome, edge + dir * .3, .86, -front - .008, .071, .021, .014)
}

function middle(g: Group, x: number, width: number, n: number, art: Graphics) {
  unit(g, x, width, art, art.wide[n % 2])
  // Next to a wide opening only a strip is left of it.
  if (width < .2) return
  for (const s of [-1, 1]) g.add(new Mesh(rib(), joint).translateX(x + s * width / 2))
  if (width > .5) flap(g, x - width * .2, art)
}

// Where the trains of the other line are longer, a fence of flat slats closes
// the edge. A narrow blue line runs along its top rail.
function fence(scene: Group, side: Side, [from, to]: [number, number], art: Graphics) {
  const x = side * 3.9, count = Math.round((to - from) / 2), step = (to - from) / count
  for (let i = 0; i < count; i++) {
    const g = new Group()
    g.name = 'bars'
    g.position.set(x, 0, from + (i + .5) * step)
    g.rotation.y = -side * Math.PI / 2
    scene.add(g)
    box(g, white, 0, 1.255, 0, step - .08, .05, .04)
    box(g, art.stripe, 0, 1.255, .022, step - .09, .026, .006)
    box(g, white, 0, .14, 0, step - .08, .04, .03)
    for (const s of [-1, 1]) {
      box(g, white, s * (step / 2 - .03), .65, 0, .05, 1.26, .05)
      box(g, plinth, s * (step / 2 - .05), .012, 0, .14, .024, .2)
    }
    const n = Math.floor((step - .06) / .105)
    for (let k = 0; k < n; k++) box(g, white, (k - (n - 1) / 2) * .105, .695, 0, .055, 1.08, .012)
  }
}

// Left-hand geometry is rotated, not mirrored, so lettering stays readable.
// The numbers come from the doors themselves, which count northwards on every edge.
export function buildGates(scene: Group, island: Island) {
  for (const side of [1, -1] as Side[]) {
    const {line, number} = island.tracks[side], loop = line === 'yamanote'
    const style = styles[number]
    const art: Graphics = {
      ...once('doors', doorArt), ...style,
      ...once('doors/' + number, () => casingArt(style.body)),
      shell: paint(style.body, .4, .12),
      stripe: paint(lines[line].color, .42),
      back: loop ? once('doors/back', backPlate) : undefined,
    }
    // Local +x points north on the western edge and south on the eastern one.
    const doors = doorsAt(island, side)
    if (side < 0) doors.reverse()
    const ends = limits(island), closed = fenceStart(island, side)
    const edgeOf = (north: boolean) => north ? loop ? ends[1] : closed : ends[0]
    doors.forEach((door, i) => {
      const g = new Group()
      g.name = 'gate'
      g.rotation.y = -side * Math.PI / 2
      g.position.set(side * 3.9, 0, door.z)
      scene.add(g)
      const {half, long} = door
      const meet = -long * side * half * .2
      for (const dir of [-1, 1]) {
        leaf(g, dir, door, meet, loop, art)
        besideDoor(g, dir, door, art)
      }
      // Grooved white mats from the tactile paving to the edge
      face(g, art.sill, 0, .0045, .195, 2 * half - .02, .69).rotation.x = -Math.PI / 2
      const next = doors[i + 1], before = doors[i - 1]
      const reach = (to: number) => Math.abs(to - door.z) - half - beside
      const fill = (dir: number, width: number) => {
        // No single casing is wider than the longest one in the middle of a car.
        const parts = Math.ceil(width / 2.6)
        for (let k = 0; k < parts; k++) middle(g, dir * (half + beside + (k + .5) * width / parts), width / parts, i, art)
      }
      const gap = next ? reach(next.z) - next.half - beside : 0
      if (next) fill(1, gap)
      else fill(1, reach(edgeOf(side > 0)))
      if (!before) fill(-1, reach(edgeOf(side < 0)))
      // What the ruined version needs to take it apart
      g.userData.door = {half, seam: half + beside, meet, gap, last: !next || !before}
    })
    if (!loop) fence(scene, side, [closed, ends[1]], art)
  }
}
