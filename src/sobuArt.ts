import { once, label } from './parts'
import { type Island } from './layout'
import { approaching, printDepartures } from './departures'
import { badge, bound, ink, lines, numberBoard, rect, txt, white, type Page, type Route } from './stationArt'

// Printed matter for the Chūō-Sōbu Line, platforms 5 and 6, station JB19.
export const yellow = '#ffd400'
export type Upper = 5 | 6
export const towards = {
  5: {ja: '御茶ノ水・新宿', long: '御茶ノ水・新宿・中野', en: 'for Ochanomizu & Shinjuku', last: '中野', time: '17:26', trains: [41, 137]},
  6: {ja: '船橋・千葉', long: '浅草橋・船橋・千葉', en: 'for Funabashi & Chiba', last: '千葉', time: '17:25', trains: [89]},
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

// Hung over the foot of the stairs up: long and thin.
export const upSignSize = [3.0, .31] as const
export const upSign = (number: Upper) => once('up/' + number, () => label(1936, 200, c => {
  rect(c, '#ffc400', 0, 0, 1936, 200)
  rect(c, ink, 0, 0, 200, 200)
  txt(c, '↑', 100, 94, 166, white, 800)
  txt(c, String(number), 296, 106, 188, ink, 800)
  const to = towards[number].ja + '方面'
  txt(c, to, 780, 72, Math.min(96, 730 / to.length), ink, 800)
  txt(c, towards[number].en, 780, 156, 46)
  rect(c, ink, 1218, 52, 96, 96, 14)
  rect(c, yellow, 1228, 62, 76, 76, 8)
  txt(c, 'JB', 1266, 103, 40)
  txt(c, '総武線', 1554, 74, 92, ink, 800)
  txt(c, 'Sōbu Line', 1554, 156, 46)
  rect(c, ink, 1836, 122, 72, 54, 6)
  txt(c, '3F', 1872, 150, 38, white)
}, .85))

// Narrow strips on the columns point towards the nearest stairs.
export const columnSign = (number: Upper, arrow: string) => once('strip/' + number + arrow, () => label(224, 1024, c => {
  rect(c, '#222628', 0, 0, 224, 1024)
  txt(c, arrow, 112, 96, 172, white, 800)
  rect(c, yellow, 62, 210, 100, 100, 10)
  txt(c, String(number), 112, 264, 86, ink, 800)
  const place = [...towards[number].ja.split('・')[0]]
  place.forEach((char, i) => txt(c, char, 112, 374 + i * 92, 84, white, 800))
  txt(c, '方面', 112, 384 + place.length * 92, 66, white)
  rect(c, '#ffc400', 0, 826, 224, 198)
  txt(c, '総武線', 112, 894, 66, ink, 800)
  txt(c, 'Sōbu Line', 112, 968, 40)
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
    txt(c, bound[number].short + ' 方面', x + 474, 218, 74)
  })
}, .85))

const route = (number: Upper): Route => ({
  number, color: yellow, code: 'JB', ja: '総武線', en: 'Sōbu Line', to: towards[number].ja, toEn: towards[number].en, floor: '3F',
})
export const trackBoard = (number: Upper, right: boolean) =>
  once(`board/${number}/${right}`, () => numberBoard(route(number), right))
export const upperDepartures = (number: Upper, right: boolean) => {
  const {time, last, trains} = towards[number]
  return printDepartures({...route(number), note: '(各駅停車)', en: 'Sōbu Line (Local)'}, approaching(time, last, [...trains]), right)
}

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
export function arrow(c: Page, x: number, y: number, s: number, way: 'on' | 'back') {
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
  for (const [i, [ja, en]] of [['電気街改札', 'Electric Town Gate'], ['中央改札', 'Central Gate'], ['昭和通り改札', 'Shōwa-dōri Gate']].entries()) {
    const x = 304 + i * 284
    txt(c, ja, x, 72, [50, 58, 42][i], ink, 800)
    txt(c, en, x, 128, 27)
    rect(c, ink, x - 34, 150, 68, 44, 6)
    txt(c, '1F', x, 174, 34, '#f4b51a')
    if (i) rect(c, '#8a6510', x - 144, 40, 3, 130)
  }
  arrow(c, 1092, 104, 150, way)
  const pair = [tracks[1], tracks[-1]].sort((a, b) => a.number - b.number)
  pair.forEach(({number, line}, i) => {
    const x = 1186 + i * 398
    txt(c, String(number), x + 36, 96, 142, ink, 800)
    rect(c, lines[line].color, x + 84, 24, 20, 146)
    badge(c, line, lines[line].no, x + 160, 66, 78)
    txt(c, lines[line].ja, x + 296, 66, lines[line].ja.length > 4 ? 33 : 48, ink, 800)
    txt(c, bound[number].short + '方面', x + 262, 138, 33)
    txt(c, lines[line].en, x + 262, 178, 22)
  })
  rect(c, ink, 1974, 122, 60, 56, 6)
  txt(c, '2F', 2004, 152, 38, white)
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

// Parallel to the tracks, with the arrow on the side that it points to
export const restroomSign = (right: boolean) => once('restroom sign/' + right, () => label(1024, 420, c => {
  rect(c, '#f7f8f2', 0, 0, 1024, 420)
  const x0 = right ? 0 : 260
  txt(c, '化粧室', x0 + 250, 172, 142, ink, 800)
  txt(c, 'Restrooms', x0 + 250, 306, 68)
  for (const [x, color] of [[x0 + 530, '#1c56a8'], [x0 + 666, '#c4212d']] as const) {
    c.fillStyle = color
    c.beginPath()
    c.arc(x, 112, 31, 0, 7)
    c.fill()
    rect(c, color, x - 40, 152, 80, 106, 16)
    for (const d of [-25, 6]) rect(c, color, x + d, 250, 19, 92, 6)
  }
  txt(c, right ? '→' : '←', right ? 880 : 144, 204, 220, ink, 800)
}, .8))

// Two boards on the wall between the toilets: where everything is, and the ways out
const gates = [['電気街改札', 'Electric Town Gate'], ['中央改札', 'Central Gate'], ['昭和通り改札', 'Shōwa-dōri Gate']]
export const stationPlan = () => once('sobu/plan', () => label(1024, 832, c => {
  rect(c, '#f7f8f2', 0, 0, 1024, 832)
  rect(c, ink, 0, 0, 1024, 96)
  txt(c, '駅構内のご案内', 250, 50, 50, white)
  txt(c, 'Station Map', 660, 50, 36, white)
  // Platforms 1 to 4 in grey below the two along the line overhead
  for (const [y, name] of [[300, '1・2'], [560, '3・4']] as const) {
    rect(c, '#cfd4d4', 60, y, 904, 74, 8)
    for (const x of [130, 894]) txt(c, name, x, y + 38, 38)
  }
  for (const [x, name] of [[402, '5'], [548, '6']] as const) {
    rect(c, '#ffe27a', x, 136, 74, 610, 8)
    txt(c, name, x + 37, 176, 48)
    for (const y of [300, 560]) for (let k = 0; k < 6; k++) rect(c, '#6a7072', (x < 500 ? x - 84 : x + 86) + k * 12, y + 12, 6, 50)
  }
  rect(c, '#9da5a6', 490, 120, 8, 650)
  rect(c, '#9da5a6', 526, 120, 8, 650)
  for (const [y, color] of [[214, '#1c56a8'], [256, '#c4212d']] as const) rect(c, color, 630, y, 34, 34, 5)
  for (const [i, [ja]] of gates.entries()) {
    const x = 180 + i * 330
    rect(c, '#f4b51a', x - 128, 766, 256, 48, 8)
    txt(c, ja, x, 791, 32, ink, 800)
  }
  c.fillStyle = '#d3122f'
  c.beginPath()
  c.arc(585, 236, 15, 0, 7)
  c.fill()
}, .5))
export const waysOut = () => once('sobu/ways out', () => label(640, 832, c => {
  rect(c, '#f4b51a', 0, 0, 640, 832)
  rect(c, ink, 0, 0, 640, 96)
  txt(c, '出口のご案内', 320, 50, 54, '#f4b51a')
  for (const [i, [ja, en]] of gates.entries()) {
    const y = 214 + i * 218
    rect(c, ink, 44, y - 54, 92, 76, 8)
    txt(c, '1F', 90, y - 14, 50, '#f4b51a')
    txt(c, ja, 380, y - 20, ja.length > 5 ? 62 : 72, ink, 800)
    txt(c, en, 380, y + 48, 36)
    for (const [k, w] of [470, 392].entries()) rect(c, '#8a6510', 60, y + 92 + k * 18, w, 6)
  }
}, .5))

// Painted boards of the back walls, with a dark skirting.
export const siding = () => once('sobu/siding', () => {
  const m = label(1024, 640, c => {
    rect(c, '#ded8c6', 0, 0, 1024, 640)
    for (let x = 0; x < 1024; x += 32) {
      rect(c, '#eae5d4', x, 0, 9, 640)
      rect(c, '#b3ac9a', x + 26, 0, 6, 640)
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

// Narrow windows high in the wall of platform 6
export const slit = () => once('sobu/slit', () => label(128, 320, c => {
  rect(c, '#8f9089', 0, 0, 128, 320)
  rect(c, '#dfe8ea', 12, 12, 104, 296)
  rect(c, '#b9c7cc', 12, 12, 104, 110)
  rect(c, '#8f9089', 60, 12, 8, 296)
  rect(c, '#8f9089', 12, 196, 104, 8)
}, .3))

// A white lightbox divided into panes, with the name in the middle
export const milkStand = () => once('sobu/milk', () => label(2048, 256, c => {
  rect(c, '#f4f2e6', 0, 0, 2048, 256)
  for (let x = 0; x <= 2048; x += 64) rect(c, '#77756c', x - 4, 0, 8, 256)
  for (let y = 0; y <= 256; y += 63) rect(c, '#77756c', 0, y - 4, 2048, 8)
  rect(c, '#fbfaf4', 516, 67, 1016, 122)
  txt(c, 'ミルクスタンド', 830, 130, 72, '#1d5b9c', 800)
  txt(c, 'ましろ屋', 1310, 130, 88, '#c42f22', 800)
}, .6))

// Bottles above, bread below
export const milkCase = () => once('sobu/milk case', () => label(1536, 256, c => {
  rect(c, '#5d6466', 0, 0, 1536, 256)
  for (const y of [10, 132]) rect(c, '#fdf6dc', 10, y, 1516, 112)
  const drinks = ['#f8f7ef', '#c98f57', '#f0b7b2', '#f4d66a', '#f8f7ef', '#9dbd78']
  for (let i = 0; i < 36; i++) {
    const x = 24 + i * 41.6, tint = drinks[Math.floor(i / 3) % 6]
    rect(c, tint, x, 52, 30, 70, 8)
    rect(c, tint, x + 8, 32, 14, 26, 3)
    rect(c, '#2e5fa8', x + 6, 24, 18, 11, 3)
    rect(c, '#2e5fa8', x, 80, 30, 18)
  }
  for (let i = 0; i < 18; i++) {
    const x = 24 + i * 83
    rect(c, ['#c8893f', '#d9a257', '#a96f32'][i % 3], x, 176 + (i % 2) * 8, 70, 60 - (i % 2) * 8, 28)
    rect(c, '#f7ecd0', x + 16, 200, 38, 20, 3)
  }
  for (const x of [506, 1018]) rect(c, '#5d6466', x, 0, 12, 256)
  for (const y of [122, 244]) rect(c, '#b9bfbd', 0, y, 1536, 12)
}, .7))

export const milkBanner = () => once('sobu/milk banner', () => label(192, 512, c => {
  rect(c, '#b9d3a4', 0, 0, 192, 512)
  rect(c, '#2f6b45', 0, 0, 192, 22)
  rect(c, '#f7f5ea', 22, 46, 148, 440, 40)
  for (const [i, char] of [...'牛乳・あんパン'].entries()) txt(c, char, 96, 88 + i * 60, 58, '#2f6b45', 800)
}, .2))

// The colourful print wrapped around one of the machines
export const wrapFront = () => once('sobu/wrap', () => label(768, 512, c => {
  rect(c, '#e2538f', 0, 0, 768, 512)
  const tints = ['#3aa7d8', '#f4c93c', '#7d5bb5', '#f08a3c', '#48b08a', '#f7f1e2']
  for (let i = 0; i < 44; i++) rect(c, tints[i % 6], (i * 181) % 720 - 20, (i * 127) % 480, 60 + (i % 4) * 26, 44 + (i % 3) * 34, i % 2 ? 22 : 4)
  // The name stays above the door and beside the slots of the machine.
  rect(c, '#f7f1e2', 24, 12, 444, 216, 14)
  txt(c, 'ミルク', 246, 84, 116, '#1d4f9c', 900)
  rect(c, '#1d4f9c', 40, 154, 412, 62, 10)
  txt(c, 'MILK STAND', 246, 187, 50, white, 900)
}, .3))

export const wrapTop = () => once('sobu/wrap top', () => label(1024, 128, c => {
  rect(c, '#f7f1e2', 0, 0, 1024, 128)
  rect(c, '#e2538f', 0, 100, 1024, 28)
  txt(c, 'MILK STAND', 512, 54, 78, '#c42f62', 900)
}, .5))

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

export const priority = () => once('sobu/priority', () => label(512, 384, c => {
  rect(c, '#ee98b8', 0, 0, 512, 384)
  rect(c, '#1f3f8f', 156, 96, 200, 200, 14)
  c.strokeStyle = c.fillStyle = white
  c.lineWidth = 15
  c.beginPath()
  c.arc(244, 226, 40, .2, 4.6)
  c.stroke()
  c.beginPath()
  c.moveTo(240, 150)
  c.lineTo(246, 204)
  c.lineTo(286, 204)
  c.lineTo(304, 252)
  c.stroke()
  c.beginPath()
  c.arc(238, 128, 17, 0, 7)
  c.fill()
  txt(c, '優先エリア', 256, 44, 52, '#1f3f8f', 800)
  txt(c, 'Priority Area', 256, 342, 40, '#1f3f8f')
}))

// Where the driver stops the train
export const stopMark = () => once('sobu/stop', () => label(256, 256, c => {
  rect(c, '#1c1e1f', 0, 0, 256, 256)
  c.fillStyle = '#f4c412'
  c.beginPath()
  c.moveTo(128, 30)
  c.lineTo(228, 200)
  c.lineTo(28, 200)
  c.fill()
  txt(c, '2', 128, 140, 96, '#1c1e1f', 800)
}, .15))

// Red and white stripes that run on around the corners: a whole number of them
// spans each face.
export const columnBand = () => once('sobu/column band', () => label(384, 256, c => {
  rect(c, '#e6e8e2', 0, 0, 384, 256)
  c.fillStyle = '#c02f26'
  c.transform(1, 0, -.75, 1, 0, 0)
  for (let x = 0; x < 640; x += 128) c.fillRect(x, 0, 64, 256)
}))

export const columnStop = () => once('sobu/column stop', () => label(192, 256, c => {
  rect(c, white, 0, 0, 192, 256)
  rect(c, '#c4161c', 8, 8, 176, 140)
  txt(c, 'STOP', 96, 78, 62, white, 800)
  txt(c, '非常停止', 96, 184, 38, '#c4161c', 800)
  txt(c, 'ボタン', 96, 228, 34)
}, .1))

export const endSign = () => once('sobu/end', () => label(512, 256, c => {
  rect(c, '#f1efe4', 0, 0, 512, 256)
  rect(c, '#b42e17', 6, 6, 500, 156)
  txt(c, '立入禁止', 256, 88, 104, white, 800)
  txt(c, 'NO ENTRY', 256, 212, 54, '#252525')
}))
