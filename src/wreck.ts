import {
  Color, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshStandardMaterial,
  PlaneGeometry, Shape, ShapeGeometry,
} from 'three'
import { trackX, wreckFront } from './layout'
import {
  bays, bodyEnd, cabEnd, consists, cooling, crease, crewDoor, crewWindow, crown, doorway, facePlate, faces,
  front as nosePlane, gutter, half, header, hood, leafPane, lean, rise, roofline, shoulder, sill, wide,
  windowBezel, windowRim, type Cab, type Pane,
} from './carbody'
import { box, label, paint, panel, random, rod, slab, sunken } from './parts'
import { group, sheet, txt } from './stationArt'

const scale = paint(0x5d3426, .83, .2)
const iron = paint(0x342421, .83, .2)
const rust = paint(0x8b4b2b, .83, .2)
const seam = paint(0x231f1d, .83, .2)
const chalk = paint(0xb4a286, .83, .2)
const steel = paint(0x877864, .65, .38)
const seat = paint(0x5e453b, .91, 0)
const frame = paint(0xa39a86, .6, .35)
const broken = new MeshStandardMaterial({
  color: 0x48615a, roughness: .23, metalness: .32, side: DoubleSide,
  transparent: true, opacity: .67, depthWrite: false, forceSinglePass: true,
})
const skin = new MeshStandardMaterial({
  roughness: .83, metalness: .27, side: DoubleSide, vertexColors: true,
})

type Dice = () => number

// Bare steel, or the yellow-green film that covers the doors and the wall
// above them. The film has come off in dots along its edges.
const tones = {steel: new Color(0xc3c7bc), green: new Color(0x8ed52c), roof: new Color(0xb5b8ab)}

// Roll the roof over the ribs. On the side sheets, corrosion spreads in
// vertical runs beneath failed seams. Areas eaten through are real holes.
function plate(g: Group, dice: Dice, x: number, y: number, z: number,
  w: number, h: number, damage: number, tone: keyof typeof tones = 'steel', curve?: [number, number][]) {
  const nx = Math.max(3, Math.ceil(w * 10)), ny = Math.max(3, Math.ceil(h * 12))
  const geo = new PlaneGeometry(w, h, nx, ny)
  const pos = geo.attributes.position
  const erosion = new Float32Array(pos.count)
  const rgb = new Float32Array(pos.count * 3)
  const pits = Array.from({length: Math.ceil(w * h * 2.5 + damage)}, () => ({
    x: w * (dice() - .5), y: h * (dice() - .5),
    width: .06 + dice() ** 2 * .48, height: .11 + dice() * .39,
  }))
  const col = new Color()
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i), py = pos.getY(i)
    const u = i % (nx + 1), v = Math.floor(i / (nx + 1))
    let oxide = .065 + .18 * damage + dice() * .19
    for (const pit of pits) {
      const dx = (px - pit.x) / pit.width
      const dy = (py - pit.y) / pit.height
      oxide += Math.max(0, 1 - dx * dx - dy * dy) * (.5 + damage * .59)
    }
    const border = u === 0 || v === 0 || u === nx || v === ny
    if (border) oxide += dice() * .24
    erosion[i] = oxide
    const depth = curve ? rise(curve, px) - curve[0][1] : 0
    const curl = Math.min(.13, .013 + oxide ** 4 * .05)
    const jitter = border ? .009 : .051
    pos.setXYZ(i, px + (dice() - .5) * jitter, py + (dice() - .5) * jitter,
      depth + (dice() - .52) * curl)
    col.copy(tones[tone])
    if (tone === 'green' && w / 2 - Math.abs(px) < .11 && dice() < .55) col.copy(tones.steel)
    col.lerp(rust.color, Math.min(1, oxide ** 2.2 * 1.29))
    col.lerp(iron.color, Math.min(1, Math.max(0, oxide - .71) * 2.25))
    col.multiplyScalar(.74 + dice() * .36).toArray(rgb, i * 3)
  }
  const source = geo.index!
  const keep: number[] = []
  for (let i = 0; i < source.count; i += 3) {
    const a = source.getX(i), b = source.getX(i + 1), c = source.getX(i + 2)
    if (erosion[a] + erosion[b] + erosion[c] < 3.28 - .77 * damage) keep.push(a, b, c)
  }
  geo.setIndex(keep)
  geo.setAttribute('color', new Float32BufferAttribute(rgb, 3))
  geo.computeVertexNormals()
  const m = new Mesh(geo, skin)
  m.position.set(x, y, z)
  if (curve) m.rotation.x = -Math.PI / 2
  g.add(m)
  return m
}

// A plate between two heights on the side of a car, following its slope
function flank(side: Group, dice: Dice, x: number, w: number, low: number, high: number, damage: number,
  tone: keyof typeof tones = 'steel') {
  const tall = high - low, run = lean(high) - lean(low)
  const m = plate(side, dice, x, (low + high) / 2, (lean(low) + lean(high)) / 2, w, Math.hypot(tall, run), damage, tone)
  m.rotation.x = Math.atan2(run, tall)
  return m
}

// Thin irregular shards held in the channels. The clear centre is open,
// so the viewer can see across both window rows to the far platform.
function shards(g: Group, dice: Dice, x: number, y: number, z: number,
  w: number, h: number, glassLeft: number) {
  for (const d of [-1, 1]) {
    if (dice() > .41 + glassLeft) continue
    const shape = new Shape()
    shape.moveTo(-w / 2, 0)
    shape.lineTo(w / 2, 0)
    const count = Math.ceil(w * 14)
    for (let i = count; i >= 0; i--) {
      const u = i / count
      const depth = glassLeft * (.13 + (u - .5) ** 2 * 2.2) + .22 * dice() ** 3
      shape.lineTo((u - .5) * w, -d * h * Math.min(.463, depth))
    }
    shape.closePath()
    const m = new Mesh(new ShapeGeometry(shape), broken)
    m.position.set(x, y + d * h / 2, z)
    g.add(m)
  }
}

function underframe(g: Group, dice: Dice, car: number) {
  for (const side of [-1, 1]) {
    box(g, iron, side * 1.31, -.135, 0, .148, .2, 19.45)
    box(g, scale, side * 1.385, -.13, 0, .05, .074, 19.4)
    rod(g, seam, side * .937, -.202, -9.6, side * .937, -.202, 9.6, .053)
  }
  for (let i = -9; i <= 9; i++) {
    box(g, scale, 0, -.143, i, 2.623, .126, .117)
    if (car < 2 || dice() > .38) {
      box(g, paint(0x423c30, .91, 0), 0, -.052, i, 2.62, .092, .992)
    }
  }
  for (const base of [-6.65, 6.65]) {
    for (const t of [-1, 1]) {
      const z = base + t * .978
      rod(g, iron, -.883, -.695, z, .883, -.695, z, .096, 10)
      for (const d of [-1, 1]) {
        rod(g, scale, d * .498, -.695, z, d * .631, -.695, z, .41, 18)
        rod(g, iron, d * .632, -.695, z, d * .677, -.695, z, .303, 16)
        rod(g, rust, d * .79, -.695, z, d * .926, -.695, z, .137, 10)
        box(g, iron, d * .849, -.584, z, .197, .269, .351)
      }
    }
    for (const s of [-1, 1]) {
      box(g, scale, s * .878, -.531, base, .22, .238, 2.72)
      rod(g, iron, s * .78, -.54, base, s * .78, -.192, base, .233)
    }
  }
  for (let i = -3; i <= 3; i++) {
    const h = dice() * .138
    box(g, i % 2 ? iron : scale, 0, -.413 - h, i, 2.21, .405, .974, 0, 0, h - .05)
    for (let j = 0; j < 6; j++) box(g, seam, 1.102, -.456 + j * .043 - h, i, .023, .024, .766)
  }
}

const inset = roofline.map(([x, y]): [number, number] => [x * .985, y - .035])

function roof(g: Group, dice: Dice, car: number) {
  const north = car ? bodyEnd : cabEnd
  for (let i = -9; i <= 9; i++) {
    const fallen = car === 2 && i < -1
    if (fallen && dice() < .47) continue
    const support = group(g, 0, fallen ? .22 + dice() * .74 : gutter, i)
    if (fallen) support.rotation.z = dice() * .48 - .24
    for (const d of [-1, 1]) for (const [a, b] of [[0, 2], [2, 3], [3, 5]]) {
      const [x1, y1] = inset[a], [x2, y2] = inset[b]
      rod(support, a ? iron : scale, d * x1, y1 - gutter, 0, d * x2, y2 - gutter, 0, .036, 6)
    }
  }
  for (const d of [-1, 1]) {
    if (car < 2) box(g, iron, d * .7, rise(inset, .7) - .05, (north - bodyEnd) / 2, .085, .08, north + bodyEnd - .1)
    const south = car < 2 ? -bodyEnd + .05 : -.94
    rod(g, rust, d * 1.435, gutter - .005, south, d * 1.435, gutter - .005, north - .02, .022)
  }
  for (let i = -6; i <= 6; i++) {
    if (car === 2 && i < 0) continue
    if ((car > 0 || i < 0) && dice() < .23 + .146 * car) continue
    const length = i === 6 ? north - 8.25 : 1.498
    plate(g, dice, 0, gutter, i === 6 ? (north + 8.25) / 2 : i * 1.5, 2.88, length, .45 + .2 * car, 'roof', roofline)
  }
  if (car === 2) return pantograph(g)
  // The air conditioner has lost most of its hood. Its fins show below.
  const {u, length} = cooling, base = hood[0][1]
  box(g, iron, 0, base + .06, u, 1.88, .16, length)
  for (let i = -12; i <= 12; i++) {
    if (dice() > .79) continue
    box(g, scale, 0, base + .24, u + i * .155, 1.72, .22, .046, dice() * .3)
  }
  for (const k of [-1, 0, 1]) {
    if (dice() < .2 + .3 * car) continue
    plate(g, dice, 0, base, u + k * length / 3, 1.95, length / 3, .6 + .2 * car, 'roof', hood)
  }
  for (const k of [-1, 1]) for (const s of [-1, 1]) {
    const z = u + k * length / 2
    for (let i = 1; i < hood.length; i++) {
      const [x1, y1] = hood[i - 1], [x2, y2] = hood[i]
      rod(g, iron, s * x1, y1, z, s * x2, y2, z, .022, 5)
    }
  }
}

// Car 9 carried the pantograph at its southern end. It came down with the
// roof and lies folded across the ribs that still stand.
function pantograph(g: Group) {
  const wreckage = group(g, .18, crown + .06, .55)
  wreckage.rotation.set(.12, .34, -.07)
  for (const s of [-1, 1]) {
    box(wreckage, seam, s * .52, 0, 0, .07, .07, 1.1)
    box(wreckage, seam, 0, 0, s * .42, 1.1, .06, .07)
    rod(wreckage, chalk, s * .52, -.12, s * .42, s * .52, 0, s * .42, .055, 8)
    rod(wreckage, rust, s * .05, .21, 1.05, s * .24, .12, -.2, .026, 6)
    rod(wreckage, iron, s * .55, .16, -.32, s * .9, -.02, -.3, .015, 5)
  }
  rod(wreckage, iron, 0, .05, -.38, 0, .2, 1.05, .045, 8)
  for (const k of [-1, 1]) box(wreckage, seam, 0, .16, -.2 + k * .15, 1.12, .03, .05, 0, k * .05)
}

// The seats behind a wide window, and what is left of its frame
function passengerBay(g: Group, dice: Dice, x: number, collapse: boolean, damage: number) {
  const upper = collapse ? .94 : 2.24
  // Seat pans survive long after the cloth and stuffing have gone.
  for (let i = -3; i <= 3; i++) {
    const cx = x + i * .439
    if (dice() > .78) continue
    const torn = dice() < .13 + damage * .4
    const chair = group(g, cx, torn ? .119 : .386, torn ? -.8 : -.367)
    if (torn) chair.rotation.set(-.31, .14, dice() - .52)
    box(chair, scale, 0, 0, 0, .425, .062, .526)
    if (dice() > .34) slab(chair, seat, 0, .071, 0, .409, .103, .479, .039)
    box(chair, seat, 0, .298, .213, .414, .536, .091, .11)
    if (i % 2 === 0 && !torn) box(g, iron, cx, .174, -.49, .054, .351, .044)
  }
  box(g, iron, x, .321, -.387, 3.201, .116, .203)
  box(g, scale, x, .72, -.036, 3.11, .068, .077)
  for (const d of [-1, 1]) {
    const post = x + d * 1.487
    rod(g, steel, post, .323, -.571, post + (dice() - .5) * .182, upper, -.556, .023)
    box(g, iron, post, upper / 2, -.115, .058, upper, .071)
  }
  if (collapse) return
  casing(g, x, wide)
  if (dice() > .19) {
    // Two panes, the left one narrower
    const {low, high, w} = wide, y = (low + high) / 2
    box(g, iron, x - .29, y, 0, .05, high - low, .044, 0, 0, (dice() - .5) * .06)
    shards(g, dice, x - .665, y, -.012, w / 2 - .31, high - low, dice() * .79)
    shards(g, dice, x + .375, y, -.012, w / 2 + .27, high - low, dice() * .79)
  }
  if (dice() > .4) {
    const sag = dice() ** 3 * .43
    rod(g, steel, x - 1.51, 1.016, .026, x + 1.51, 1.016 - sag, .026, .013)
  }
  // A few brittle straps still hang from the overhead grab rail.
  rod(g, scale, x - 1.6, 1.98, -.69, x + 1.6, 1.98, -.69, .02)
  for (const d of [-1, 1]) {
    rod(g, iron, x + d * 1.51, 1.98, -.69, x + d * 1.51, 2.2, -.09, .02)
  }
  for (let j = -3; j <= 3; j++) {
    if (dice() > .61) continue
    const px = x + j * .416
    const base = 1.7 + .095 * dice()
    box(g, chalk, px, (base + 1.98) * .5, -.69, .024, 1.98 - base, .012)
    if (dice() > .71) continue
    for (const s of [-1, 1]) {
      rod(g, steel, px, base, -.69, px + .065 * s, base - .109, -.69, .012, 5)
    }
    box(g, steel, px, base - .109, -.69, .132, .022, .019)
  }
}

// The rounded steel frame of a window, over the rusted lining of its opening
function casing(g: Group, x: number, pane: Pane) {
  const {w, low, high} = pane, y = (low + high) / 2
  const bezel = new Mesh(windowBezel(pane), frame)
  bezel.position.set(x, y, .03)
  const rim = new Mesh(windowRim(pane), frame)
  rim.position.set(x, y, .03)
  g.add(bezel, rim)
  for (const y of [low, high]) box(g, seam, x, y, -.012, w + .05, .05, .06)
  for (const d of [-1, 1]) box(g, seam, x + d * w / 2, (low + high) / 2, -.012, .05, high - low, .06)
}

function doorPair(g: Group, dice: Dice, x: number, collapse: boolean, damage: number) {
  const {w, h, leaf: width} = doorway
  const {low, high, w: glazed} = leafPane
  for (const d of [-1, 1]) {
    for (const [a, b] of [[.02, crease], [crease, h]]) {
      const post = box(g, scale, x + d * (w / 2 - .025), (a + b) / 2, (lean(a) + lean(b)) / 2 - .03, .05, b - a, .079)
      post.rotation.x = Math.atan2(lean(b) - lean(a), b - a)
    }
    if (collapse || dice() < damage * .5) continue
    const stuck = dice()
    const jam = stuck < .31 ? .463 : stuck < .48 ? .166 : 0
    const leaf = group(g, x + d * (.335 + jam), .016, jam ? -.12 : -.045)
    if (stuck > .66 && damage > .37) {
      leaf.rotation.x = -.14 - .39 * dice()
      leaf.rotation.z = d * .027
    }
    flank(leaf, dice, 0, width, 0, crease, damage, 'green')
    plate(leaf, dice, 0, (crease + low) / 2, 0, width, low - crease, damage, 'green')
    plate(leaf, dice, 0, (high + h) / 2 - .01, 0, width, h - high - .02, damage, 'green')
    const strip = (width - glazed) / 2
    for (const dir of [-1, 1]) {
      plate(leaf, dice, dir * (glazed + strip) / 2, (low + high) / 2, 0, strip, high - low, damage, 'green')
      box(leaf, seam, dir * (width / 2 - .008), (crease + h) / 2, -.024, .017, h - crease, .039)
      box(leaf, seam, dir * glazed / 2, (low + high) / 2, -.004, .022, high - low, .05)
    }
    for (const y of [low, high]) box(leaf, seam, 0, y, -.004, glazed, .03, .05)
    shards(leaf, dice, 0, (low + high) / 2, -.004, glazed, high - low, .27 + dice() * .48)
    box(leaf, steel, -d * .26, .15, lean(.15) + .008, .023, .1, .012)
    box(leaf, iron, 0, .036, lean(.03) - .03, width - .02, .061, .042)
  }
  box(g, iron, x, header, -.04, w - .02, .05, .07)
  box(g, steel, x, sill / 2, lean(sill / 2) - .01, w, .12, .05)
  if (!collapse) flank(g, dice, x, w, header + .01, gutter, damage, 'green')
}

// The steel around one window, up to the doors on either side. Panels below
// the glass follow the taper of the body.
function wall(side: Group, dice: Dice, a: number, b: number, x: number, pane: Pane | null, wear: number, lost: boolean) {
  const mid = (a + b) / 2, w = b - a
  flank(side, dice, mid, w, sill, crease, wear)
  if (lost) return
  if (pane) {
    const {low, high} = pane
    if (low - crease > .3) plate(side, dice, mid, (crease + low) / 2, 0, w, low - crease, wear)
    else plate(side, dice, mid, (crease + low) / 2, 0, w, low - crease, wear * .6)
    plate(side, dice, mid, (high + header) / 2, 0, w, header - high, wear * .7)
    for (const [l, r] of [[a, x - pane.w / 2], [x + pane.w / 2, b]]) {
      if (r - l > .04) plate(side, dice, (l + r) / 2, (low + high) / 2, 0, r - l, high - low, wear)
    }
  } else plate(side, dice, mid, (crease + header) / 2, 0, w, header - crease, wear)
  flank(side, dice, mid, w, header, gutter, wear)
}

function sides(g: Group, dice: Dice, car: number) {
  const wear = [.35, .59, .85][car]
  const cab: Cab = car === 0 ? 1 : 0
  const {doors, windows} = bays(cab)
  const north = cab ? cabEnd : bodyEnd
  for (const d of [-1, 1]) {
    // Positions along the car count northwards, the plates from the viewer's left.
    const side = group(g, d * half, 0, 0, d * Math.PI / 2)
    const between = (a: number, b: number, u: number, pane: Pane | null, lost = false) =>
      wall(side, dice, Math.min(-d * a, -d * b), Math.max(-d * a, -d * b), -d * u, pane, wear, lost)
    const lost = (u: number) => car === 2 && u < 0
    const jambs = [-bodyEnd, ...doors.flatMap(u => [u - doorway.w / 2, u + doorway.w / 2]), north]
    for (const {u, pane} of windows) {
      const i = jambs.findIndex(x => x > u)
      const gone = lost(u)
      between(jambs[i - 1], jambs[i], u, pane, gone)
      const x = -d * u
      if (pane === wide) passengerBay(side, dice, x, gone, wear)
      else if (!gone) {
        casing(side, x, pane)
        shards(side, dice, x, (pane.low + pane.high) / 2, -.012, pane.w, pane.high - pane.low, .23)
      }
      // Uprights behind the plates, on both sides of the window
      for (const k of [-1, 1]) {
        const h = gone ? .474 + .893 * dice() : gutter - .02
        box(side, scale, x + k * (pane.w / 2 + .12), h / 2, -.12, .055, h, .07, gone ? .36 * (dice() - .5) : 0)
      }
      // Ribbons of the outer skirt peel away from the sill.
      if (dice() < .6) {
        const flap = plate(side, dice, x - .3, .02, .0, Math.min(1.422, pane.w), .098, wear)
        flap.rotation.set(.144, .066, -.225)
      }
    }
    if (cab) crew(side, dice, d, wear, between)
    markings(side, dice, car, cab === -d ? -1 : 1, !lost(-d))
    for (const u of doors) doorPair(side, dice, -d * u, lost(u), wear)
  }
}

// The number of the car beside a door, and its type below the middle window
function markings(side: Group, dice: Dice, car: number, end: number, standing: boolean) {
  const words = (w: number, h: number, back: string, front: string, text: string, size: number) => label(w, h, ctx => {
    ctx.fillStyle = back
    ctx.fillRect(0, 0, w, h)
    txt(ctx, text, w / 2, h * .54, size, front)
    stain(ctx, dice, w, h, 220)
  })
  const number = words(96, 96, '#465052', '#d9d6c4', String(consists.yamanote.length - car), 64)
  const type = words(400, 72, '#a9ab9d', '#2f3635', consists.yamanote[car][1], 54)
  const x = 7.5 + doorway.w / 2 + .15
  if (standing) sheet(side, number, end * x, 1.6, .035, .17, .17)
  sheet(side, type, 0, .2, lean(.2) + .04, .68, .12, 0, Math.atan2(lean(crease) - lean(sill), crease - sill))
}

// The crew's door and window behind the cab
function crew(side: Group, dice: Dice, d: number, wear: number,
  between: (a: number, b: number, u: number, pane: Pane | null) => void) {
  const {x: u, w, pane} = crewDoor
  const jambs = [6.1 + doorway.w / 2, u - w / 2, u + w / 2, cabEnd]
  between(jambs[0], jambs[1], 0, null)
  const view = jambs[2] + .13 + crewWindow.w / 2
  between(jambs[2], jambs[3], view, crewWindow)
  casing(side, -d * view, crewWindow)
  shards(side, dice, -d * view, (crewWindow.low + crewWindow.high) / 2, -.012, crewWindow.w, crewWindow.high - crewWindow.low, .67)
  // It hangs open on one side of the train.
  const leaf = group(side, -d * u - (w / 2 - .06), 0, -.05, d > 0 ? .5 : 0)
  const x = w / 2 - .06, width = w - .12
  flank(leaf, dice, x, width, .02, crease, wear)
  plate(leaf, dice, x, (crease + pane.low) / 2, 0, width, pane.low - crease, wear)
  plate(leaf, dice, x, (pane.high + header) / 2, 0, width, header - pane.high, wear)
  for (const k of [-1, 1]) {
    plate(leaf, dice, x + k * (width + pane.w) / 4, (pane.low + pane.high) / 2, 0, (width - pane.w) / 2, pane.high - pane.low, wear)
    box(side, iron, -d * u + k * (w / 2 - .02), (sill + header) / 2, -.05, .05, header - sill, .07)
    rod(side, steel, -d * u + k * (w / 2 - .02), .2, .0, -d * u + k * (w / 2 - .02), 1.36, .03, .013, 6)
  }
  casing(leaf, x, pane)
  box(side, iron, -d * u, header, -.04, w, .05, .07)
  box(side, steel, -d * u, sill / 2, lean(sill / 2) - .01, w, .12, .05)
  flank(side, dice, -d * u, w, header + .01, gutter, wear)
}

function stain(c: CanvasRenderingContext2D, dice: Dice, w: number, h: number, count: number) {
  for (let i = 0; i < count; i++) {
    c.fillStyle = ['#271d1b98', '#73402279', '#8b4b2b66', '#00000030'][i % 4]
    c.fillRect(dice() * w, dice() * h, 1 + dice() ** 4 * w * .04, 1 + dice() ** 3 * h * .16)
  }
}

// The front of car 11. The glass has fallen out of the upper half. Below it
// the dots still rise from the green into the black.
function cab(g: Group, dice: Dice) {
  const front = group(g, 0, 0, nosePlane)
  const edges = faces.yamanote
  const surround = shoulder(edges, .12)
  const colours: number[] = []
  const col = new Color()
  for (let i = 0; i < surround.attributes.position.count; i++) {
    const oxide = dice() ** 1.6
    col.copy(tones.green).lerp(rust.color, oxide * .8).lerp(iron.color, Math.max(0, oxide - .6))
    col.multiplyScalar(.72 + dice() * .3)
    colours.push(col.r, col.g, col.b)
  }
  surround.setAttribute('color', new Float32BufferAttribute(colours, 3))
  front.add(new Mesh(surround, skin))
  const low = edges.findIndex(e => e[1] === .98), high = edges.findIndex(e => e[1] === 2.04)
  const [left, bottom, right, top] = [-1.4, -.2, 1.4, .98]
  const face = label(1120, 472, ctx => {
    const y = (m: number) => (top - m) * 400
    ctx.fillStyle = '#1d211f'
    ctx.fillRect(0, 0, 1120, 472)
    ctx.fillStyle = '#8fd02e'
    for (let j = 0; j * 25 < 472; j++) for (let i = 0; i < 46; i++) {
      const cover = (j * 25 - y(.84)) / (y(.22) - y(.84))
      if (cover <= 0 || dice() < .12) continue
      ctx.beginPath()
      ctx.arc((i + (j % 2) * .5) * 25, j * 25, Math.sqrt(Math.min(1, cover)) * 18, 0, Math.PI * 2)
      ctx.fill()
    }
    stain(ctx, dice, 1120, 472, 2600)
    // Rust runs down from the edge of the opening.
    for (let i = 0; i < 70; i++) {
      const x = dice() * 1120, h = 60 + dice() * 330, run = ctx.createLinearGradient(0, 0, 0, h)
      run.addColorStop(0, '#6b3a22b8')
      run.addColorStop(1, '#6b3a2200')
      ctx.fillStyle = run
      ctx.fillRect(x, 0, 2 + dice() * 22, h)
    }
  })
  face.roughness = .8
  front.add(new Mesh(facePlate(edges.slice(0, low + 1), [left, bottom, right, top]), face))
  // The black strip above the glass, with an empty display and two lamps
  front.add(new Mesh(facePlate(edges.slice(high), [left, 2.04, right, 2.4]), seam))
  box(front, iron, 0, .965, -.06, 2.66, .06, .14)
  box(front, iron, 0, 2.05, -.05, 2.62, .05, .08)
  box(front, scale, 0, 2.2, .004, 1.14, .23, .02)
  box(front, seam, 0, 2.2, .012, 1.06, .17, .02)
  for (let j = 0; j < 4; j++) box(front, iron, 0, 2.14 + j * .04, .024, 1.05, .008, .006)
  for (const d of [-1, 1]) {
    box(front, steel, d * .92, 2.2, .006, .2, .15, .024)
    box(front, d > 0 ? chalk : iron, d * .92, 2.2, .016, .16, .11, .016, 0, 0, d > 0 ? 0 : .12)
    shards(front, dice, d * .67, 1.51, -.012, 1.32, 1.06, d > 0 ? .86 : .45)
    rod(front, iron, d * .746, .95, .02, d * .41, d > 0 ? 1.34 : 1.02, .05, .014)
    box(front, seam, d * .489, d > 0 ? 1.29 : 1.06, .055, .702, .03, .022, 0, 0, d > 0 ? .151 : -.073)
    rod(front, iron, d * .5, -.139, -.1, d * .4, -.546, -.2, .042)
  }
  // The skirt: one wing still bolted on, the other bent down
  const wing = [[.42, -.72], [.78, -.56], [1.28, -.56], [1.3, -.95], [1.22, -1.02], [.42, -1.02]]
  panel(front, scale, wing, -.16, .05, 'z')
  const bent = group(front, 0, -.03, -.16)
  bent.rotation.set(.12, -.1, .07)
  panel(bent, iron, [...wing].reverse().map(([x, y]) => [-x, y]), 0, .05, 'z')
  // Detached glazing gasket and a length of the windscreen heater loom.
  let last = [1.3, 1.99, .02]
  for (let i = 1; i <= 12; i++) {
    const t = i / 12
    const pt = [1.3 - .176 * Math.sin(t * 4.14), 1.99 - t * 1.123, .02 + .23 * t * t]
    rod(front, seam, last[0], last[1], last[2], pt[0], pt[1], pt[2], .015, 6)
    last = pt
  }
  for (const [x, y] of [[-.9, 2.18], [-.97, 2.15]]) {
    rod(front, scale, x, y, .02, x + .052, y - .11, .12, .009, 5)
    rod(front, seam, x + .052, y - .11, .12, x + .061, y - .412, .08, .009, 5)
  }
  box(front, iron, 0, -.4, -.1, .42, .34, .5)
  box(front, scale, 0, -.42, .2, .4, .36, .1, .034, 0, -.102)
  box(front, seam, 0, -.4, .26, .24, .22, .08)
  // Through the broken windshield: a desk, a seat and the cab partition.
  box(front, iron, 0, .86, -.42, 2.5, .116, .646)
  box(front, seam, .43, .98, -.5, 1.283, .16, .289, -.263)
  for (let j = 0; j < 4; j++) {
    rod(front, steel, .086 + .202 * j, 1.03, -.56, .086 + .202 * j, 1.1, -.57, .055, 10)
  }
  rod(front, scale, .55, 0, -1.25, .55, .66, -1.25, .062)
  slab(front, seat, .55, .638, -1.25, .571, .157, .527, .057)
  slab(front, seat, .55, 1.022, -1.5, .507, .773, .153, .059, -.256)
  for (const d of [-1, 1]) {
    plate(front, dice, d * .881, .569, -2.27, .982, 1.123, .53)
    box(front, iron, d * .415, 1.09, -2.27, .084, 2.18, .084)
  }
}

function vestibule(g: Group, dice: Dice, d: number) {
  const end = group(g, 0, 0, 9.682 * d)
  for (const s of [-1, 1]) {
    plate(end, dice, s * .951, 1.171, 0, .913, 2.321, .72)
    box(end, iron, s * .508, 1.102, 0, .123, 2.21, .119)
    for (let j = 0; j < 3; j++) {
      box(end, seam, s * .628, 1.09, (.072 + j * .094) * d, .098, 2.239, .051)
    }
  }
  box(end, iron, 0, 2.217, 0, 1.281, .171, .166)
  box(end, scale, 0, -.143, 0, .565, .312, .688)
}

export function wreck(root: Group) {
  const dice = random(217033)
  const train = group(root, -trackX, 0, wreckFront - 9.7)
  sunken.push({x: -trackX, z: wreckFront - 29.7, w: 1.56, d: 30.6, height: 2.5})
  for (let car = 0; car < 3; car++) {
    const g = group(train, 0, -.06 * car, -20 * car)
    g.rotation.z = [0, -.017, .042][car]
    underframe(g, dice, car)
    roof(g, dice, car)
    sides(g, dice, car)
    if (car === 0) cab(g, dice)
    else vestibule(g, dice, 1)
    if (car !== 2) vestibule(g, dice, -1)
    // Dislodged trim, chips of oxidised metal and the remains of padding.
    for (let j = 0; j < 166; j++) {
      const x = (dice() - .5) * 2.586, z = (dice() - .5) * 18.4
      const piece = j % 4 === 0 ? chalk : j % 3 ? rust : iron
      box(g, piece, x, dice() * .04, z, .027 + dice() ** 3 * .21, .024, .082 + dice() ** 4 * .41,
        .016, dice() * Math.PI, dice() * .123)
    }
  }
}
