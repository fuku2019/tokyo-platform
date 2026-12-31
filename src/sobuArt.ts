import { once, label } from './parts'
import { type Island } from './layout'
import { badge, bound, ink, lines, rect, txt, white, type Page } from './stationArt'

// Printed matter for the Chūō-Sōbu Line, platforms 5 and 6, station JB19.
export const yellow = '#ffd400'
export type Upper = 5 | 6
export const towards = {
  5: {ja: '御茶ノ水・新宿', long: '御茶ノ水・新宿・中野', en: 'for Ochanomizu & Shinjuku', last: ['中　野', '三　鷹']},
  6: {ja: '船橋・千葉', long: '浅草橋・船橋・千葉', en: 'for Funabashi & Chiba', last: ['千　葉', '津田沼']},
} as const

function sobuBadge(c: Page, no: number, x: number, y: number, s: number, letters = '') {
  const a = s / 2
  if (letters) {
    rect(c, ink, x - a * 1.2, y - a * 1.62, s * 1.2, s * 1.42 + a * .98, .19 * s)
    txt(c, letters, x, y - a * 1.27, s * .31, white)
  }
  rect(c, yellow, x - a, y - a, s, s, .15 * s)
  rect(c, white, x - .78 * a, y - .78 * a, s * .78, s * .78, .06 * s)
  txt(c, 'JB', x, y - .175 * s, s * .26)
  txt(c, String(no), x, y + .155 * s, s * .405)
}

// Hung over the foot of the stairs up.
export const upSign = (number: Upper) => once('up/' + number, () => label(1920, 300, c => {
  rect(c, '#ffc400', 0, 0, 1920, 300)
  rect(c, ink, 24, 24, 252, 252, 20)
  txt(c, '↑', 150, 142, 226, '#ffc400', 800)
  txt(c, String(number), 420, 156, 262, ink, 800)
  rect(c, ink, 540, 34, 5, 232)
  const to = towards[number].ja + ' 方面'
  txt(c, to, 954, 104, Math.min(104, 770 / to.length), ink, 800)
  txt(c, towards[number].en, 954, 214, 56)
  sobuBadge(c, 19, 1460, 150, 186)
  txt(c, '総武線', 1716, 112, 98, ink, 800)
  txt(c, 'Sōbu Line', 1716, 212, 56)
}, .85))

// Narrow strips on the columns point towards the nearest stairs.
export const columnSign = (number: Upper, arrow: string) => once('strip/' + number + arrow, () => label(224, 1024, c => {
  rect(c, '#ffc400', 0, 0, 224, 1024)
  rect(c, ink, 14, 14, 196, 196, 16)
  txt(c, arrow, 112, 104, 178, '#ffc400', 800)
  txt(c, String(number), 112, 318, 196, ink, 800)
  ;[...'総武線'].forEach((char, i) => txt(c, char, 112, 482 + i * 136, 128, ink, 800))
  sobuBadge(c, 19, 112, 902, 150)
}, .16))

// The way back down from the platforms overhead.
export const downSign = ({tracks}: Island) => once('down/' + tracks[1].number, () => label(1920, 300, c => {
  rect(c, '#f7f8f2', 0, 0, 1920, 300)
  rect(c, ink, 24, 24, 252, 252, 20)
  txt(c, '↓', 150, 142, 226, white, 800)
  const pair = [tracks[1], tracks[-1]].sort((a, b) => a.number - b.number)
  pair.forEach(({number, line}, i) => {
    const x = 316 + i * 806
    rect(c, ink, x, 24, 132, 252)
    rect(c, lines[line].color, x + 132, 24, 18, 252)
    txt(c, String(number), x + 66, 158, 190, white, 800)
    badge(c, line, lines[line].no, x + 232, 98, 118)
    txt(c, lines[line].ja, x + 536, 98, lines[line].ja.length > 4 ? 82 : 98, ink, 800)
    txt(c, bound[number].ja.split('・').slice(0, 2).join('・') + ' 方面', x + 474, 218, 74)
  })
}, .85))

// Number, bar in the colour of the line and destination, white on grey.
export const trackBoard = (number: Upper) => once('board/' + number, () => label(1536, 470, c => {
  rect(c, '#3b4448', 0, 0, 1536, 470)
  rect(c, '#2a3135', 0, 0, 1536, 74)
  txt(c, '秋葉原  Akihabara', 250, 40, 38, '#d9ddd9')
  txt(c, String(number), 170, 280, 330, white)
  rect(c, yellow, 316, 112, 38, 320)
  txt(c, towards[number].ja + ' 方面', 880, 172, number === 5 ? 118 : 134, white)
  txt(c, towards[number].en, 880, 290, 62, white)
  txt(c, '総武線  Sōbu Line', 760, 384, 58, yellow)
  rect(c, white, 1340, 330, 140, 104, 10)
  txt(c, '3F', 1410, 386, 74, ink)
}, .75))

export const upperDepartures = (number: Upper) => once('led/' + number, () => label(1536, 428, c => {
  rect(c, '#12171a', 0, 0, 1536, 428)
  rect(c, yellow, 4, 4, 1528, 10)
  txt(c, '５６'[number - 5] + '   総武線   ' + towards[number].ja + '方面', 450, 61, 47, white)
  txt(c, '次の電車  NEXT TRAINS', 1231, 63, 36, white)
  for (const i of [0, 1]) {
    const y = 178 + 152 * i
    rect(c, '#050807', 12, y - 64, 1512, 141)
    rect(c, '#ffd83a', 36, y - 50, 254, 111)
    txt(c, '各 停', 163, y + 7, 88, ink)
    txt(c, (number === 5 ? ['17:26', '17:30'] : ['17:25', '17:29'])[i], 485, y + 12, 115, '#ff8c24')
    txt(c, towards[number].last[i], 925, y + 8, 108, '#ff8c24')
    txt(c, '10 両', 1343, y + 9, 89, '#87ff80')
  }
  for (let x = 0; x < 1536; x += 6) rect(c, '#00000077', x, 103, 1.8, 325)
  for (let y = 104; y < 428; y += 6) rect(c, '#00000088', 0, y, 1536, 2)
}, 2.1))

// Asakusabashi lies to the east and Ochanomizu to the west, so the two faces
// of a board mirror each other. West is on the right of the northern face.
export const upperName = (number: Upper, north: boolean) => once('name/' + number + north, () => {
  const board = label(1840, 572, c => {
    rect(c, '#f0f4ef', 0, 0, 1840, 572)
    sobuBadge(c, 19, 474, 167, 152, 'AKB')
    txt(c, '秋 葉 原', 913, 129, 174)
    txt(c, 'あきはばら', 915, 252, 61)
    txt(c, '秋叶原', 1326, 119, 44, ink, 400)
    txt(c, '아키하바라', 1335, 179, 40, ink, 400, '"Apple SD Gothic Neo","Malgun Gothic",sans-serif')
    c.save()
    if ((number === 5) !== north) {
      c.translate(1840, 0)
      c.scale(-1, 1)
    }
    c.fillStyle = yellow
    c.beginPath()
    c.moveTo(0, 310)
    c.lineTo(1717, 310)
    c.lineTo(1835, 354)
    c.lineTo(1717, 398)
    c.lineTo(0, 398)
    c.fill()
    c.restore()
    rect(c, '#d08d00', 874, 310, 92, 88)
    txt(c, 'Akihabara', 920, 476, 96)
    const westward = {no: 18, ja: 'おちゃのみず', en: 'Ochanomizu'}
    const eastward = {no: 20, ja: 'あさくさばし', en: 'Asakusabashi'}
    for (const [{no, ja, en}, x, at] of [
      [north ? eastward : westward, 371, 128], [north ? westward : eastward, 1469, 1712],
    ] as const) {
      sobuBadge(c, no, at, 477, 113)
      txt(c, ja, x, 447, 56)
      txt(c, en, x, 521, 48)
    }
  }, .9)
  board.userData.finish = 'enamel'
  return board
})

// Arrow on a guide board: straight ahead, down, or back the way one came.
function arrow(c: Page, x: number, y: number, s: number, way: 'on' | 'back') {
  c.strokeStyle = c.fillStyle = ink
  c.lineWidth = s * .15
  c.beginPath()
  if (way === 'on') {
    c.moveTo(x, y + s * .42)
    c.lineTo(x, y - s * .2)
    c.stroke()
    c.beginPath()
    c.moveTo(x, y - s * .46)
    c.lineTo(x + s * .34, y - s * .06)
    c.lineTo(x - s * .34, y - s * .06)
  } else {
    c.moveTo(x + s * .26, y + s * .42)
    c.lineTo(x + s * .26, y - s * .06)
    c.arc(x, y - s * .06, s * .26, 0, Math.PI, true)
    c.lineTo(x - s * .26, y + s * .1)
    c.stroke()
    c.beginPath()
    c.moveTo(x - s * .26, y + s * .42)
    c.lineTo(x + s * .02, y + s * .06)
    c.lineTo(x - s * .54, y + s * .06)
  }
  c.fill()
}

// Long boards hung across the platforms: ways out on yellow, changes on white.
export const guideBoard = ({tracks}: Island, way: 'on' | 'back') => once(`guide/${tracks[1].number}/${way}`, () => label(2048, 208, c => {
  rect(c, '#f4b51a', 0, 0, 1010, 208)
  rect(c, '#f7f8f2', 1010, 0, 1038, 208)
  arrow(c, 84, 104, 150, way)
  for (const [i, [ja, en]] of [['電気街口', 'Electric Town Gate'], ['中央改札', 'Central Gate'], ['昭和通り口', 'Shōwa-dōri Gate']].entries()) {
    const x = 304 + i * 284
    txt(c, ja, x, 72, i === 2 ? 50 : 58, ink, 800)
    txt(c, en, x, 128, 27)
    rect(c, ink, x - 34, 150, 68, 44, 6)
    txt(c, '1F', x, 174, 34, '#f4b51a')
    if (i) rect(c, '#8a6510', x - 144, 40, 3, 130)
  }
  arrow(c, 1092, 104, 150, way)
  const pair = [tracks[1], tracks[-1]].sort((a, b) => a.number - b.number)
  pair.forEach(({number, line}, i) => {
    const x = 1190 + i * 430
    txt(c, String(number), x + 36, 96, 142, ink, 800)
    rect(c, lines[line].color, x + 84, 24, 20, 146)
    badge(c, line, lines[line].no, x + 160, 66, 78)
    txt(c, lines[line].ja, x + 306, 66, lines[line].ja.length > 4 ? 40 : 50, ink, 800)
    txt(c, bound[number].ja.split('・').slice(0, 2).join('・') + '方面', x + 262, 138, 36)
    txt(c, lines[line].en, x + 262, 178, 22)
  })
  rect(c, ink, 1966, 122, 62, 56, 6)
  txt(c, '2F', 1997, 152, 38, white)
}, .9))

// Doorways of the toilets, with a figure on the coloured surround.
export const restroom = (women: boolean) => once('restroom/' + women, () => label(768, 896, c => {
  rect(c, women ? '#c4212d' : '#1c56a8', 0, 0, 768, 896)
  const light = c.createLinearGradient(0, 150, 0, 896)
  light.addColorStop(0, '#fff3d0')
  light.addColorStop(.55, '#e2cfa4')
  light.addColorStop(1, '#8f8069')
  c.fillStyle = light
  c.fillRect(300, 130, 420, 766)
  // The passage turns behind a tiled screen.
  rect(c, '#efe6cd', 300, 130, 268, 690)
  for (let y = 130; y < 820; y += 46) rect(c, '#cfc3a4', 300, y, 268, 3)
  for (let x = 300; x < 568; x += 46) rect(c, '#cfc3a4', x, 130, 3, 690)
  rect(c, '#7c6e58', 568, 130, 5, 766)
  rect(c, '#6b604f', 300, 820, 420, 76)
  rect(c, women ? '#d9727a' : '#6b93cc', 300, 470, 268, 46)
  c.strokeStyle = '#d3d6d2'
  c.lineWidth = 14
  c.strokeRect(300, 130, 420, 780)
  c.fillStyle = white
  c.beginPath()
  c.arc(150, 236, 40, 0, 7)
  c.fill()
  c.beginPath()
  if (women) {
    c.moveTo(118, 290)
    c.lineTo(182, 290)
    c.lineTo(232, 470)
    c.lineTo(68, 470)
  } else c.roundRect(96, 288, 108, 176, 26)
  c.fill()
  for (const x of [122, 156]) rect(c, white, x, 440, 24, 160, 8)
  txt(c, women ? '女子' : '男子', 150, 680, 78, white, 800)
  txt(c, women ? 'Women' : 'Men', 150, 748, 50, white)
}, .55))

export const restroomSign = (way: 'on' | 'back') => once('restroom sign/' + way, () => label(1024, 300, c => {
  rect(c, '#f7f8f2', 0, 0, 1024, 300)
  arrow(c, 126, 150, 200, way)
  txt(c, '化粧室', 474, 122, 132, ink, 800)
  txt(c, 'Restrooms', 474, 230, 62)
  for (const [x, color] of [[784, '#1c56a8'], [910, '#c4212d']] as const) {
    c.fillStyle = color
    c.beginPath()
    c.arc(x, 72, 27, 0, 7)
    c.fill()
    rect(c, color, x - 34, 106, 68, 92, 14)
    for (const d of [-21, 5]) rect(c, color, x + d, 190, 16, 80, 5)
  }
}, .8))

// Painted boards of the back walls, with a dark skirting.
export const siding = () => once('sobu/siding', () => {
  const m = label(1024, 640, c => {
    rect(c, '#d7d6cc', 0, 0, 1024, 640)
    for (let x = 0; x < 1024; x += 32) {
      rect(c, '#e4e3da', x, 0, 9, 640)
      rect(c, '#aeada3', x + 26, 0, 6, 640)
    }
    const grime = c.createLinearGradient(0, 400, 0, 640)
    grime.addColorStop(0, '#8a806c00')
    grime.addColorStop(1, '#8a806c78')
    c.fillStyle = grime
    c.fillRect(0, 400, 1024, 240)
    rect(c, '#5f605b', 0, 612, 1024, 28)
    for (const x of [212, 640, 901]) rect(c, '#8f7f6630', x, 0, 13, 300)
  })
  m.roughness = .6
  return m
})

export const milkStand = () => once('sobu/milk', () => label(2048, 512, c => {
  rect(c, '#f4f2e6', 0, 0, 2048, 512)
  rect(c, '#1d5b9c', 0, 0, 2048, 74)
  rect(c, '#1d5b9c', 0, 438, 2048, 74)
  txt(c, '牛乳とパンの店', 540, 192, 134, '#1d5b9c', 800)
  txt(c, 'ましろ屋', 1530, 262, 240, '#c42f22', 800)
  txt(c, 'MILK STAND  MASHIRO-YA', 540, 330, 66, '#3a3a36')
  txt(c, 'びん牛乳  あんパン  コーヒー牛乳  フルーツ牛乳', 1024, 477, 48, white)
}, .8))

export const shelves = () => once('sobu/shelves', () => label(1024, 512, c => {
  rect(c, '#6d5b43', 0, 0, 1024, 512)
  const tints = ['#f6f4ea', '#c98f57', '#f2d6a2', '#f3b7b4', '#dfe9d2', '#8e5a36']
  for (let row = 0; row < 4; row++) {
    const y = 14 + row * 126
    rect(c, '#fbf3da', 0, y, 1024, 108)
    rect(c, '#b19a72', 0, y + 108, 1024, 12)
    for (let i = 0; i < 38; i++) {
      const x = 10 + i * 26.6, tint = tints[(row * 7 + (i >> 2) * 5) % 6]
      if (row < 2) {
        rect(c, tint, x, y + 38, 20, 70, 5)
        rect(c, tint, x + 5, y + 18, 10, 24, 3)
        rect(c, '#2e5fa8', x + 3, y + 13, 14, 9, 3)
      } else rect(c, tint, x, y + 46 + (i % 3) * 9, 23, 62 - (i % 3) * 9, 8)
    }
  }
}, .75))

export const shopTitle = () => once('sobu/shop title', () => label(2048, 172, c => {
  rect(c, '#f5f2e4', 0, 0, 2048, 172)
  txt(c, '売店', 216, 92, 138, '#2c4b3b', 800)
  txt(c, 'おにぎり・お茶・新聞・電池', 1000, 64, 74, '#a3301f', 800)
  txt(c, 'STATION SHOP', 1000, 134, 46, '#3a3a36')
  txt(c, '7:00 – 22:30', 1772, 92, 72, '#3a3a36')
}, .85))

export const shopShelves = () => once('sobu/shop', () => label(2048, 700, c => {
  const light = c.createLinearGradient(0, 0, 0, 700)
  light.addColorStop(0, '#f3ecd2')
  light.addColorStop(1, '#a3957a')
  c.fillStyle = light
  c.fillRect(0, 0, 2048, 700)
  const tints = ['#b8443a', '#3a6b9c', '#d9b444', '#4d8a5e', '#e2decf', '#725389', '#cf8240', '#8c5b3b']
  let n = 7
  const next = () => (n = (n * 1103 + 377) % 65521) / 65521
  for (let row = 0; row < 5; row++) {
    const y = 128 + row * 132
    rect(c, '#5d5340', 0, y - 118, 2048, 20)
    // Goods stand in groups of the same kind.
    for (let x = 14; x < 2030;) {
      const w = 16 + next() * 22, h = 44 + next() * 44, tint = tints[Math.floor(next() * 8)]
      const second = tints[Math.floor(next() * 8)], count = 3 + Math.floor(next() * 4), round = next() < .4 ? 7 : 2
      for (let i = 0; i < count && x < 2030; i++, x += w + 3) {
        rect(c, tint, x, y - h, w, h, round)
        rect(c, second, x, y - h * .62, w, h * .22)
        rect(c, '#ffffff50', x + 2, y - h + 4, 3, h - 8)
      }
      x += 6
    }
    rect(c, '#c9bb97', 0, y, 2048, 13)
    for (let x = 30; x < 2040; x += 96) rect(c, '#fffdf0', x, y + 1, 44, 11)
  }
}, .6))

export const lockers = () => once('sobu/lockers', () => label(1024, 640, c => {
  rect(c, '#5d6668', 0, 0, 1024, 640)
  for (let x = 0; x < 8; x++) for (let y = 0; y < 5; y++) {
    if (y === 4 && x % 2) continue
    const w = y === 4 ? 248 : 120
    rect(c, '#e0a93a', x * 128 + 4, y * 124 + 6, w, 114, 4)
    rect(c, '#8b6a22', x * 128 + 12, y * 124 + 102, w - 16, 5)
    rect(c, '#30363a', x * 128 + w - 30, y * 124 + 44, 20, 38, 4)
    txt(c, String(x * 5 + y + 1).padStart(2, '0'), x * 128 + 36, y * 124 + 32, 26, '#33280d')
  }
}, .05))

export const liftDoors = () => once('sobu/lift', () => label(512, 768, c => {
  rect(c, '#c2c7c5', 0, 0, 512, 768)
  rect(c, '#2d6fb7', 0, 0, 512, 120)
  txt(c, 'エレベーター', 256, 46, 58, white, 800)
  txt(c, 'Elevator   3F – 1F', 256, 94, 32, white)
  rect(c, '#7d8583', 66, 140, 380, 628)
  for (const x of [72, 259]) {
    rect(c, '#d3d8d6', x, 146, 181, 622)
    rect(c, '#48575e', x + 40, 206, 101, 400, 10)
    rect(c, '#8fa9b3', x + 48, 214, 30, 384, 8)
  }
  rect(c, '#e8e8e0', 464, 400, 32, 96, 6)
  rect(c, '#f2b43c', 473, 414, 14, 14, 7)
}, .22))

export const clockFace = () => once('sobu/clock', () => label(384, 384, c => {
  rect(c, '#f6f6ee', 0, 0, 384, 384)
  c.translate(192, 192)
  for (let i = 0; i < 60; i++) {
    c.save()
    c.rotate(i * Math.PI / 30)
    rect(c, '#1b1d1e', -3, -176, i % 5 ? 5 : 11, i % 5 ? 14 : 34)
    c.restore()
  }
  for (const [turn, length, width] of [[(17.4 % 12) / 12, 98, 18], [24 / 60, 148, 12]]) {
    c.save()
    c.rotate(turn * 2 * Math.PI)
    rect(c, '#1b1d1e', -width / 2, -length, width, length + 26)
    c.restore()
  }
}, .7))

export const endSign = () => once('sobu/end', () => label(512, 256, c => {
  rect(c, '#f1efe4', 0, 0, 512, 256)
  rect(c, '#b42e17', 6, 6, 500, 156)
  txt(c, '立入禁止', 256, 88, 104, white, 800)
  txt(c, 'NO ENTRY', 256, 212, 54, '#252525')
}))
