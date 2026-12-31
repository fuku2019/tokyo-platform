import { Group, Mesh, MeshStandardMaterial, BoxGeometry, PlaneGeometry } from 'three'
import { box, rod, paint, label, random } from './parts'
import { cityAtlas, texture, walls } from './cityAtlas'
import { storeSigns, visionScreen } from './cityScreens'
import { streets } from './cityStreet'
import { midline, sobu, start } from './layout'
import { buildOverpass } from './overpass'
import { yieldPage } from './startup'

const ground = -7.5
const halfTurn = Math.PI * .5

// A whole building per box beyond the first two blocks. This keeps the
// disappearing silhouettes dense without submitting thousands of tiny panes.
function highRise(rand: () => number, style: number) {
  const c = document.createElement('canvas')
  c.width = 768
  c.height = 1024
  const ctx = c.getContext('2d')!
  ctx.fillStyle = walls[style]
  ctx.fillRect(0, 0, c.width, c.height)
  const cols = style === 6 ? 12 : 6
  const spacing = c.width / cols
  const inset = style === 4 ? 22 : style === 6 ? 2 : 12
  for (let i = 0; i < 12; i++) {
    const y = Math.floor(i * 1024 / 12)
    for (let j = 0; j < cols; j++) {
      const x = j * spacing
      const tone = 44 + rand() * 78
      ctx.fillStyle = rand() < .06 ? '#ce9e62' : `rgb(${tone},${tone + 12},${tone + 17})`
      ctx.fillRect(x + inset, y + 8, spacing - 2 * inset, 59)
      ctx.fillStyle = '#121f239b'
      ctx.fillRect(x + inset, y + 8, spacing - 2 * inset, 6)
      ctx.fillStyle = '#ccccbe'
      ctx.fillRect(x + spacing / 2 - 2, y + 8, 3, 59)
    }
    ctx.fillStyle = '#0b0d1055'
    ctx.fillRect(0, y, 768, style === 4 ? 20 : 5)
    ctx.fillStyle = '#f0efdb'
    ctx.fillRect(0, y - 5, 768, 4)
  }
  return new MeshStandardMaterial({ map: texture(ctx), roughness: .48, metalness: .24 })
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
  const prism = new BoxGeometry()
  const towers = [1, 4, 5, 6].map(style => highRise(rand, style))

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

  let boardNumber = 0
  function building(side: number, x: number, z: number, w: number, floors: number, detailed: boolean,
    landmark?: {style: number, story: number, depth: number}) {
    const g = new Group()
    scene.add(g)
    g.position.set(side * x, ground, z)
    g.rotation.y = -side * halfTurn
    const style = landmark?.style ?? sample(walls.length)
    const office = [1, 3, 6].includes(style)
    const story = landmark?.story ?? (office ? range(3.2, 3.48) : range(2.84, 3.14))
    const h = floors * story
    const d = landmark?.depth ?? range(8, 13)
    const bays = Math.max(2, Math.round(w / range(2.45, 3.46)))
    const across = Math.round(d / 3.43)
    // Flats are rare in the blocks facing the station.
    const terrace = !landmark && !office && rand() < (detailed ? .16 : .72)
    const shop = !landmark && !terrace && rand() < .94
    // The atlas already contains the wall around each window. Use those
    // panels as the building envelope, with a blind panel closing the rear.
    // A second wall behind the glazing consumes the same depth values at range.
    facade(g, style * 8 + 7, 0, h / 2, -d, w, h, Math.PI)
    box(g, roof, 0, h + .045, -.5 * d, w + .45, .21, d + .38)
    if (detailed) {
      box(g, wall[style], 0, h + .33, .02, w + .1, .54, .17)
      box(g, metal, 0, h + .59, .02, w + .17, .079, .22)
      if (rand() < .91) equipment(g, w, d, h, style)
      rod(g, metal, -.48 * w, .14, .11, -.48 * w, h + .37, .11, .078)
      rod(g, silver, .478 * w, .14, .1, .478 * w, h + .4, .1, .05)
      if (office) {
        for (let col = 0; col <= bays; col++) {
          const cx = w * (col / bays - .5)
          box(g, style === 6 ? silver : wall[style], cx, h / 2, .094, .153, h + .12, .32)
        }
      }
    } else {
      box(g, roof, .21 * w, h + .98, -.61 * d, .37 * w, 1.96, 4)
    }
    // Air conditioners make way for the boards of the tenants.
    const units: { x: number, y: number, parts: Mesh[] }[] = []
    const clear = (x: number, y: number, w: number) => {
      for (const unit of units) {
        if (Math.abs(unit.x - x) < w / 2 + .5 && Math.abs(unit.y - y) < w / 8 + .4) g.remove(...unit.parts)
      }
    }
    for (let floor = 0; floor < floors; floor++) {
      const y = story * floor
      const cy = y + story / 2
      for (let col = 0; col < bays; col++) {
        const cx = w * ((col + .5) / bays - .5)
        const variant = !office && rand() < .12 ? 5 : sample(5)
        facade(g, style * 8 + variant, cx, cy, 0, w / bays, story)
        if (detailed && !terrace && floor > 0 && !office && rand() < .27) {
          const ax = cx + w / bays * .2
          units.push({ x: ax, y: y + .39, parts: [
            box(g, buff, ax, y + .39, .21, .83, .58, .41),
            box(g, fan, ax, y + .39, .421, .78, .54, .02),
            rod(g, buff, ax + .4, y + .36, .22, ax + .62, y + 1.55, .08, .047),
          ] })
        }
      }
      for (const edge of [-1, 1]) {
        for (let i = 0; i < across; i++) {
          const variant = office || i === 0 ? sample(5) : (i % 2 === 0 ? 6 : 7)
          facade(g, style * 8 + variant, edge * w / 2, cy, -d * (i + .5) / across,
            d / across, story, edge * halfTurn)
        }
      }
      if (detailed) {
        if (terrace && floor > 0) balcony(g, w, bays, y, story, style)
        else {
          box(g, style === 4 ? wall[4] : roof, 0, y + .17, .12, w + .2, .25, .31)
          box(g, silver, 0, y + story - .38, .11, w + .12, .08, .28)
        }
      }
    }
    if (detailed && shop) {
      const index = boardNumber++ % 12
      const roofBoard = h < 14 && rand() < .62
      if ((roofBoard && !(side > 0 && z < start.z - 18 && z > start.z - 55)) || (side > 0 && z > start.z - 30 && z < start.z - 22)) {
        billboard(g, w, h, index)
      } else {
        // The projecting sign takes up one end of the front.
        const width = Math.min(w - 1.1, 6)
        const y = Math.min((3 + index % 2) * story, h - 1.04)
        clear(0, y, width)
        box(g, metal, 0, y, .46, width + .1, width * .25 + .1, .28)
        sign(g, index, 0, y, .612, width, width * .25)
      }
      const direction = rand() < .5 ? 1 : -1
      const tip = direction * (w * .5 - .23)
      const anchor = Math.min(h - 1.05, 8.5 + .41 * (index % 4))
      for (const delta of [-1.7, 1.7]) box(g, metal, tip, anchor + delta, .23, .11, .1, .56)
      box(g, metal, tip, anchor, .82, .28, 4.67, 1.14)
      for (const face of [1, -1]) {
        projectingSign(g, index, tip + face * .149, anchor, .82, 1.08, 4.52, face * halfTurn)
      }
      // One tenant per storey, each with its own board over the windows.
      const main = Math.min((3 + index % 2) * story, h - 1.04)
      for (let floor = 1; floor < floors; floor++) {
        const y = floor * story + .13
        if (rand() < .42 || (!roofBoard && Math.abs(y - main) < 1.5)) continue
        const width = Math.min(w - 1.5, range(2.6, 4.2))
        const cx = -direction * (w - width - .5) / 2
        clear(cx, y, width)
        box(g, metal, cx, y, .37, width + .08, width * .25 + .08, .2)
        sign(g, sample(12), cx, y, .478, width, width * .25)
      }
    }
    return {g, h}
  }

  for (const side of [1, -1]) {
    await yieldPage()
    // North plaza and the low-rise blocks west of it leave a view of the
    // setting sun along the track. Tallest buildings line the south street.
    for (let row = 0; row < 2; row++) {
      let z = -139
      while (z < 129) {
        const w = row ? range(10, 18) : side > 0 ? range(5.2, 10.6) : range(8, 15)
        // Leave room for the plaza, the big store and the line overhead.
        const plaza = !row && (side > 0 ? z < start.z - 4.3 && z + w > start.z - 24.3 : z < 74 && z + w > 25)
        const crossing = z < sobu.z + 14 && z + w > sobu.z - 21
        if (!plaza && !crossing) {
          const x = (side > 0 ? 19 : 34.6) + range(.2, 3.6) + row * 23
          const northRise = side > 0 && z < 6 && z > -122
          const floors = northRise ? (row ? 5 + sample(3) : 4 + sample(2))
            : (row ? 7 + sample(6) : 5 + sample(4))
          building(side, x, z + w / 2, w, floors, !row && Math.abs(z) < 85)
        }
        z += w + (rand() < .31 ? range(5.35, 9.62) : range(.36, 1.65))
      }
    }
    for (let row = 0; row < 3; row++) {
      for (let z = -196; z < 196; z += range(18, 27)) {
        const x = (side > 0 ? 76 : 93) + row * 38 + range(0, 9)
        if (Math.abs(z - sobu.z) < 15) continue
        const h = side > 0 ? range(12, .397 * x) : range(17, 46 + 13 * row)
        const tower = new Mesh(prism, towers[sample(towers.length)])
        tower.position.set(side * x, ground + h / 2, z)
        tower.scale.set(range(14, 24), h, range(11, 17))
        scene.add(tower)
        box(scene, roof, side * (x + 3), h + ground + 2, z + 1, 7.3, 4, 9)
      }
    }
  }
  for (const end of [-1, 1]) {
    for (let i = -3; i <= 3; i++) {
      const h = range(18, 46)
      const tower = new Mesh(prism, towers[sample(towers.length)])
      tower.position.set(midline + i * 18, ground + h / 2, end * range(201, 246))
      tower.scale.set(range(12, 16), h, range(11, 19))
      scene.add(tower)
    }
  }
  // The square outside the Electric Town exit, with a screen above the
  // crossing and a glass tower behind. Heights stay below the evening sun.
  const face = (g: Group, mat: MeshStandardMaterial, x: number, y: number, w: number, h: number, z = .62) => {
    box(g, metal, x, y, z - .19, w + .3, h + .3, .34)
    const m = new Mesh(new PlaneGeometry(w, h), mat)
    m.position.set(x, y, z)
    g.add(m)
  }
  const hall = building(1, 33, start.z - 14.3, 17.5, 5, true, {style: 6, story: 3.5, depth: 12})
  face(hall.g, visionScreen(), -1.6, hall.h - 5.2, 11.2, 6.3)
  for (const [i, index] of [0, 9, 10, 11].entries()) {
    box(hall.g, metal, 6.6, 5.2 + i * 1.9, .42, 3.7, 1.5, .24)
    sign(hall.g, index, 6.6, 5.2 + i * 1.9, .56, 3.6, .9)
  }
  const store = building(-1, 37, 49.8, 46, 8, true, {style: 3, story: 4, depth: 22})
  const [banner, column] = storeSigns()
  face(store.g, banner, -4, store.h - 4.6, 27, 6.75, .7)
  face(store.g, column, 18.6, store.h * .53, 4.4, 17.6, .7)
  for (const [i, index] of [4, 10, 0, 2, 9].entries()) {
    box(store.g, metal, -18 + i * 7.1, 8.3, .42, 6.2, 1.7, .26)
    sign(store.g, index, -18 + i * 7.1, 8.3, .57, 6, 1.5)
  }
  for (const [x, z, w, d, h] of [[69, 41, 27, 24, 78], [66, 74, 22, 25, 61]]) {
    const tower = new Mesh(prism, towers[3])
    tower.position.set(x, ground + h / 2, z)
    tower.scale.set(w, h, d)
    scene.add(tower)
    box(scene, silver, x, ground + h + .8, z, w + .4, 1.6, d + .4)
    box(scene, roof, x + 2, ground + h + 3, z, w * .6, 4, d * .5)
  }
  await yieldPage()
  streets(scene, random(2966))
  await buildOverpass(scene)
}
