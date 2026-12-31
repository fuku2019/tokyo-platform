import { type Group, type Material } from 'three'
import { columnRows, columnX } from './canopy'
import { roofed, roofHeight, sobu, stairs, type Island, type Side, type Track } from './layout'
import { box, rod, slab, once, paint, label, signFaceDepth } from './parts'
import { columnSign } from './sobuArt'
import { badge, bound, group, lines, sheet, txt, rect, ink, white } from './stationArt'

const silver = paint(0xa9aeab, .41, .65)
const trim = paint(0x494d4e, .49, .46)
const seal = paint(0x191e1e, .47)
const frame = paint(0xe0ddd2, .44, .28)

const neighbours = {
  1: {ja: 'おかちまち', en: 'Okachimachi', offset: 1},
  [-1]: {ja: 'かんだ', en: 'Kanda', offset: -1},
} as Record<Side, {ja: string, en: string, offset: number}>

// The name board as seen from one side of the platform. North lies to the
// left for a viewer facing east and to the right for one facing west.
function stationName(track: Track, side: Side) {
  const enamel = label(1840, 572, c => {
    const {line, toward} = track
    const {color, deep, no} = lines[line]
    rect(c, '#f0f4ef', 0, 0, 1840, 572)
    badge(c, line, no, 474, 167, 152, 'AKB')
    txt(c, '秋 葉 原', 913, 129, 174)
    txt(c, 'あきはばら', 915, 252, 61)
    txt(c, '秋叶原', 1326, 119, 44, ink, 400)
    txt(c, '아키하바라', 1335, 179, 40, ink, 400, '"Apple SD Gothic Neo","Malgun Gothic",sans-serif')
    const right = -side as Side
    c.save()
    if (right !== toward) {
      c.translate(1840, 0)
      c.scale(-1, 1)
    }
    c.fillStyle = color
    c.beginPath()
    c.moveTo(0, 310)
    c.lineTo(1717, 310)
    c.lineTo(1835, 354)
    c.lineTo(1717, 398)
    c.lineTo(0, 398)
    c.fill()
    c.restore()
    rect(c, deep, 874, 310, 92, 88)
    txt(c, 'Akihabara', 920, 476, 96)
    for (const end of [-1, 1] as Side[]) {
      const next = neighbours[end * right as Side]
      const x = end > 0 ? 1469 : 371
      badge(c, line, no + next.offset, end > 0 ? 1712 : 128, 477, 113)
      txt(c, next.ja, x, 447, 63)
      txt(c, next.en, x, 521, 50)
    }
    const shade = c.createLinearGradient(0, 0, 0, 572)
    shade.addColorStop(0, '#4c534f58')
    shade.addColorStop(.08, '#ffffff00')
    shade.addColorStop(.85, '#ffffff00')
    shade.addColorStop(1, '#63604d42')
    c.fillStyle = shade
    c.fillRect(0, 0, 1840, 572)
  }, .9)
  enamel.userData.finish = 'enamel'
  return enamel
}

function destination({number, line}: Track) {
  return label(1536, 430, c => {
    const {color, ja, en, no} = lines[line]
    const {loop, ja: towards, en: along} = bound[number]
    rect(c, white, 0, 0, 1536, 430)
    rect(c, ink, 0, 0, 354, 430)
    rect(c, color, 354, 0, 57, 430)
    txt(c, String(number), 176, 238, 396, white)
    txt(c, ja + loop, 835, 97, 85)
    txt(c, en, 835, 177, 46)
    badge(c, line, no, 1398, 110, 152)
    rect(c, '#acb0b2', 452, 216, 1036, 3)
    txt(c, towards + ' 方面', 964, 293, 82)
    txt(c, along, 968, 383, 49)
  }, .65)
}

function departure({number, line}: Track) {
  return label(1536, 428, c => {
    const {color, ja, cars} = lines[line]
    const {last, ja: towards} = bound[number]
    const loop = line === 'yamanote'
    rect(c, '#12171a', 0, 0, 1536, 428)
    rect(c, color, 4, 4, 1528, 10)
    txt(c, '１２３４'[number - 1] + '   ' + ja + '   ' + towards.split('・').slice(0, 2).join('・') + '方面', 470, 61, 47, white)
    txt(c, '次の電車  NEXT TRAINS', 1231, 63, 36, white)
    for (const i of [0, 1]) {
      const y = 178 + 152 * i
      const green = '#87ff80'
      const amber = '#ff8c24'
      rect(c, '#050807', 12, y - 64, 1512, 141)
      rect(c, loop ? '#8fd94a' : '#3ac4f4', 36, y - 50, 254, 111)
      txt(c, loop ? '山手線' : '各 停', 163, y + 7, loop ? 78 : 88, ink)
      txt(c, (loop ? ['17:25', '17:29'] : ['17:26', '17:31'])[i], 485, y + 12, 115, amber)
      txt(c, last[i], 925, y + 8, loop ? 92 : 108, amber)
      txt(c, cars + ' 両', 1343, y + 9, 89, green)
    }
    for (let x = 0; x < 1536; x += 6) rect(c, '#00000077', x, 103, 1.8, 325)
    for (let y = 104; y < 428; y += 6) rect(c, '#00000088', 0, y, 1536, 2)
  }, 2.1)
}

function exitSign() {
  return label(1280, 357, c => {
    rect(c, '#ffda13', 0, 0, 1280, 357)
    rect(c, ink, 37, 37, 275, 275, 24)
    txt(c, '↓', 174, 152, 249, '#ffda13')
    txt(c, '出口', 563, 116, 134)
    txt(c, 'Exit', 562, 253, 83)
    rect(c, ink, 786, 38, 5, 277)
    txt(c, '電気街口', 1028, 91, 73)
    txt(c, '昭和通り口', 1028, 179, 62)
    txt(c, 'Electric Town / Showa-dori', 1028, 252, 35)
    txt(c, '改札・のりかえ', 1028, 301, 33)
  }, .81)
}

function suspend(parent: Group, x: number, z: number, w: number, h: number,
    front: Material, back = front, { casing = trim, y = 2.42, yaw = 0 } = {}) {
  const g = group(parent, x, y + h / 2, z, yaw)
  // Hung from the roof, or from the girders of the line overhead.
  const reach = (offset: number) => {
    const at = x + offset * Math.cos(yaw)
    return (roofed(z) ? Math.abs(at) < .15 ? 4.37 : roofHeight(at) : sobu.underside + .02) - g.position.y
  }
  slab(g, casing, 0, 0, 0, w, h, .17, .015)
  for (const dir of [-1, 1]) {
    const offset = dir * w * .35
    const ceiling = reach(offset)
    rod(g, silver, offset, h/2, 0, offset, ceiling, 0, .017)
    rod(g, trim, offset, h/2, 0, offset, h/2 + .074, 0, .03)
    box(g, casing, offset, ceiling - .046, 0, .17, .096, .21)
    box(g, seal, 0, 0, dir * .087, w - .043, h - .044, .008)
    const face = dir === 1 ? front : back
    face.setValues(signFaceDepth)
    sheet(g, face, 0, 0, dir * .092, w - .063, h - .062, dir === 1 ? 0 : Math.PI)
    for (const side of [-1, 1]) {
      for (const top of [-1, 1]) {
        const sx = side * (w/2 - .016)
        const sy = top * (h/2 - .016)
        rod(g, silver, sx, sy, dir*.082, sx, sy, dir*.089, .005)
      }
    }
    for (let i = 0; i < 5; i++) box(g, seal, dir * (w/2+.001), i*.021-h*.33, 0, .003, .008, .103)
  }
  // The power lead is strapped to the right hanger.
  const top = reach(w * .35)
  rod(g, seal, w * .35 - .032, h / 2, 0, w * .35 - .032, top, 0, .008)
}

// Both platforms have a local centre line at x = 0. Hang the two faces along
// the tracks, with Kanda always toward -Z, regardless of the viewing side.
function suspendName(g: Group, z: number, west: Material, east: Material) {
  suspend(g, 0, z, 2.32, .767, west, east, { casing: frame, y: 2.38, yaw: Math.PI / 2 })
}

function clock(g: Group, z: number, dial: Material) {
  const body = group(g, 0, 2.78, z)
  rod(body, silver, 0, .24, 0, 0, (roofed(z) ? 4.37 : sobu.underside + .02) - 2.78, 0, .023)
  rod(body, trim, 0, 0, -.104, 0, 0, .104, .284, 48)
  for (const sign of [-1, 1]) {
    rod(body, frame, 0, 0, sign*.092, 0, 0, sign*.123, .27, 48)
    const face = group(body, 0, 0, sign*.124, sign > 0 ? 0 : Math.PI)
    sheet(face, dial, 0, 0, 0, .52, .52)
    for (const [frac, len, radius] of [[5.4/12,.152,.011],[24/60,.218,.008],[46/60,.23,.003]]) {
      const mat = radius < .005 ? paint(0xee512a) : seal
      rod(face,mat,0,0,.008,len*Math.sin(frac*2*Math.PI),len*Math.cos(frac*2*Math.PI),.008,radius)
    }
    rod(face, seal, 0, 0, .003, 0, 0, .024, .018)
  }
}

function columns(g: Group, island: Island) {
  const plate = ({line}: Track) => once('column/' + line, () => label(192, 1024, c => {
    const {color, deep, no} = lines[line]
    rect(c, white, 0, 0, 192, 1024)
    rect(c, color, 0, 0, 192, 84)
    badge(c, line, no, 96, 189, 153)
    ;[...'あきはばら'].forEach((char,i) => txt(c, char, 96, 358+118*i, 112))
    rect(c, deep, 0, 901, 192, 123)
    txt(c, '秋葉原', 96, 941, 47, white)
    txt(c, 'Akihabara', 96, 992, 34, white)
  }, .08))
  const warning = once('emergency', () => label(400, 257, c => {
    rect(c, white, 0, 0, 400, 257)
    rect(c, '#d4060b', 8, 8, 384, 156)
    txt(c, 'ＳＴＯＰ', 200, 86, 85, white)
    txt(c, '非常停止ボタン', 200, 197, 45)
    txt(c, 'EMERGENCY STOP BUTTON', 200, 237, 23)
  }))
  for (const [i, z] of columnRows.entries()) {
    // The faces towards the stairs up carry the number of the track above.
    const ahead = Math.sign(sobu.z - z)
    if (Math.abs(z - sobu.z) < 34) for (const sign of [-1, 1]) {
      const strip = group(g, columnX * sign, 0, z - ahead * .165, ahead > 0 ? Math.PI : 0)
      box(strip, trim, 0, 1.62, 0, .27, 1.16, .03)
      sheet(strip, columnSign(ahead > 0 ? 5 : 6, '↑'), 0, 1.62, .017, .25, 1.143)
    }
    for (const sign of [-1, 1] as Side[]) {
      const side = group(g, (columnX + .164) * sign, 0, z, Math.PI*.5*sign)
      if (i % 3 !== 0 || sign < 0) {
        box(side, trim, 0, 1.745, 0, .218, 1.141, .032)
        sheet(side, plate(island.tracks[sign]), 0, 1.745, .017, .211, 1.127)
      } else {
        box(side, silver, 0, 2.12, .025, .027, 1.94, .039)
        slab(side, paint(0xd35013), 0, 1.29, .09, .247, .377, .21, .015)
        box(side, seal, 0, 1.29, .192, .202, .285, .014)
        rod(side, paint(0xf1ba22), 0, 1.31, .195, 0, 1.31, .219, .084, 24)
        rod(side, paint(0xdb1917,.25,.13,.27), 0, 1.31, .219, 0, 1.31, .253, .054, 20)
        box(side, silver, 0, 1.66, .042, .368, .248, .023)
        sheet(side, warning, 0, 1.66, .055, .36, .231)
      }
    }
  }
}

export const nameBoards = [-44.5, -28.1, -12.1, 8.5, 48.6]

export function installSigns(g: Group, island: Island) {
  const {tracks} = island
  const exit = once('exit', exitSign)
  const dial = once('dial', () => label(512, 512, c => {
    c.beginPath()
    c.arc(256, 256, 255, 0, Math.PI * 2)
    c.fillStyle = '#ade8b3'
    c.fill()
    c.translate(256,256)
    for (let i = 0; i < 60; i++) {
      rect(c, ink,-3,-250, i%5 === 0 ? 11 : 5, i%5 === 0 ? 35 : 10)
      c.rotate(Math.PI/30)
    }
    for (let i = 1; i <= 12; i++) {
      txt(c,String(i), 175*Math.sin(i*Math.PI/6), -175*Math.cos(i*Math.PI/6), 54)
    }
    txt(c, 'TOKYO', 0, -100, 20)
  }, .47))
  dial.alphaTest = .5
  const west = stationName(tracks[1], 1), east = stationName(tracks[-1], -1)
  for (const z of nameBoards) {
    suspendName(g, z, west, east)
  }
  for (const sign of [-1, 1] as Side[]) {
    const destinationBoard = destination(tracks[sign])
    const led = departure(tracks[sign])
    for (const z of [-36.2, 22, 46.9]) suspend(g, sign*1.83, z, 2.19, .655, destinationBoard)
    for (const z of [-20.2, 15.2]) suspend(g, sign*1.66, z, 2.34, .70, led)
  }
  suspend(g,0,stairs.head+.5,1.78,.54,exit)
  for (const z of [-20.2, 15.2]) clock(g, z, dial)
  columns(g, island)
}
