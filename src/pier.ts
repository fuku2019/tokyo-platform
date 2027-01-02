import { Mesh, type Group, type Material } from 'three'
import { stud } from './canopy'
import { climb, sobu } from './layout'
import { block, box, label, once, paint, panel, rod } from './parts'
import { columnSign } from './sobuArt'
import { rect, sheet, txt, white } from './stationArt'

const cream = paint(0xbfae8e, .56, .2)
const plate = paint(0xa89a7e, .62, .3)
const web = paint(0x948a76, .68, .3)
const base = paint(0x8c8a82, .93, .03)

// Dense stripes all round the column, with two stop plates on them
const band = () => once('pier/band', () => label(1024, 214, c => {
  rect(c, '#f1efe8', 0, 0, 1024, 214)
  c.save()
  c.transform(1, 0, -.9, 1, 0, 0)
  for (let x = 0; x < 1240; x += 51.2) rect(c, '#c92a22', x, 0, 27, 214)
  c.restore()
  for (const x of [100, 512]) {
    rect(c, white, x - 64, 42, 128, 128, 8)
    rect(c, '#c4161c', x - 58, 48, 116, 116, 6)
    txt(c, 'STOP', x, 78, 40, white, 800)
    c.fillStyle = white
    c.beginPath()
    c.arc(x, 130, 22, 0, 7)
    c.fill()
    rect(c, '#c4161c', x - 8, 122, 16, 16, 3)
  }
}, .1))

// A curved, riveted bracket in the plane across the platform ('z', outline in x)
// or along it ('x', outline in z). It rises from `low` at `near` to `high` at `far`.
export function haunch(parent: Group, flange: Material, fill: Material | null, plane: 'x' | 'z', at: number,
    near: number, far: number, low: number, high: number, depth = .24, thick = .12) {
  const dir = Math.sign(far - near), run = far - near
  const curve = (q: number, dy: number) => [
    near + run * (1 - Math.cos(q * Math.PI / 2)) - dir * dy * .35,
    low + (high - low - thick) * Math.sin(q * Math.PI / 2) + dy,
  ]
  const steps = Array.from({length: 9}, (_, i) => i / 8)
  const meshes: Mesh[] = [panel(parent, flange, [...steps.map(q => curve(q, 0)), ...steps.map(q => curve(1 - q, thick))], at, depth, plane)]
  if (fill) meshes.push(panel(parent, fill, [...steps.map(q => curve(q, thick * .8)), [near, high]], at, depth * .18, plane))
  for (const q of [.12, .3, .48, .66, .84]) {
    const [a, y] = curve(q, thick / 2)
    const end = (out: number) => plane === 'z' ? [a, y, at + out] as const : [at + out, y, a] as const
    meshes.push(rod(parent, flange, ...end(-depth / 2 - .014), ...end(depth / 2 + .014), .024, 6))
  }
  return meshes
}

// A shallow riveted arch in the plane across a platform, from the head of one
// pier to the head of the other.
export function bridge(parent: Group, z: number, from: number, to: number) {
  const middle = (from + to) / 2, reach = (to - from) / 2 - .17
  const spring = 3.4, camber = .5, depth = .5
  const under = (q: number) => spring + camber * (1 - q * q)
  const steps = Array.from({length: 17}, (_, i) => i / 8 - 1)
  const band = (mat: Material, low: number, high: number, thick: number) => panel(parent, mat, [
    ...steps.map(q => [middle + q * reach, under(q) + low]),
    ...steps.map(q => [middle - q * reach, under(q) + high]),
  ], z, thick, 'z')
  band(cream, 0, .07, .2)
  band(web, .06, depth - .05, .04)
  band(cream, depth - .06, depth, .2)
  for (let i = -7; i <= 7; i++) {
    const q = i / 7.6, x = middle + q * reach
    for (const y of [.12, depth - .11]) rod(parent, plate, x, under(q) + y, z - .032, x, under(q) + y, z + .032, .02, 6)
  }
  for (const q of [-.5, 0, .5]) box(parent, plate, middle + q * reach, under(q) + depth / 2, z, .04, depth - .08, .09)
}

// The head of a rivet on a face that looks along +z, turned by `yaw`
export function rivet(parent: Group, mat: Material, x: number, y: number, z: number, yaw: number) {
  const m = new Mesh(stud(), mat)
  m.position.set(x, y, z)
  m.rotation.y = yaw
  parent.add(m)
}

// Riveted steel piers carry the line overhead. They stand in pairs on each
// platform, just clear of the stairs, and branch into the girders above.
export const pierX = 1.9
// Those below the halls stand in the walls of the corridors, where frames case them.
export const hallX = 2.1
const head = 2.94, radius = .33
// Those below the halls are taller. Where a corridor passes overhead, they end at its case.
export function pier(root: Group, x: number, z: number, underside = sobu.underside) {
  const tall = underside > sobu.underside + .1, low = tall ? underside - 2.4 : head - .02
  block(x, z, .86, .86)
  rod(root, base, x, 0, z, x, .16, z, .47, 24)
  rod(root, cream, x, .16, z, x, head, z, radius, 24)
  rod(root, plate, x, .16, z, x, .46, z, radius + .02, 24)
  rod(root, band(), x, 2.05, z, x, 2.5, z, radius + .006, 24)
  for (const y of [.46, 2.0, 2.52]) rod(root, plate, x, y, z, x, y + .04, z, radius + .016, 24)
  rod(root, plate, x, head - .12, z, x, head - .05, z, radius + .05, 24)
  rod(root, cream, x, head - .05, z, x, head + .04, z, radius + .09, 24)
  // A plated stem goes on up between the brackets.
  box(root, cream, x, (head + underside) / 2, z, .38, underside - head + .02, .38)
  for (let y = head + .3; y < underside - .1; y += .24) for (const s of [-1, 1]) for (const t of [-.13, .13]) {
    rivet(root, plate, x + t, y, z + s * .19, s > 0 ? 0 : Math.PI)
    rivet(root, plate, x + s * .19, y, z + t, s * Math.PI / 2)
  }
  if (underside < sobu.underside - .1) return
  // Towards the middle only where no stairs pass close by
  const inward = Math.abs(z - sobu.z) < 6 || z > 55
  for (const s of [-1, 1]) {
    if (inward && !tall || s === Math.sign(x)) haunch(root, cream, web, 'z', z, x + s * .18, x + s * 1.55, low, underside + .03)
    if (tall) continue
    // Along the platform the brackets meet the beam over the columns.
    haunch(root, cream, web, 'x', x, z + s * .18, z + s * 1.6, head - .02, underside - .61, .22)
  }
  // Directions to the stairs up, on the face one meets on the way there
  const number = z < sobu.z ? 5 : 6, face = z < sobu.z || z > 52 ? 1 : -1
  box(root, web, x, 1.4, z + face * (radius + .008), .28, 1.16, .04)
  sheet(root, columnSign(number, '↑'), x, 1.4, z + face * (radius + .032), .26, 1.12, face > 0 ? 0 : Math.PI)
}

// Where a girder of the line crosses the well of a flight, a case with rounded corners
// covers what hangs below the ceiling.
export function casing(root: Group, z: number, high: number) {
  const reach = climb.half + .02, low = sobu.underside - .07, r = .42
  box(root, cream, 0, (low + high) / 2, z, 2 * reach, high - low, .58)
  box(root, plate, 0, low - .008, z, 2 * reach, .02, .62)
  const bend = Array.from({length: 7}, (_, i) => i * Math.PI / 12).map(t => [r - r * Math.cos(t), -r + r * Math.sin(t)])
  for (const s of [-1, 1]) panel(root, cream, [[0, 0], ...bend].map(([x, y]) => [s * (reach - x), low + y]), z, .34, 'z')
}

// A slender post in the wall of a flight, with brackets across the platform
export function post(root: Group, side: number, z: number, underside: number) {
  const x = side * (climb.half + .14)
  block(x, z, .3, .34)
  box(root, cream, x, underside / 2, z, .3, underside, .34)
  for (let y = 2.9; y < underside - .1; y += .24) for (const s of [-1, 1]) for (const t of [-.1, .1]) {
    rivet(root, plate, x + t, y, z + s * .17, s > 0 ? 0 : Math.PI)
  }
  haunch(root, cream, web, 'z', z, x + side * .14, x + side * 1.3, underside - 1.9, underside + .03)
}
