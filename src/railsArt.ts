import { DoubleSide, Mesh, PlaneGeometry } from 'three'
import type { Material, Object3D } from 'three'
import { label, random } from './parts'
import { lines } from './stationArt'

type Ink = CanvasRenderingContext2D

function print(ctx: Ink, str: string, px: number, x: number, y: number, color = '#202528') {
  ctx.font = 'bold ' + px + 'px Arial, "Yu Gothic", Meiryo, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = color
  ctx.fillText(str, x, y)
}

// Enamelled sheet stays clean. Only dust near the floor, faint runs below the
// cover and a few scuffs from luggage break up the surface.
function weather(ctx: Ink, w: number, h: number, seed: number) {
  const dice = random(seed)
  const grime = ctx.createLinearGradient(0, 0, 0, h)
  grime.addColorStop(0, 'rgba(48,40,30,.1)')
  grime.addColorStop(.03, 'rgba(60,54,40,0)')
  grime.addColorStop(.82, 'rgba(60,54,40,0)')
  grime.addColorStop(1, 'rgba(52,44,34,.27)')
  ctx.fillStyle = grime
  ctx.fillRect(0, 0, w, h)
  for (let i = 0; i < 26; i++) {
    const x = dice() * w, d = 1 + dice() ** 3 * 9
    const run = ctx.createLinearGradient(0, 0, 0, h * (.1 + .7 * dice() ** 2))
    run.addColorStop(0, 'rgba(82,70,52,' + (.02 + dice() ** 2 * .06) + ')')
    run.addColorStop(1, 'rgba(82,70,52,0)')
    ctx.fillStyle = run
    ctx.fillRect(x, 0, d, h)
  }
  for (let i = 0; i < w * h / 160; i++) {
    ctx.fillStyle = i % 3 ? '#2e261d14' : '#fffdf51c'
    ctx.fillRect(dice() * w, h * (1 - dice() ** 2.4), dice() * 1.8, dice() * 1.8)
  }
  for (let i = 0; i < 16; i++) {
    const x = dice() * w, y = h * (1 - .6 * dice() ** 2)
    ctx.strokeStyle = i % 3 ? '#1d18141c' : '#ffffff40'
    ctx.lineWidth = .4 + dice()
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + (dice() - .5) * 90, y + (dice() - .5) * 14)
    ctx.stroke()
  }
}

// Red ring with a figure leaning, reaching over or running
function forbidden(ctx: Ink, x: number, y: number, r: number, pose: number) {
  ctx.fillStyle = '#fbfbf8'
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fill()
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate([.36, .08, -.2][pose])
  ctx.strokeStyle = ctx.fillStyle = '#22262a'
  ctx.lineCap = 'round'
  ctx.lineWidth = r * .21
  ctx.beginPath()
  ctx.arc(0, -r * .52, r * .15, 0, Math.PI * 2)
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(0, -r * .24)
  ctx.lineTo(0, r * .16)
  ctx.lineTo(-r * (pose === 2 ? .3 : .1), r * .56)
  ctx.moveTo(0, r * .16)
  ctx.lineTo(r * (pose === 2 ? .3 : .12), r * .56)
  ctx.moveTo(0, -r * .2)
  ctx.lineTo(r * .36, -r * (pose === 1 ? .36 : .02))
  ctx.stroke()
  ctx.restore()
  ctx.strokeStyle = '#d3122f'
  ctx.lineWidth = r * .17
  ctx.beginPath()
  ctx.arc(x, y, r * .9, 0, Math.PI * 2)
  ctx.moveTo(x - r * .62, y - r * .62)
  ctx.lineTo(x + r * .62, y + r * .62)
  ctx.stroke()
}

export function doorArt() {
  const glass = label(512, 512, ctx => {
    ctx.fillStyle = 'rgba(122,158,156,.085)'
    ctx.fillRect(0, 0, 512, 512)
    print(ctx, 'TEMPERED   JIS   R3206', 7, 58, 500, '#9daba9cf')
    const dice = random(56)
    for (let i = 0; i < 1500; i++) {
      ctx.fillStyle = '#d9d6c826'
      ctx.fillRect(dice() * 512, 512 * (1 - dice() ** 3), dice() * 2, dice() * 2)
    }
  })
  glass.transparent = true
  glass.depthWrite = false
  glass.side = DoubleSide
  glass.forceSinglePass = true
  glass.roughness = .13
  glass.metalness = .2

  const notice = label(768, 200, ctx => {
    ctx.fillStyle = '#f1f1ec'
    ctx.fillRect(0, 0, 768, 200)
    ctx.fillStyle = '#fac500'
    ctx.beginPath()
    ctx.moveTo(98, 22)
    ctx.lineTo(182, 170)
    ctx.lineTo(14, 170)
    ctx.fill()
    print(ctx, '!', 104, 98, 121, '#1f2426')
    print(ctx, 'ものを置かないでください', 43, 476, 66)
    print(ctx, 'Do not place items on the doors.', 30, 474, 134)
    weather(ctx, 768, 200, 82)
  })

  const boards = label(1024, 3168, ctx => {
    for (let i = 0; i < 44; i++) {
      const car = Math.floor(i / 4) + 1
      ctx.save()
      ctx.translate(i % 4 * 256, Math.floor(i / 4) * 288)
      ctx.fillStyle = '#f0f1ed'
      ctx.fillRect(0, 0, 256, 288)
      ctx.fillStyle = '#3a3637'
      ctx.fillRect(0, 0, 256, 172)
      print(ctx, String(car), car > 9 ? 76 : 92, car > 9 ? 42 : 38, 72, '#fff')
      print(ctx, '号車', 26, car > 9 ? 106 : 92, 90, '#fff')
      print(ctx, String(i % 4 + 1), 82, 146, 75, '#fff')
      print(ctx, '番ドア', 23, 209, 90, '#fff')
      print(ctx, 'Car ' + car + '   Door ' + (i % 4 + 1), 23, 128, 145, '#d9d9d5')
      ctx.fillStyle = '#fac500'
      ctx.beginPath()
      ctx.moveTo(34, 186)
      ctx.lineTo(61, 234)
      ctx.lineTo(7, 234)
      ctx.fill()
      print(ctx, '!', 34, 34, 219, '#1f2426')
      for (let k = 0; k < 3; k++) forbidden(ctx, 94 + k * 62, 211, 26, k)
      print(ctx, 'もたれない・乗り出さない・駆け込まない', 12, 128, 253, '#33373a')
      print(ctx, 'Keep clear of the doors', 14, 128, 273, '#33373a')
      ctx.restore()
    }
  })

  const sill = label(1024, 160, ctx => {
    ctx.fillStyle = '#c9ccc8'
    ctx.fillRect(0, 0, 1024, 160)
    for (let y = 0; y < 5; y++) for (let x = 0; x < 13; x++) {
      ctx.fillStyle = '#34383a'
      ctx.fillRect(x * 80 - (y % 2) * 26 + 8, 12 + y * 30, 62, 13)
    }
    weather(ctx, 1024, 160, 17)
  })
  sill.roughness = .6
  return { glass, notice, boards, sill }
}

// Fronts of the casings, narrow ones beside the doors and wide ones between.
export function casingArt(body: string) {
  const sheet = (w: number, seed: number, wide: boolean) => {
    const art = label(w, 352, ctx => {
      ctx.fillStyle = body
      ctx.fillRect(0, 0, w, 352)
      if (wide) {
        ctx.strokeStyle = '#3b3e3f9c'
        ctx.lineWidth = 1.4
        ctx.strokeRect(w * .74, 176, 47, 44)
      }
      weather(ctx, w, 352, seed)
    })
    art.roughness = .38
    art.metalness = .1
    return art
  }
  return {
    panels: [24, 4612].map(seed => sheet(256, seed, false)),
    wide: [573, 931].map(seed => sheet(480, seed, true)),
  }
}

// Stations of the loop, unrolled into two rows
export function routeArt() {
  const stations = ('東京,有楽町,新橋,浜松町,田町,高輪ゲートウェイ,品川,大崎,五反田,目黒,恵比寿,渋谷,原宿,代々木,新宿,' +
    '新大久保,高田馬場,目白,池袋,大塚,巣鴨,駒込,田端,西日暮里,日暮里,鶯谷,上野,御徒町,秋葉原,神田').split(',')
  const { color } = lines.yamanote
  return label(912, 640, ctx => {
    ctx.fillStyle = '#f4f5f0'
    ctx.fillRect(0, 0, 912, 640)
    ctx.fillStyle = '#3a3637'
    ctx.fillRect(0, 0, 912, 92)
    print(ctx, '山手線停車駅のご案内', 43, 268, 38, '#fff')
    print(ctx, 'Yamanote Line stations', 21, 268, 75, '#d9d9d5')
    ctx.strokeStyle = color
    ctx.lineWidth = 38
    ctx.lineJoin = 'round'
    ctx.strokeRect(34, 330, 844, 252)
    stations.forEach((name, i) => {
      const upper = i < 15
      const x = 57 + (upper ? i : 29 - i) * 57, y = upper ? 330 : 582
      const here = name === '秋葉原'
      ctx.fillStyle = here ? '#d3122f' : '#fff'
      ctx.beginPath()
      ctx.arc(x, y, here ? 16 : 11, 0, Math.PI * 2)
      ctx.fill()
      const size = name.length > 5 ? 22 : 30
      ;[...name].forEach((c, k) => print(ctx, c === 'ー' ? '｜' : c, size, x,
        y - 34 - (name.length - 1 - k) * (size + 2), here ? '#d3122f' : '#202528'))
    })
  })
}

// Each panel on the front of the equipment faces local +z.
export function face(g: Object3D, material: Material, x: number, y: number, z: number,
  w: number, h: number, cell?: number, cols = 3, rows = 7) {
  const geo = new PlaneGeometry(w, h)
  if (cell !== undefined) {
    const uv = geo.attributes.uv
    for (let i = 0; i < uv.count; i++) {
      const u = (cell % cols + .003 + uv.getX(i) * .994) / cols
      const v = (rows - 1 - Math.floor(cell / cols) + .006 + uv.getY(i) * .988) / rows
      uv.setXY(i, u, v)
    }
  }
  const m = new Mesh(geo, material)
  m.position.set(x, y, z)
  g.add(m)
  return m
}
