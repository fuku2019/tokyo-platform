import {
  Float32BufferAttribute, Group, Mesh, MeshStandardMaterial, OctahedronGeometry, PlaneGeometry,
  Vector2,
} from 'three'
import { channelEdge, midline, pull, railNorth, railSouth, trackX, type Island } from './layout'
import { box, once, paint, random, rod } from './parts'
import { surface } from './surface'

const aged = paint(0x605b52, .92, .015)
const rust = paint(0x6e432b, .83, .31)
const oil = paint(0x302521, .75, .25)
const head = paint(0xc8c5b8, .22, .86)
const steel = paint(0x635749, .49, .53)
const flex = paint(0x211f1d, .83, .05)
const cab = paint(0x817f71, .73, .32)
const yellow = paint(0xc89235, .61, .17)

const centreZ = (railSouth + railNorth) / 2, length = railNorth - railSouth

function trackBed() {
  const map = surface('ballast')
  const bed = new MeshStandardMaterial({
    map, normalMap: surface('ballast-normal'), normalScale: new Vector2(1.23, 1.23),
    roughness: .92, aoMap: map, aoMapIntensity: .82,
    // Brake dust has browned the stone.
    color: 0xdcc3b0,
  })
  bed.userData.tile = 3
  return bed
}

function bed(group: Group, mat: MeshStandardMaterial, x: number, z: number, w: number, d: number,
  y: number, seed: number) {
  const rand = random(seed)
  const geo = new PlaneGeometry(w, d, 9, Math.ceil(d * 1.6))
  const { position, uv } = geo.attributes
  for (let i = 0; i < uv.count; i++) {
    const relX = position.getX(i)
    const relY = position.getY(i)
    const slope = Math.min(0, w / 2 - .68 - Math.abs(relX))
    position.setZ(i, slope * .3 + (rand() - .5) * .04)
    uv.setXY(i, (x + relX) / 3, (relY - z) / 3)
  }
  geo.computeVertexNormals()
  const track = new Mesh(geo, mat)
  track.rotation.x = -Math.PI / 2
  track.position.set(x, y, z)
  group.add(track)
}

// Rails are rolled in several profiles. The wear band alone is reflective.
function rails(group: Group, x: number, [south, north]: number[]) {
  const gauge = 1.067
  for (const direction of [-1, 1]) {
    const center = x + direction * (gauge / 2 + .034)
    box(group, steel, center, -1.109, centreZ, .069, .018, length)
    box(group, head, center, -1.099, centreZ, .063, .004, length)
    box(group, rust, center, -1.131, centreZ, .064, .026, length)
    box(group, rust, center, -1.194, centreZ, .018, .104, length)
    box(group, oil, center, -1.247, centreZ, .095, .019, length)
    box(group, rust, center, -1.258, centreZ, .144, .016, length)
    for (let z = Math.ceil(south / 12.5) * 12.5 + 4.5; z < north; z += 12.5) {
      box(group, steel, center, -1.194, z, .047, .079, .67)
      for (let j = -2; j <= 2; j++) {
        rod(group, oil, center - .036, -1.19, z + j * .128, center + .036, -1.19, z + j * .128, .019, 6)
      }
    }
  }
}

function sleepers(group: Group, x: number, seed: number, [south, north]: number[]) {
  const ties = [aged, paint(0x6d6657, .91, .04), paint(0x545047, .95, .02)]
  const rand = random(43299 + seed)
  for (let z = railSouth + .3125; z < railNorth; z += .625) {
    box(group, ties[Math.floor(rand() * 3)], x, -1.365, z, 2.08, .16, .246, 0, (rand() - .5) * .019)
    if (z < south - 7 || z > north + 7) continue
    for (const direction of [-1, 1]) {
      const base = x + direction * .5675
      box(group, oil, base, -1.274, z, .325, .024, .187)
      for (const side of [-1, 1]) {
        const bx = base + side * .112
        box(group, steel, bx - .025 * side, -1.236, z, .093, .023, .097, 0, 0, -.29 * side)
        rod(group, rust, bx, -1.244, z, bx, -1.207, z, .024, 6)
      }
    }
  }
}

// Irregular loose ballast above the scanned surface. One geometry per tint
// keeps the number of scene nodes bounded even at close-up density.
function ballast(group: Group, x: number, seed: number, [south, north]: number[]) {
  const dice = random(52642 + seed)
  const palette = [0x715a4a, 0x4e3e35, 0x8a7464]
  const rock = new OctahedronGeometry()
  const index = rock.attributes.position
  for (const tone of palette) {
    const geo = rock.clone()
    const points: number[] = []
    const uv: number[] = []
    for (let i = 0; i < 9.4 * (north - south + 4); i++) {
      const cx = x + (dice() - .5) * 2.86
      const cz = south - 2 + dice() * (north - south + 4)
      if (Math.abs(cz - Math.round(cz / .625) * .625) > .21 && Math.abs(cx - x) < 1.06) continue
      const angle = dice() * 6.283
      const rx = .017 + dice() * .037, rz = .02 + dice() * .042
      const ry = .014 + dice() * .035, slope = (dice() - .5) * .025
      const floor = -1.372 + dice() * .022
      for (let j = 0; j < index.count; j++) {
        const px = rx * index.getX(j) + slope * index.getY(j), pz = rz * index.getZ(j)
        points.push(
          cx + px * Math.cos(angle) - pz * Math.sin(angle),
          floor + ry * index.getY(j),
          cz + pz * Math.cos(angle) + px * Math.sin(angle),
        )
        uv.push(px, pz)
      }
    }
    geo.setAttribute('position', new Float32BufferAttribute(points, 3))
    geo.setAttribute('uv', new Float32BufferAttribute(uv, 2))
    geo.deleteAttribute('normal')
    geo.computeVertexNormals()
    group.add(new Mesh(geo, paint(tone, .91, .025)))
  }
}

function equipment(group: Group, side: number, [south, north]: number[]) {
  const x = 7.58 * side
  box(group, aged, x, -1.382, centreZ, .391, .32, length)
  box(group, cab, x, -1.202, centreZ, .397, .042, length)
  for (const offset of [-.13, -.04, .037]) {
    rod(group, flex, x + offset, -1.142, railSouth, x + offset, -1.142, railNorth, .04, 7)
  }
  for (let i = Math.ceil(south / 2.5) - 3; i <= north / 2.5 + 3; i++) {
    const z = i * 2.5
    box(group, steel, x, -1.092, z, .354, .016, .038)
    box(group, oil, x, -1.179, z + .05, .391, .009, .018)
    if (i % 18 === 0) {
      const ex = 7.166 * side
      box(group, aged, ex, -1.267, z, .314, .216, .516)
      box(group, cab, ex, -1.11, z, .274, .164, .429)
      box(group, steel, ex, -1.028, z, .309, .031, .459)
      box(group, yellow, ex, -1.009, z, .144, .009, .257)
      for (const s of [-1, 1]) {
        rod(group, flex, ex, -1.113, z + s * .191, x, -1.133, z + s * .854, .022)
      }
    }
  }
  for (let z = Math.ceil(south / 45) * 45 + 17; z < north; z += 45) {
    const cx = trackX * side
    box(group, oil, cx, -1.242, z, .51, .082, .451)
    box(group, yellow, cx, -1.189, z, .483, .049, .414)
    box(group, cab, cx, -1.161, z, .202, .012, .158)
    for (const s of [-1, 1]) {
      rod(group, flex, cx + .123 * s, -1.24, z, cx + .267 * s, -1.296, z + .416, .018)
    }
  }
}

export function buildTrack(group: Group, island: Island) {
  const {seed, inner, range} = island
  const gravel = once('gravel', trackBed)
  for (const side of [-1, 1]) {
    const x = trackX * side
    // The beds of tracks 2 and 3 meet halfway between the platforms.
    const outer = side === inner ? -midline : channelEdge
    const centre = (outer + 4.22) / 2 * side, width = outer - 4.22
    box(group, aged, centre, -1.965, centreZ, width, .57, length)
    bed(group, gravel, centre, centreZ, width, length, -1.351, side + 142 + seed)
    // The space between the tracks past the end of the platform
    const end = range[side > 0 ? 1 : 0], far = side > 0 ? railNorth : railSouth
    const middle = (end + far) / 2, long = Math.abs(far - end)
    box(group, aged, 0, -1.965, middle, 8.44, .57, long)
    bed(group, gravel, 0, middle, 8.44, long, -1.36, 839 + side + seed)
    // Inspection path and conduit runs, as far as the tracks leave room for them
    let clear = 0
    while (clear < long && pull(island, end + side * (clear + 1.58)) < 2.6) clear += 1.58
    if (clear > 5) {
      const from = end + side * .7, mid = (from + end + side * clear) / 2, run = clear - .7
      box(group, aged, 0, -1.297, mid, 1.45, .34, run)
      for (const edge of [-1, 1]) {
        box(group, cab, edge * 1.08, -1.267, mid, .44, .29, run)
        for (let j = 0; j < 3; j++) rod(group, flex, edge * (1.01 + .106 * j), -1.095, from, edge * (1.01 + .106 * j), -1.095, end + side * clear, .05)
      }
      for (let j = 0; j < Math.floor(run / 1.58); j++) {
        const az = from + side * (j + .5) * 1.58
        box(group, cab, 0, -1.096, az, 1.385, .077, 1.549)
        if (j % 8 === 1) for (const edge of [-1, 1]) box(group, steel, edge * 1.125, -1.03, az, .511, .046, .078)
        if (j % 19 === 2) {
          box(group, steel, -2.81, -1.177, az, 1.341, .499, .91)
          box(group, cab, -2.81, -.38, az, 1.168, 1.143, .735)
          box(group, steel, -2.81, .229, az, 1.26, .086, .847)
          box(group, oil, -2.81, -.38, az + side * .37, .018, 1.048, .021)
          for (const dx of [-.047, .047]) box(group, head, -2.81 + dx, -.417, az + side * .385, .021, .137, .051)
        }
      }
    }
    rails(group, x, range)
    sleepers(group, x, seed, range)
    ballast(group, x, seed, range)
    equipment(group, side, range)
  }
}
