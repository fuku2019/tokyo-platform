import {
  BufferGeometry, ExtrudeGeometry, Float32BufferAttribute,
  Group, Mesh, MeshStandardMaterial, Shape, Vector3, type Material,
} from 'three'
import { lots } from './cityPlan'
import { barriers, level, lines } from './cityRails'
import { bend, climb, eastEdge, hallDepth, islandSpan, midline, northEnd, sobu, southEnd, start, straighten, wallDepth, westEdge, type Side } from './layout'
import { lowWall } from './cityStreet'
import { fallen, torn } from './overpass'
import { box, paint, random, rod, sunken } from './parts'
import { woodland } from './wildTrees'

type Grove = ReturnType<typeof woodland>
type Rng = () => number
const concrete = paint(0x716b5e, .91, .06)
const iron = paint(0x4b3426, .76, .52)
const voidWall = paint(0x292821, .93, .03)

// The original buildings are hollow: individual wall bays, a rear plane and
// a roof. Add depth behind torn panels to retain the silhouettes of rooms.
function brokenBay(wall: Mesh, rand: Rng, open: boolean) {
  const w = wall.scale.x, h = wall.scale.y
  const recess = new Group()
  recess.position.copy(wall.position)
  recess.quaternion.copy(wall.quaternion)
  wall.parent!.add(recess)
  wall.visible = false
  box(recess, voidWall, 0, 0, -1.61, w, h, .17)
  box(recess, concrete, 0, -h / 2 + .11, -.78, w, .22, 1.72)
  for (const sign of [-1, 1]) {
    box(recess, voidWall, sign * (w * .5 - .09), 0, -.88, .16, h, 1.48)
    if (!open || rand() < .58) box(recess, concrete, sign * (w * .5 - .09), 0, -.09, .18, h, .26)
  }
  const remains = open ? .12 : .38
  const vertices: number[] = [], index: number[] = []
  for (let i = 0; i <= 10; i++) {
    const x = (i / 10 - .5) * w
    const top = h * (-.42 + rand() * remains + .064 * Math.abs(i - 5))
    vertices.push(x, -.49 * h, 0, x, top, -.08 * rand())
    if (i) index.push(i * 2 - 2, i * 2, i * 2 + 1, i * 2 - 2, i * 2 + 1, i * 2 - 1)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  recess.add(new Mesh(geometry, concrete))
  if (!open) {
    box(recess, iron, 0, h * .31, -.05, w, .094, .11)
    box(recess, iron, rand() - .5, .12, -.06, .08, h * .68, .08, -.19, 0, rand() * .27)
  }
  for (let i = 0; i < 3; i++) {
    const x = (rand() - .5) * w
    rod(recess, iron, x, -.38 * h, -.072, x + rand() * .37, -.51 + rand() * 1.16, .33 * rand(), .019, 4)
  }
}

function cutRoof(g: Group, w: number, d: number, h: number, side: number, gap: number, depth: number, rand: Rng) {
  const edge = w * .5, corner = (edge - gap) * side
  const shape = new Shape().moveTo(-edge * side, 0).lineTo(corner, 0)
  for (let i = 1; i <= 12; i++) {
    const step = i / 12
    const x = corner + side * (gap * step + (rand() - .5) * .51)
    const y = depth * (.53 * Math.sqrt(step) + .47 * step) + rand() * .37
    shape.lineTo(x, y)
    if (i % 2 === 1) {
      rod(g, iron, x, h, -y - .42, x + .04, h + rand() * .5 - .3, -y + .54, .022, 4)
    }
  }
  shape.lineTo(edge * side, depth + .41).lineTo(edge * side, d).lineTo(-edge * side, d).closePath()
  const slab = new Mesh(new ExtrudeGeometry(shape, { depth: .24, bevelEnabled: false }), concrete)
  slab.rotation.x = -Math.PI / 2
  slab.position.y = h - .13
  g.add(slab)
  box(g, concrete, corner, h - 1.38, -.066, .22, 2.79, .28)
  box(g, concrete, edge * side, h - 1.35, -depth, .29, 2.84, .33)
  for (let i = 0; i < 4; i++) {
    const x = corner + rand() * .15
    rod(g, iron, x, h - .05, -.04, x + rand() * .28, h + .32 + rand() * .75, -.16, .02, 4)
  }
}

function reclaim(g: Group, grove: Grove, rand: Rng) {
  const rear = g.children[0]
  if (!(rear instanceof Mesh) || !rear.material.metalnessMap || Math.abs(rear.rotation.y - Math.PI) > .01) return
  const w = rear.scale.x, h = rear.scale.y, d = -rear.position.z
  const near = Math.abs(g.position.x - midline) < 50
  const old = [...g.children].filter((m): m is Mesh => m instanceof Mesh)
  const front = old.find(m => m.material === rear.material && Math.abs(m.position.z) < .001 && m !== rear)
  if (!front || d < 7) return
  const floor = front.scale.y
  const side = rand() < .5 ? -1 : 1
  const missing = front.scale.x * (w > 9 && rand() < .4 ? 2 : 1)
  const depth = d / Math.round(d / 3.43)
  const broken = rand() < .46
  const z = g.position.z
  const sunGap = g.position.x > 0 && z > start.z - 65 && z < start.z - 19
  const outage = rand() < .76
  for (const m of old) {
    const {x, y, z: localZ} = m.position
    if (m === rear) continue
    const byCorner = side * x > w / 2 - missing - .04 && localZ > -depth - .02
    if (m.material === rear.material) {
      if (broken && byCorner && y > h - floor) {
        brokenBay(m, rand, true)
      } else if (near && y > 4 && Math.abs(x) <= w / 2 && rand() < .13) {
        brokenBay(m, rand, false)
      }
      continue
    }
    if (broken && (y >= h || (y > h - floor && byCorner))) {
      m.visible = false
      continue
    }
    // Lose the printed face first, leaving the corroded steel lightbox.
    if (outage && m.material instanceof MeshStandardMaterial && m.material.polygonOffset && m.material.map && m.geometry.type === 'PlaneGeometry') {
      m.visible = false
    }
    if (broken && y + m.scale.y / 2 >= h && byCorner && m.scale.y > floor + .2) {
      const cut = Math.min(floor, m.scale.y - .13)
      m.scale.y -= cut
      m.position.y -= cut * .5
    }
  }
  if (broken) cutRoof(g, w, d, h, side, missing, depth, rand)

  // Vegetation roots in the roof slab and spreads down the rain paths.
  const roof = h + g.position.y
  const world = (x: number, y: number, localZ: number) =>
    new Vector3(x, y, localZ).applyQuaternion(g.quaternion).add(g.position)
  if (rand() < (near ? .73 : .42)) {
    const point = world(-side * w * .27, h + .07, -d * .39)
    const height = sunGap ? 1.1 + rand() * 1.2 : 2.2 + rand() * 4.35
    grove.tree(point.x, point.y, point.z, height, true)
  }
  if (!near) return
  for (let i = 0; i < 8; i++) {
    const x = (rand() - .5) * (w - .36)
    const lost = broken && side * x > w / 2 - missing
    const top = lost ? h - floor + .15 : h + .34
    const size = .72 + rand() * 1.29
    const p = world(x, top, -.17)
    grove.cluster(p, size, false, 6)
    if (i % 2 === 0) continue
    const count = Math.floor(3 + 6 * rand())
    const mouth = world(x, top, .35)
    const out = new Vector3(0, 0, 1).applyQuaternion(g.quaternion), along = new Vector3(out.z, 0, -out.x)
    const tendril = [p, mouth.clone()]
    for (let j = 0; j < count; j++) {
      mouth.addScaledVector(out, .071).addScaledVector(along, rand() * .37 - .185)
      mouth.y = Math.min(roof + .33, mouth.y) - .52
      tendril.push(mouth.clone())
      grove.cluster(mouth, size * (1 - .69 * j / count), false, 4, 1.72)
    }
    grove.vine(tendril)
  }
}

// The printed fronts: panes fall in, the posters peel and creepers come down
// from the roof.
const grimy = new Map<Material, MeshStandardMaterial>()
function shroud(g: Group, grove: Grove, rand: Rng) {
  const {w, top, from} = g.userData.reclaim as {w: number, top: number, from: number}
  for (const m of [...g.children]) {
    if (!(m instanceof Mesh) || !(m.material instanceof MeshStandardMaterial) || !m.material.map) continue
    if (m.name === 'poster') {
      if (rand() < .6) m.visible = false
      continue
    }
    if (!grimy.has(m.material)) {
      const dull = m.material.clone()
      dull.color.set(0x8e8b74)
      dull.roughness = .8
      dull.metalness = .1
      grimy.set(m.material, dull)
    }
    m.material = grimy.get(m.material)!
  }
  const height = top - from
  for (let i = Math.min(70, Math.round(w * height / 40)); i > 0; i--) {
    const size = 1.1 + rand() * 1.4
    box(g, voidWall, (rand() - .5) * (w - 2.6), from + .9 + rand() * (height - 1.8), -.02, size, 1.3, .06)
  }
  const out = new Vector3(0, 0, 1).applyQuaternion(g.quaternion)
  for (let i = Math.min(14, Math.round(w / 4)); i > 0; i--) {
    const p = new Vector3((rand() - .5) * (w - 1), top, .15).applyQuaternion(g.quaternion).add(g.position)
    grove.cluster(p, .9 + rand() * 1.4, false, 6)
    const tendril = [p.clone()]
    const count = Math.round((2 + rand() * Math.min(10, height)) / 1.4)
    for (let j = 0; j < count && p.y > g.position.y + .5; j++) {
      p.y -= .7
      p.addScaledVector(out, .03)
      tendril.push(p.clone())
      grove.cluster(p, 1.3 - j / count, false, 4, 1.7)
    }
    if (tendril.length > 1) grove.vine(tendril)
  }
}

// Whether a building leaves no room for a trunk here.
function builtUp(x: number, z: number, margin = .9) {
  return lots.some(([, cx, cz, turn, w, d, base]) => {
    if (base) return false
    const dx = x - cx, dz = z - cz, c = Math.cos(turn), s = Math.sin(turn)
    const across = dx * c - dz * s, back = -(dx * s + dz * c)
    return Math.abs(across) < w / 2 + margin && back > -margin && back < d + margin
  })
}

function concreteGarden(grove: Grove, rand: Rng) {
  for (const side of [1, -1]) {
    const x = side > 0 ? westEdge + .01 : eastEdge
    for (let j = 0; j < 2; j++) {
      for (let z = southEnd - 32; z < northEnd + 38; z += 4.3 + rand() * 6.7) {
        const offset = 1.57 + j * 3.95 + rand() * 1.93
        const gap = side > 0 && z < start.z - 6.8 && z > start.z - 23.3
        const height = gap ? 9.82 + rand() * 2.93 : 11.75 + rand() * 7.53
        const far = j > 0 || z < southEnd - 2 || z > northEnd + 2, wall = bend(x, z)
        // In the east the trees have rooted in the ballast of the main lines.
        if (side < 0) grove.tree(wall - offset, level - .3, z, height * .62, far)
        else if (!builtUp(wall + offset, z)) grove.tree(wall + offset, -7.5, z, height, far)
      }
    }
    // Small colonies along the expansion joints in the viaduct. Low plants
    // on the sun side preserve openings below the overhanging tree crowns.
    for (let z = southEnd - 12; z < northEnd + 12; z += 1.43 + rand() * 3.89) {
      const tall = rand() < .21 && !(side > 0 && z > start.z - 17.3 && z < start.z - 1.3)
      const p = new Vector3(bend(x, z), side > 0 && z > lowWall.from ? lowWall.top + .04 : .04, z)
      if (tall) grove.tree(p.x, p.y, p.z, 1.86 + rand() * 2.89, true)
      for (let i = 0; i < 3; i++) {
        grove.cluster(p, .56 + rand() * 1.1, true, 6)
        p.z += .33 + rand() * .49
      }
      if (tall || rand() < .37) {
        p.x -= .21 * side
        grove.cluster(p, 1.27, true, 5, 1.65)
      }
    }
  }
}

// The main lines east of the station: the barrier has lost some of its panels,
// the wires are down and the tracks have vanished under the undergrowth.
function mainLines(g: Group, grove: Grove, rand: Rng) {
  for (const m of [...g.children]) {
    if (!(m instanceof Mesh)) continue
    if (m.name === 'panel' && rand() < .17) m.visible = false
    if (m.name === 'wire' && rand() < .6) m.visible = false
    if (m.name === 'steel') m.material = iron
  }
  for (const {tracks} of lines) for (const x of tracks) {
    for (let z = southEnd - 20; z < northEnd + 20; z += 2.2 + rand() * 3.4) {
      grove.cluster(new Vector3(x + rand() * 2.4 - 1.2, level, z), 1 + rand() * 1.3, true, 5)
    }
  }
  for (const [x, top] of barriers) for (let z = southEnd - 18; z < northEnd + 18; z += 2.6 + rand() * 6) {
    const p = new Vector3(x, top + .05, z), tendril = [p.clone()]
    grove.cluster(p, .6 + rand() * .8, false, 5)
    for (let j = 0; j < 3; j++) {
      p.y -= .45
      p.x += .05
      p.z += rand() * .3 - .15
      tendril.push(p.clone())
      grove.cluster(p, .9 - j * .2, false, 4, 1.6)
    }
    grove.vine(tendril)
  }
}

// Ivy along the crossing line, hanging over the platforms from its girders
// and from the broken edges of the upper station.
function crossingLine(grove: Grove, rand: Rng) {
  for (const side of [-1, 1] as Side[]) {
    for (let x = sobu.east - 14; x < sobu.west + 14; x += 1.5 + rand() * 2.3) {
      const upper = x > sobu.east && x < sobu.west
      const depth = !upper ? 4.6 : torn(x, climb.side) ? sobu.lane + .1 : hallDepth(side, x) + .1
      const p = new Vector3(x, upper ? sobu.deck + .1 : 7.9, sobu.z + side * depth)
      grove.cluster(p, .7 + rand() * 1.1, false, 6)
      if (rand() < .4) continue
      const tendril = [p.clone()]
      const count = 3 + Math.floor(rand() * 7)
      for (let j = 0; j < count; j++) {
        p.y -= .55
        p.x += rand() * .4 - .2
        tendril.push(p.clone())
        grove.cluster(p, 1.05 - .7 * j / count, false, 4, 1.6)
      }
      grove.vine(tendril)
    }
    // Saplings have rooted on both upper platforms.
    for (let x = sobu.east + 2; x < sobu.west; x += 5 + rand() * 7) {
      const z = side * (4.6 + rand() * (torn(x, climb.side) ? 4 : wallDepth(side, x) - 6)), height = 1.6 + rand() * 2.6
      if (!fallen(x, z)) grove.tree(x, sobu.deck - .05, sobu.z + z, height, true)
    }
  }
}

export function afterCity(root: Group) {
  const forest = new Group()
  const grove = woodland(forest)
  const rand = random(991877)
  const stand = (x: number, z: number, r: number) => sunken.push({x, z, w: r, d: r, height: 6})
  for (const [x, z, scale, dir] of [[7.84, start.z - 11.11, 1, 1], [7.91, start.z - 23.1, 1.15, -1]]) {
    grove.trackTree(x, z, scale, dir)
    stand(x, z, .45 * scale)
  }
  for (const item of root.children) {
    if (item instanceof Group && item.position.y === -7.5 && Math.abs(item.position.x) > 17) {
      if (item.userData.reclaim) shroud(item, grove, rand)
      else reclaim(item, grove, rand)
    }
    if (!(item instanceof Group)) continue
    if (item.name === 'main lines') mainLines(item, grove, rand)
    // Most of the advertisements have peeled off their steel sheets.
    if (item.name === 'hoardings') for (const board of item.children) for (const m of board.children) {
      if (m instanceof Mesh && m.geometry.type === 'PlaneGeometry' && rand() < .6) m.visible = false
    }
  }
  concreteGarden(grove, rand)
  crossingLine(grove, rand)
  // Beside the tracks, as if the platforms were straight
  const trunks = [
    [7.5, -47.25, 8.56], [7.72, -41.08, 5.6], [7.89, 33.63, 8.92],
    [7.14, 41.45, 6.45], [-7.47, 11.52, 5.4], [-7.11, 34.05, 8.04],
    [7.7, 71.5, 7.9], [7.5, 104.6, 8.4], [7.8, 138.2, 7.3], [-7.6, 76.3, 6.6], [-7.3, 117.4, 7.4], [-7.7, -95.4, 7.2],
    [-islandSpan - 7.4, -38.6, 7.1], [-islandSpan - 7.6, -9.2, 6.3], [-islandSpan - 7.5, 31.4, 8.2],
    [-islandSpan - 7.6, -74.1, 8.3], [-islandSpan - 7.4, -98.5, 6.8], [-islandSpan - 7.5, 71.2, 7.7], [-islandSpan - 7.3, 106.4, 6.9],
  ]
  // and between them, past the ends of the platforms
  for (const [x, z, height] of [
    [1.6, -69.3, 12.04], [-1.9, -72.6, 9.34], [.35, -83, 15.5],
    [-2.9, 171.6, 9.58], [-3.1, 177.6, 11.32], [-2.8, 184.5, 14.5],
    [-13.6, -117.5, 10.6], [-14.1, -126, 12.8],
    [-14, 133.4, 9.2], [-14.3, 141.6, 13.1],
  ]) trunks.push([straighten(x, z), z, height])
  for (const [x, z, height] of trunks) {
    grove.tree(bend(x, z), -1.47, z, height)
    stand(x, z, .02 * height + .08)
  }
  root.add(forest)
}
