import { BufferGeometry, Float32BufferAttribute, Group, Mesh, MeshStandardMaterial, PlaneGeometry } from 'three'
import { box, rod, paint, label, random } from './parts'
import { cityAtlas, texture, walls } from './cityAtlas'
import { lots, type Lot } from './cityPlan'
import { buildMainLines } from './cityRails'
import { midline } from './layout'
import { storeSigns, visionScreen } from './cityScreens'
import { streets } from './cityStreet'
import { buildOverpass } from './overpass'
import { yieldPage } from './startup'

const ground = -7.5
const halfTurn = Math.PI * .5

// Facades seen from some way off are printed, twelve storeys to a sheet.
const looks = {
  glass: {wall: '#7f979a', bays: 8, pane: [1, 4, 79], tint: [58, 92, 98], light: '#a9c3c2', rib: '#c9d3cf'},
  grid: {wall: '#c3c1b7', bays: 6, pane: [13, 20, 46], tint: [52, 66, 74], light: '#d9d7cb', rib: ''},
  ribbon: {wall: '#d8d4c8', bays: 6, pane: [0, 26, 36], tint: [38, 46, 52], light: '#e4e1d6', rib: '#55595a'},
  metal: {wall: '#b3b5b4', bays: 16, pane: [3, 0, 0], tint: [60, 64, 66], light: '#c8cac8', rib: '#8b8e8e'},
  tile: {wall: '#c8b89f', bays: 5, pane: [26, 22, 42], tint: [60, 66, 66], light: '#d8cbb4', rib: ''},
  brown: {wall: '#8f5f42', bays: 5, pane: [15, 18, 48], tint: [44, 42, 42], light: '#c9b79a', rib: ''},
}
type Look = keyof typeof looks
const sheet = {width: 512, height: 1024, floors: 12}

function print(rand: () => number, look: Look) {
  const {wall, bays, pane: [inset, top, height], tint, light, rib} = looks[look]
  const c = document.createElement('canvas')
  c.width = sheet.width
  c.height = sheet.height
  const ctx = c.getContext('2d')!
  const fill = (color: string, x: number, y: number, w: number, h: number) => {
    ctx.fillStyle = color
    ctx.fillRect(x, y, w, h)
  }
  fill(wall, 0, 0, c.width, c.height)
  const span = c.width / bays
  for (let i = 0; i < sheet.floors; i++) {
    const y = Math.round(i * c.height / sheet.floors)
    for (let j = 0; j < bays && height; j++) {
      const x = j * span, width = span - 2 * inset
      const tone = .74 + rand() * .5
      const lit = rand() < .05
      fill(lit ? '#d0a468' : `rgb(${tint.map(v => Math.round(v * tone)).join()})`, x + inset, y + top, width, height)
      // The sky in the upper part of the glass and blinds behind it
      fill('#cfe0e42b', x + inset, y + top, width, height * (.25 + rand() * .3))
      if (!lit && rand() < .3) fill('#e6e1d04a', x + inset, y + top, width, height * rand() * .7)
      if (look !== 'glass') {
        fill('#14181b90', x + inset, y + top, width, 3)
        fill(light, x + inset - 1, y + top + height, width + 2, 2)
        if (look !== 'ribbon') fill(wall, x + span / 2 - 1, y + top, 2, height)
      }
    }
    if (look === 'glass') fill('#4a6063', 0, y, c.width, 3)
    fill('#00000024', 0, y, c.width, 2)
    fill(light, 0, y + 2, c.width, 1)
  }
  if (rib) for (let j = 0; j < bays; j++) {
    fill(rib, j * span, 0, look === 'metal' ? 7 : 2, c.height)
    if (look === 'metal') fill('#ffffff40', j * span + 9, 0, 6, c.height)
  }
  return new MeshStandardMaterial({
    map: texture(ctx), roughness: look === 'glass' ? .24 : look === 'metal' ? .42 : .72, metalness: look === 'glass' || look === 'metal' ? .36 : .06,
  })
}

// One wall of any size out of pieces of a sheet, with whole bays and storeys
// counted from the roof down.
function printed(parent: Group, mat: MeshStandardMaterial, look: Look, x: number, top: number, z: number,
  width: number, height: number, story: number, angle: number) {
  const perSheet = looks[look].bays
  const bay = look === 'metal' ? 1.5 : look === 'glass' ? 2 : 3.3
  const bays = Math.max(1, Math.round(width / bay)), floors = height / story
  const position: number[] = [], uv: number[] = [], index: number[] = []
  for (let i = 0; i < bays; i += perSheet) for (let j = 0; j < floors; j += sheet.floors) {
    const u = Math.min(1, (bays - i) / perSheet), v = Math.min(1, (floors - j) / sheet.floors)
    const x0 = (i / bays - .5) * width, x1 = x0 + u * perSheet / bays * width
    const y0 = -j * story, y1 = y0 - v * sheet.floors * story
    const n = position.length / 3
    position.push(x0, y0, 0, x1, y0, 0, x0, y1, 0, x1, y1, 0)
    uv.push(0, 1, u, 1, 0, 1 - v, u, 1 - v)
    index.push(n, n + 2, n + 1, n + 2, n + 3, n + 1)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(position, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  const mesh = new Mesh(geometry, mat)
  mesh.position.set(x, top, z)
  mesh.rotation.y = angle
  parent.add(mesh)
}

// How the best-known neighbours look: a print for those further away, and a
// row of the atlas for the ones beside the station.
const known: Record<string, {look: Look, style: number, story?: number, shop?: boolean, blind?: number}> = {
  hotel: {look: 'grid', style: 5, story: 3.4}, lift: {look: 'glass', style: 6, story: 3.8}, atre: {look: 'tile', style: 3, story: 4, blind: .7},
  e9e111: {look: 'glass', style: 6, story: 4.4}, hobby: {look: 'ribbon', style: 3, story: 4.1}, arcade: {look: 'ribbon', style: 1, shop: true},
  plaza: {look: 'glass', style: 6, story: 4.2}, daibiru: {look: 'glass', style: 6, story: 4.5}, udx: {look: 'glass', style: 6, story: 4.5},
  camera: {look: 'metal', style: 1, story: 5}, hankyu: {look: 'grid', style: 1, story: 3.4}, centre: {look: 'grid', style: 1, story: 4.3},
  beside: {look: 'grid', style: 1, story: 3.9}, tower: {look: 'glass', style: 6, story: 4.3}, motor: {look: 'grid', style: 3, story: 4.2},
  abe: {look: 'brown', style: 4},
}

function airConGrille() {
  return label(240, 164, c => {
    c.fillStyle = '#bcbaaf'
    c.fillRect(0, 0, 240, 164)
    c.fillStyle = '#464742'
    c.beginPath()
    c.arc(86, 82, 76, 0, Math.PI * 2)
    c.fill()
    c.strokeStyle = '#adaea3'
    c.lineWidth = 2
    for (let i = 8; i < 80; i += 6) {
      c.beginPath()
      c.arc(86, 82, i, 0, 2 * Math.PI)
      c.stroke()
    }
    c.fillStyle = '#727573'
    c.fillRect(174, 0, 2, 164)
    c.fillStyle = '#467793'
    c.fillRect(190, 20, 40, 8)
    c.fillStyle = '#efe6cf'
    c.fillRect(190, 34, 40, 22)
  })
}

export async function buildCity(scene: Group) {
  const rand = random(8715)
  const range = (a: number, b: number) => a + (b - a) * rand()
  const sample = (n: number) => Math.floor(rand() * n)
  const { facade, sign, projectingSign } = cityAtlas(random(322))
  const metal = paint(0x696966, .48, .6)
  const buff = paint(0xd2cfc0, .7, .21)
  const shade = paint(0x47423d, .82)
  const silver = paint(0xb8b8b0, .35, .67)
  const roof = paint(0x8c9190, .73, .15)
  const glass = paint(0x41505b, .3, .42)
  const railing = paint(0x555758, .47, .47)
  const wall = walls.map(tint => paint(tint, .85, .04))
  const fan = airConGrille()
  const plane = new PlaneGeometry()
  const prints = Object.fromEntries((Object.keys(looks) as Look[]).map(look => [look, print(rand, look)])) as Record<Look, MeshStandardMaterial>

  function billboard(g: Group, w: number, h: number, index: number) {
    const width = Math.min(9, w * .92)
    const height = width * .25
    for (const k of [-.43, 0, .43]) {
      const x = k * width
      box(g, metal, x, h + height * .5 + .42, -.6, .095, height + .92, .11)
      rod(g, metal, x, h + height + .68, -.6, x, h, -2.4, .048, 4)
      rod(g, railing, x, h + height + .79, -.56, x, h + height + 1.14, .12, .032, 5)
      box(g, shade, x, h + height + 1.07, .16, .44, .1, .18, -.35)
    }
    box(g, metal, 0, h + height * .5 + .78, -.46, width + .09, height + .09, .2)
    sign(g, index, 0, h + height * .5 + .78, -.349, width, height)
  }

  function equipment(g: Group, w: number, d: number, h: number, style: number) {
    const x = (rand() < .5 ? 1 : -1) * w * .24
    if (rand() < .72) {
      const top = range(1.85, 2.65)
      box(g, wall[style], x, h + top / 2, -.62 * d, w * .32, top, 3.25)
      box(g, roof, x, h + top, -.62 * d, w * .32 + .22, .12, 3.46)
      box(g, metal, x, h + .93, -.62 * d + 1.67, .88, 1.86, .09)
      if (rand() < .44) {
        // Stack the water tank and its steel bands without intersecting shells.
        const base = h + top
        const z = -.62 * d
        let bottom = .2
        for (const t of [.25, 1.05, 1.85]) {
          rod(g, buff, x, base + bottom, z, x, base + t, z, .93, 12)
          bottom = t + .08
          rod(g, silver, x, base + t, z, x, base + bottom, z, .97, 12)
        }
        rod(g, buff, x, base + bottom, z, x, base + 2, z, .93, 12)
      }
    }
    if (rand() < .65) {
      rod(g, metal, -x, h, -d * .53, -x, h + 2.8, -d * .53, .04)
      for (const y of [h + 1.9, h + 2.5]) {
        const z = -.53 * d
        rod(g, metal, -x - .81, y, z, -x + .59, y, z, .026, 4)
        for (let i = 0; i < 6; i++) {
          rod(g, metal, -x - .75 + i * .24, y, z - .43, -x - .75 + i * .24, y, z + .43, .014, 4)
        }
      }
    }
    for (let i = 0; i < 3; i++) {
      box(g, roof, -x, h + .44, -1.6 - 1.15 * i, 1.5, .9, .88)
      box(g, shade, -x, h + .9, -1.6 - 1.15 * i, 1.32, .06, .71)
    }
  }

  function balcony(g: Group, w: number, bays: number, y: number, story: number, style: number) {
    // End the slab at the facade plane so its ends never cover the side walls.
    const depth = 1.155
    box(g, wall[style], 0, y + .05, depth / 2, w, .21, depth)
    box(g, style === 0 || style === 2 ? glass : wall[style], 0, y + .68, 1.105, w, .84, .115)
    box(g, silver, 0, y + 1.24, 1.1, w + .06, .06, .07)
    for (let k = 0; k <= bays; k++) {
      const x = (k / bays - .5) * w
      box(g, railing, x, y + .72, 1.165, .06, 1.09, .059)
      if (k === 0 || k === bays) {
        box(g, wall[style], x, y + story / 2, .54, .15, story, 1.14)
      } else {
        box(g, buff, x, y + story * .4, .56, .04, story * .77, .95)
      }
      if (k === bays || rand() > .26) continue
      // A clothes pole and towels peeking out above the balcony screen
      box(g, silver, x + 1.2, y + 1.79, .74, 1.82, .05, .05)
      for (let j = 0; j < 3; j++) {
        box(g, [buff, glass, wall[7]][sample(3)], x + .67 + .53 * j, y + 1.44, .77,
          .45, .74, .055, range(-.15, .15))
      }
    }
  }

  // A bare wall where nobody on the lower platforms can see it.
  function blank(g: Group, style: number, x: number, y: number, z: number, w: number, h: number, angle = 0) {
    const m = new Mesh(plane, wall[style])
    m.position.set(x, y, z)
    m.scale.set(w, h, 1)
    m.rotation.y = angle
    g.add(m)
  }

  // The same building may consist of several boxes. They share one look.
  const manner = new Map<string, {look: Look, style: number, shop: boolean, story?: number, blind?: number}>()
  function mannerOf(name: string) {
    if (!manner.has(name)) {
      const k = known[name]
      manner.set(name, k ? {...k, shop: !!k.shop} : {
        look: (['grid', 'tile', 'brown', 'ribbon', 'grid', 'tile'] as Look[])[sample(6)], style: sample(walls.length), shop: rand() < .8,
      })
    }
    return manner.get(name)!
  }
  const storey = (top: number, storeys: number, story?: number) =>
    story ?? (storeys && top / storeys > 2.7 && top / storeys < 5 ? top / storeys : 3.4)

  function distant([name, x, z, turn, w, d, base, top, low, sides, , storeys]: Lot) {
    const g = new Group()
    g.name = 'tower'
    g.position.set(x, ground, z)
    g.rotation.y = turn
    scene.add(g)
    const {look, style, story} = mannerOf(name)
    const h = top - base
    // Lift housings and plant rooms on the roof, and decks over the street
    if (base && h < 6.5 || !storeys && h < 10) {
      box(g, base ? wall[style] : roof, 0, base + h / 2, -d / 2, w, h, d)
      return g
    }
    const from = Math.min(low, top - 2), height = top - from
    const floor = storey(top, storeys, story)
    printed(g, prints[look], look, 0, top, 0, w, height, floor, 0)
    for (const [bit, side] of [[1, 1], [2, -1]]) {
      if (sides & bit) printed(g, prints[look], look, side * w / 2, top, -d / 2, d, height, floor, side * halfTurn)
      else blank(g, style, side * w / 2, (top + base) / 2, -d / 2, d, h, side * halfTurn)
    }
    if (sides & 4) printed(g, prints[look], look, 0, top, -d, w, height, floor, Math.PI)
    else blank(g, style, 0, (top + base) / 2, -d, w, h, Math.PI)
    for (const [cx, cz, cw, angle, seen] of [
      [0, 0, w, 0, 8], [w / 2, -d / 2, d, halfTurn, 1], [-w / 2, -d / 2, d, -halfTurn, 2], [0, -d, w, Math.PI, 4],
    ]) if ((sides | 8) & seen && from > base + .1) blank(g, style, cx, (base + from) / 2, cz, cw, from - base, angle)
    box(g, roof, 0, top - .35, -d / 2, w - .2, .1, d - .2)
    // An upper part may overhang the one below it.
    if (base) box(g, roof, 0, base + .07, -d / 2, w - .2, .1, d - .2)
    return g
  }

  let boardNumber = 0
  function building([name, x, z, turn, w, d, , top, low, sides, close, storeys]: Lot) {
    const g = new Group()
    g.name = 'building'
    scene.add(g)
    g.position.set(x, ground, z)
    g.rotation.y = turn
    const {style, story: usual, shop: sells, blind = 0} = mannerOf(name)
    // The parapet ends at the surveyed height.
    const h = top - .63
    const office = [1, 3, 6].includes(style)
    const floors = Math.max(1, Math.round(h / storey(h, storeys, usual)))
    const story = h / floors
    // Everything below this storey is out of sight.
    const first = Math.min(floors - 1, Math.max(0, Math.floor(low / story)))
    const bays = Math.max(1, Math.round(w / (style === 6 ? 3.5 : 3.05)))
    const across = Math.max(1, Math.round(d / 3.43))
    const deep = d > 6 && w > 5
    const shop = sells && deep && w < 24
    // The atlas already contains the wall around each window. Use those
    // panels as the building envelope, with a blind panel closing the rear.
    // A second wall behind the glazing consumes the same depth values at range.
    facade(g, style * 8 + 7, 0, h / 2, -d, w, h, Math.PI)
    box(g, roof, 0, h + .045, -.5 * d, w + .3, .21, d + .3)
    box(g, wall[style], 0, h + .33, .02, w + .1, .54, .17)
    box(g, metal, 0, h + .59, .02, w + .17, .079, .22)
    for (const [bit, side] of [[1, 1], [2, -1]]) if (sides & bit) {
      box(g, wall[style], side * (w / 2 + .02), h + .33, -d / 2, .17, .54, d)
      box(g, metal, side * (w / 2 + .02), h + .59, -d / 2, .22, .079, d)
    }
    if (deep && close < 2 && name !== 'atre') equipment(g, w, d, h, style)
    if (office && !blind) {
      for (let col = 0; col <= bays; col++) {
        const cx = w * (col / bays - .5), from = first * story
        box(g, style === 6 ? silver : wall[style], cx, (h + from) / 2 + .06, .094, .153, h - from + .12, .32)
      }
    } else {
      rod(g, metal, -.48 * w, first * story + .14, .11, -.48 * w, h + .37, .11, .078)
      rod(g, silver, .478 * w, first * story + .14, .1, .478 * w, h + .4, .1, .05)
    }
    // Air conditioners make way for the boards of the tenants.
    const units: { x: number, y: number, parts: Mesh[] }[] = []
    const clear = (x: number, y: number, w: number) => {
      for (const unit of units) {
        if (Math.abs(unit.x - x) < w / 2 + .5 && Math.abs(unit.y - y) < w / 8 + .4) g.remove(...unit.parts)
      }
    }
    // Flats show their balconies to the railway.
    const terrace = !office && !sells && !known[name]
    for (let floor = first; floor < floors; floor++) {
      const y = story * floor
      const cy = y + story / 2
      for (let col = 0; col < bays; col++) {
        const cx = w * ((col + .5) / bays - .5)
        const variant = floor < floors - 1 && rand() < blind ? 7 - sample(2) : !office && rand() < .12 ? 5 : sample(5)
        facade(g, style * 8 + variant, cx, cy, 0, w / bays, story)
        if (!terrace && floor > 0 && !office && name !== 'hotel' && rand() < .27) {
          const ax = cx + w / bays * .2
          units.push({ x: ax, y: y + .39, parts: [
            box(g, buff, ax, y + .39, .21, .83, .58, .41),
            box(g, fan, ax, y + .39, .421, .78, .54, .02),
            rod(g, buff, ax + .4, y + .36, .22, ax + .62, y + 1.55, .08, .047),
          ] })
        }
        if (sides & 4) facade(g, style * 8 + sample(5), cx, cy, -d - .012, w / bays, story, Math.PI)
      }
      for (const [bit, edge] of [[1, 1], [2, -1]]) {
        if (!(sides & bit)) continue
        for (let i = 0; i < across; i++) {
          const variant = office || i === 0 ? sample(5) : (i % 2 === 0 ? 6 : 7)
          facade(g, style * 8 + variant, edge * w / 2, cy, -d * (i + .5) / across,
            d / across, story, edge * halfTurn)
        }
      }
      if (terrace && floor > 0) balcony(g, w, bays, y, story, style)
      else {
        box(g, style === 4 ? wall[4] : roof, 0, y + .17, .12, w + .2, .25, .31)
        box(g, silver, 0, y + story - .38, .11, w + .12, .08, .28)
      }
    }
    const hidden = first * story
    if (hidden) blank(g, style, 0, hidden / 2, 0, w, hidden)
    for (const [bit, edge] of [[1, 1], [2, -1]]) {
      const top = sides & bit ? hidden : h
      if (top) blank(g, style, edge * w / 2, top / 2, -d / 2, d, top, edge * halfTurn)
    }
    if (shop) {
      const index = boardNumber++ % 12
      const width = Math.min(w - 1.1, 6)
      const main = h - 1.04 - (index % 2) * story
      if (main - width / 8 > low + .5) {
        clear(0, main, width)
        box(g, metal, 0, main, .46, width + .1, width * .25 + .1, .28)
        sign(g, index, 0, main, .612, width, width * .25)
      }
      const direction = rand() < .5 ? 1 : -1
      const tip = direction * (w * .5 - .23)
      const anchor = h - 2.9 - .41 * (index % 4)
      if (anchor - 2.4 > low) {
        for (const delta of [-1.7, 1.7]) box(g, metal, tip, anchor + delta, .23, .11, .1, .56)
        box(g, metal, tip, anchor, .82, .28, 4.67, 1.14)
        for (const face of [1, -1]) {
          projectingSign(g, index, tip + face * .149, anchor, .82, 1.08, 4.52, face * halfTurn)
        }
      }
      // One tenant per storey, each with its own board over the windows.
      for (let floor = first + 1; floor < floors; floor++) {
        const y = floor * story + .13
        if (rand() < .5 || Math.abs(y - main) < 1.5) continue
        const width = Math.min(w - 1.5, range(2.6, 4.2))
        const cx = -direction * (w - width - .5) / 2
        clear(cx, y, width)
        box(g, metal, cx, y, .37, width + .08, width * .25 + .08, .2)
        sign(g, sample(12), cx, y, .478, width, width * .25)
      }
    }
    return g
  }

  const face = (g: Group, mat: MeshStandardMaterial, x: number, y: number, w: number, h: number, z = .62) => {
    box(g, metal, x, y, z - .19, w + .3, h + .3, .34)
    const m = new Mesh(plane, mat)
    m.scale.set(w, h, 1)
    m.position.set(x, y, z)
    g.add(m)
  }
  const [banner, column] = storeSigns()
  // Each landmark carries its signs on the box that stands nearest to the line.
  const foremost = new Map<string, Lot>()
  for (const lot of lots) {
    const other = foremost.get(lot[0])
    if (lot[4] > 12 && !(other && Math.abs(other[1] - midline) < Math.abs(lot[1] - midline))) foremost.set(lot[0], lot)
  }
  for (const [i, lot] of lots.entries()) {
    if (i % 24 === 0) await yieldPage()
    const [name, , , , w, , , top, , , close] = lot
    const g = close ? building(lot) : distant(lot)
    if (foremost.get(name) !== lot) continue
    if (name === 'hobby') face(g, visionScreen(), 3, top - 8.5, 14.4, 8.1)
    if (name === 'camera') {
      face(g, banner, 0, top - 6, 30, 7.5)
      for (const s of [-1, 1]) face(g, column, s * 19.5, top - 23, 5, 20)
      for (const [j, index] of [4, 10, 0, 2, 9].entries()) {
        box(g, metal, -15 + j * 7.5, 15, .42, 6.9, 1.9, .26)
        sign(g, index, -15 + j * 7.5, 15, .57, 6.7, 1.68)
      }
    }
    if (name === 'plaza') billboard(g, w, top, 9)
    if (name === 'beside') for (const [j, index] of [6, 2].entries()) {
      box(g, metal, -9 + j * 18, top - 2.6, .42, 8.2, 2.2, .26)
      sign(g, index, -9 + j * 18, top - 2.6, .57, 8, 2)
    }
  }
  await yieldPage()
  streets(scene, random(2966))
  buildMainLines(scene)
  await yieldPage()
  await buildOverpass(scene)
}
