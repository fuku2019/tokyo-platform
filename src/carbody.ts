import {
  BufferGeometry, Float32BufferAttribute, Path, Shape, ShapeGeometry, Vector2,
  type Material, type Object3D,
} from 'three'
import type { Line } from './layout'
import { once } from './parts'
import { group, sheet } from './stationArt'

// The E235-0 of the Yamanote Line and the E233-1000 of the Keihin-Tōhoku Line
// share one body: 2.95 m wide, with its floor 1.13 m and its roof 3.62 m above
// the rails. All heights below are measured from the floor of the car, which
// stands slightly higher than the platform.
export const carFloor = .033
export const rail = -1.13
export const half = 1.475
export const bodyEnd = 9.75
export const sill = -.15, crease = .69, header = 1.87, gutter = 2.18
export const crown = 2.487

// The sides taper below the crease and lean inwards above the doors.
export const lean = (y: number) => y < crease ? -.075 * (crease - y) / (crease - sill)
  : y > header ? -.035 * (y - header) / (gutter - header) : 0

export const doorway = {w: 1.42, h: header, leaf: .645}

// Openings in the upright part of the side: width, lower and upper edge, and
// the radius of the corners. The crew has a smaller window beside the cab.
export type Pane = {w: number, low: number, high: number, r: number}
export const wide: Pane = {w: 2.04, low: .775, high: 1.725, r: .155}
export const narrow: Pane = {...wide, w: .705}
export const crewWindow: Pane = {w: .81, low: 1.22, high: 1.79, r: .09}
export const crewDoor = {x: 8.17, w: .75, pane: {w: .35, low: .95, high: 1.7, r: .04}}
export const cabEnd = 9.55, front = 9.93

// Positions along the car, northwards from its middle. The doors nearest a
// cab stand further from the end, with a narrow window beside them.
export type Cab = -1 | 0 | 1
export function bays(cab: Cab) {
  const flip = cab || 1
  const windows: [number, Pane][] = [[-9.2, narrow], [-5, wide], [0, wide],
    ...cab ? [[4.3, narrow]] as [number, Pane][] : [[5, wide], [9.2, narrow]] as [number, Pane][]]
  return {
    doors: [-7.5, -2.5, 2.5, cab ? 6.1 : 7.5].map(u => u * flip),
    windows: windows.map(([u, pane]) => ({u: u * flip, pane})),
  }
}

// One side of a car. +Z faces outwards, and y starts at the floor.
export const flank = (car: Object3D, s: number) => group(car, s * half, carFloor, 0, s * Math.PI / 2)

// A flat sheet between two heights, following the slope of the side.
export function skin(side: Object3D, mat: Material, x: number, w: number, low: number, high: number, out = 0) {
  const rise = high - low, run = lean(high) - lean(low)
  return sheet(side, mat, x, (low + high) / 2, (lean(low) + lean(high)) / 2 + out,
    w, Math.hypot(rise, run), 0, Math.atan2(run, rise))
}

type Point = [number, number, number]

// Triangles collected into one surface, with flat shading.
export class Facets {
  private position: number[] = []
  private uv: number[] = []

  tri(a: Point, b: Point, c: Point) {
    this.position.push(...a, ...b, ...c)
    return this
  }

  quad(a: Point, b: Point, c: Point, d: Point) {
    return this.tri(a, b, c).tri(a, c, d)
  }

  // Print a page across the whole surface, seen from the front.
  geometry(page = [0, 0, 1, 1]) {
    const [left, low, right, high] = page
    for (let i = 0; i < this.position.length; i += 3) {
      this.uv.push((this.position[i] - left) / (right - left), (this.position[i + 1] - low) / (high - low))
    }
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(this.position, 3))
    g.setAttribute('uv', new Float32BufferAttribute(this.uv, 2))
    g.computeVertexNormals()
    return g
  }
}

// Corner points of a rounded rectangle, anticlockwise from the lower right.
function rounded(x: number, y: number, w: number, h: number, r: number, steps = 3) {
  const points: [number, number][] = []
  for (const [k, sx, sy] of [[-1, 1, -1], [0, 1, 1], [1, -1, 1], [2, -1, -1]]) {
    for (let i = 0; i <= steps; i++) {
      const a = (k + i / steps) * Math.PI / 2
      points.push([x + sx * (w / 2 - r) + r * Math.cos(a), y + sy * (h / 2 - r) + r * Math.sin(a)])
    }
  }
  return points
}

const rim = .035

// The steel between two doors, w wide, with one rounded window x from its
// middle. The frame closes the opening, so that no two surfaces share a plane.
export const windowPanel = (w: number, x: number, pane: Pane) =>
  once(['carbody/panel', w, x, pane.w, pane.low, pane.high].join('/'), () => {
    const h = header - crease
    const shape = new Shape([[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]].map(([px, py]) => new Vector2(px, py)))
    shape.holes.push(new Path(rounded(x, (pane.low + pane.high) / 2 - crease, pane.w + rim * 2,
      pane.high - pane.low + rim * 2, pane.r + rim, 5).map(([px, py]) => new Vector2(px, py))))
    return new ShapeGeometry(shape)
  })

export const windowRim = ({w, low, high, r}: Pane) => once(['carbody/rim', w, low, high].join('/'), () => {
  const outer = rounded(0, 0, w + rim * 2, high - low + rim * 2, r + rim, 5)
  const inner = rounded(0, 0, w, high - low, r, 5)
  const f = new Facets()
  outer.forEach(([x, y], i) => {
    const j = (i + 1) % outer.length
    f.quad([x, y, 0], [...outer[j], 0], [...inner[j], -.024], [...inner[i], -.024])
  })
  return f.geometry()
})

// A narrow flange around that frame, with square outer corners
export const windowBezel = ({w, low, high, r}: Pane) => once(['carbody/bezel', w, low, high].join('/'), () => {
  const x = w / 2 + .09, y = (high - low) / 2 + .09
  const shape = new Shape([[-x, -y], [x, -y], [x, y], [-x, y]].map(([px, py]) => new Vector2(px, py)))
  shape.holes.push(new Path(rounded(0, 0, w + rim * 2, high - low + rim * 2, r + rim, 5)
    .map(([px, py]) => new Vector2(px, py))))
  return new ShapeGeometry(shape)
})

// The rounded steel surround of a doorway, bent at the crease like the side.
export const surround = () => once('carbody/surround', () => {
  const {w, h} = doorway
  const inner = rounded(0, (h - .015) / 2, w - .13, h - .045, .1)
  const outer = inner.map(([x], i) => [Math.sign(x) * w / 2, i < 4 || i > 11 ? 0 : header] as [number, number])
  inner.splice(4, 0, [w / 2 - .065, crease])
  outer.splice(4, 0, [w / 2, crease])
  inner.splice(13, 0, [.065 - w / 2, crease])
  outer.splice(13, 0, [-w / 2, crease])
  const at = ([x, y]: [number, number], back = 0): Point => [x, y, lean(y) - back]
  const f = new Facets()
  outer.forEach((p, i) => {
    const j = (i + 1) % outer.length
    f.quad(at(p), at(outer[j]), at(inner[j], .042), at(inner[i], .042))
  })
  return f.geometry()
})

export const leafPane = {x: .34, w: .383, low: .79, high: 1.72}

// One leaf of a pair of doors, d = 1 on the viewer's right. The page printed
// on it covers the whole pair.
export const leaf = (d: number, inside = false) => once('carbody/leaf/' + d + inside, () => {
  const {leaf: w, h} = doorway
  const near = .008 * d, far = near + w * d
  const [l, r] = d > 0 ? [near, far] : [far, near]
  const x = leafPane.x * d
  const [a, b, low, high] = [x - leafPane.w / 2, x + leafPane.w / 2, leafPane.low, leafPane.high]
  const f = new Facets()
  const face = (x1: number, y1: number, x2: number, y2: number) => {
    const [i, j] = inside ? [x2, x1] : [x1, x2]
    f.quad([i, y1, lean(y1)], [j, y1, lean(y1)], [j, y2, lean(y2)], [i, y2, lean(y2)])
  }
  face(l, .015, r, crease)
  face(l, crease, r, low)
  face(l, low, a, high)
  face(b, low, r, high)
  face(l, high, r, h)
  return f.geometry([-w, 0, w, h])
})

// Half of the roof, from the gutter to the crown
export const roofline: [number, number][] = [
  [1.44, gutter], [1.425, 2.25], [1.335, 2.345], [1.1, 2.412], [.62, 2.467], [0, crown],
]

// The outline of the whole car, anticlockwise from the lower right.
export const section = () => mirrored([[half + lean(sill), sill], [half, crease], [half, header], ...roofline])

// The hood of the air conditioner on the roof
export const hood: [number, number][] = [[.98, 2.38], [.97, 2.58], [.9, 2.7], [.68, 2.8], [.34, 2.86], [0, 2.88]]
export const cooling = {u: .82, length: 4.07}

// The height of such an outline at a distance from its middle
export function rise(outline: [number, number][], x: number) {
  const a = Math.abs(x), i = outline.findIndex(p => p[0] <= a)
  if (i < 1) return outline[Math.max(0, i)][1]
  const [x1, y1] = outline[i - 1], [x2, y2] = outline[i]
  return y1 + (y2 - y1) * (a - x1) / (x2 - x1)
}

// A curved outline drawn out along Z from north to south, with smooth
// shading across it
export function sweep(outline: [number, number][], north: number, south: number) {
  const position: number[] = [], uv: number[] = [], index: number[] = []
  outline.forEach(([x, y], i) => {
    position.push(x, y, north, x, y, south)
    uv.push(0, i / (outline.length - 1), 1, i / (outline.length - 1))
    if (i) index.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1)
  })
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(position, 3))
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

export const mirrored = (outline: [number, number][]): [number, number][] =>
  [...outline, ...outline.slice(0, -1).reverse().map(([x, y]) => [-x, y] as [number, number])]

// The fronts, given from the lower corner to the crown: the edge of the face
// and its place along the train, then the outline where it meets the body.
export type Edge = [number, number, number, number, number]
export const faces: Record<Line, Edge[]> = {
  yamanote: [
    [1.25, -.18, -.13, 1.37, -.22], [1.3, -.02, .03, 1.41, -.02], [1.325, .13, .05, 1.425, .13],
    [1.33, .17, 0, 1.432, .17], [1.365, .69, 0, 1.475, .69], [1.365, .98, 0, 1.475, .98],
    [1.365, 1.87, 0, 1.475, 1.87], [1.349, 2.04, 0, 1.457, 2.04], [1.335, 2.12, 0, 1.44, 2.18],
    [1.3, 2.21, 0, 1.425, 2.25], [1.2, 2.31, 0, 1.335, 2.36], [1.02, 2.355, 0, 1.1, 2.43],
    [.6, 2.385, 0, .62, 2.485], [0, 2.395, 0, 0, 2.505],
  ],
  keihin: [
    [1.22, -.28, -.17, 1.36, -.28], [1.25, -.12, -.03, 1.4, -.12], [1.25, .19, 0, 1.43, .19],
    [1.145, .19, 0, 1.43, .19], [1.18, .6, 0, 1.467, .6], [1.205, .93, -.01, 1.475, .93],
    [1.27, 1.87, -.12, 1.475, 1.87], [1.275, 2.1, -.15, 1.44, 2.18], [1.255, 2.2, -.165, 1.425, 2.25],
    [1.16, 2.3, -.18, 1.335, 2.345], [.98, 2.365, -.19, 1.1, 2.412], [.58, 2.42, -.2, .62, 2.467],
    [0, 2.44, -.205, 0, crown],
  ],
}

// The strip that turns from the face into the side of the body: out along
// the face, around a corner, then straight back.
export function shoulder(edges: Edge[], round: number) {
  const all = [...edges, ...edges.slice(0, -1).reverse().map(([x, y, z, ox, oy]) => [-x, y, z, -ox, oy] as Edge)]
  const back = cabEnd - front, steps = 6
  const lip = 1 - Math.min(1, round * 3)
  const position: number[] = [], index: number[] = []
  all.forEach(([x, y, z, ox, oy], i) => {
    const corner = z - (z - back) * round
    const cx = x + (ox - x) * lip, cy = y + (oy - y) * lip
    for (let j = 0; j <= steps; j++) {
      if (j === 0) position.push(x, y, z)
      else if (j === steps) position.push(ox, oy, back)
      else {
        const t = (j - 1) / (steps - 2), a = (1 - t) ** 2, b = 2 * t * (1 - t), c = t * t
        position.push(cx * a + ox * (b + c), cy * a + oy * (b + c), z * (a + b) + corner * c)
      }
      if (!i || !j) continue
      const n = steps + 1, d = i * n + j
      index.push(d - n - 1, d - n, d - 1, d - 1, d - n, d)
    }
  })
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(position, 3))
  g.setAttribute('uv', new Float32BufferAttribute(new Float32Array(position.length / 3 * 2), 2))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

// The face itself, or a part of it, with a page printed across the extent
export function facePlate(edges: Edge[], extent: number[]) {
  const f = new Facets()
  edges.slice(1).forEach(([x, y, z], i) => {
    const [a, b, c] = edges[i]
    f.quad([-a, b, c], [a, b, c], [x, y, z], [-x, y, z])
  })
  return f.geometry(extent)
}

// Formations from north to south. Letters: c a cab, m a motor car, p a motor
// car with a pantograph, t a trailer.
export const consists = {
  yamanote: [
    ['c', 'クハE235-12'], ['t', 'サハE235-4612'], ['p', 'モハE235-36'], ['m', 'モハE234-36'],
    ['t', 'サハE234-12'], ['p', 'モハE235-35'], ['m', 'モハE234-35'], ['t', 'サハE235-12'],
    ['p', 'モハE235-34'], ['m', 'モハE234-34'], ['c', 'クハE234-12'],
  ],
  keihin: [
    ['c', 'クハE233-1018'], ['t', 'サハE233-1218'], ['p', 'モハE233-1418'], ['m', 'モハE232-1418'],
    ['t', 'サハE233-1018'], ['p', 'モハE233-1018'], ['m', 'モハE232-1018'], ['p', 'モハE233-1218'],
    ['m', 'モハE232-1218'], ['c', 'クハE232-1018'],
  ],
} as const
