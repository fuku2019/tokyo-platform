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

// Hung across the corridors: a white field with the way to turn, on a dark case
export const turnSign = (number: Upper, right: boolean) => once(`turn/${number}/${right}`, () => label(1240, 270, c => {
  rect(c, '#222628', 0, 0, 1240, 270)
  const x = right ? 20 : 250
  rect(c, '#f7f8f2', x, 22, 970, 226, 12)
  txt(c, number === 5 ? '新宿方面' : '千葉方面', x + 250, 100, 104, ink, 800)
  txt(c, number === 5 ? 'for Shinjuku' : 'for Chiba', x + 250, 198, 54)
  txt(c, String(number), x + 580, 136, 196, ink, 800)
  rect(c, yellow, x + 660, 40, 24, 190)
  txt(c, '総武線', x + 826, 100, 76, ink, 800)
  txt(c, 'Sōbu Line', x + 826, 190, 46)
  txt(c, right ? '↗' : '↖', right ? 1112 : 128, 136, 190, white, 800)
}, .6))

// On the walls of the lower flights: which platform the stairs lead to, above a strip map
export const wayBoard = (number: Upper, right: boolean) => once(`way/${number}/${right}`, () => label(1170, 620, c => {
  rect(c, '#222628', 0, 0, 1170, 620)
  const x = right ? 0 : 230
  txt(c, number === 5 ? '御茶ノ水・新宿方面' : '船橋・千葉方面', x + 266, 74, 50, white, 800)
  txt(c, towards[number].en, x + 266, 134, 32, white)
  txt(c, '総武線', x + 266, 206, 56, white, 800)
  txt(c, 'Sōbu Line', x + 266, 262, 32, white)
  rect(c, yellow, x + 520, 34, 62, 236)
  rect(c, white, x + 526, 42, 50, 50, 6)
  txt(c, 'JB', x + 551, 69, 30, ink, 800)
  txt(c, String(number), x + 700, 160, 236, white, 800)
  txt(c, right ? '↗' : '↖', right ? 1030 : 130, 158, 210, white, 800)
  // Stations as small squares, without their names
  rect(c, '#f4f5ef', 0, 306, 1170, 314)
  const stops = 22, step = 1010 / stops
  for (let k = 0; k < stops; k++) {
    rect(c, '#5d6466', 92 + k * step, 352 + (k * 5) % 3 * 12, 10, 104 - (k * 5) % 3 * 12)
    rect(c, yellow, 76 + k * step, 470, step - 5, 40)
    rect(c, white, 84 + k * step, 478, step - 21, 24)
  }
  txt(c, right ? '→' : '←', right ? 1118 : 42, 490, 60, '#c2321f', 800)
}, .5))

// The yellow line for the blind
export const tactileLine = () => once('sobu/guide line', () => label(512, 128, c => {
  rect(c, '#d9a51f', 0, 0, 512, 128)
  for (let i = 0; i < 5; i++) {
    rect(c, '#a37710', i * 102.4, 0, 2, 128)
    for (let k = 0; k < 4; k++) {
      rect(c, '#a27510', i * 102.4 + 8, 14 + k * 28, 88, 15, 7)
      rect(c, '#f0c247', i * 102.4 + 7, 12 + k * 28, 88, 13, 6)
    }
  }
}))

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
type Way = 'on' | 'back' | 'down'
export function arrow(c: Page, x: number, y: number, s: number, way: Way) {
  if (way === 'down') {
    c.save()
    c.translate(x, y)
    c.scale(1, -1)
    arrow(c, 0, 0, s, 'on')
    c.restore()
    return
  }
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
export const guideBoard = ({tracks}: Island, way: Way) => once(`guide/${tracks[1].number}/${way}`, () => label(2048, 208, c => {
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

// Board along the edge of a hall, read on the way from there to the platform: the ways
// out on one side and the other platform of this line on the other. Their arrows point
// sideways.
export const turnBoard = (number: Upper) => once('turn/' + number, () => label(1248, 220, c => {
  const five = number === 5, other = five ? '6' : '5'
  rect(c, '#f4b51a', 0, 0, 600, 220)
  rect(c, '#f7f8f2', 600, 0, 648, 220)
  const side = (x: number, turn: number) => {
    c.save()
    c.translate(x, 110)
    c.rotate(turn * Math.PI / 2)
    arrow(c, 0, 0, 140, 'on')
    c.restore()
  }
  side(88, -1)
  txt(c, 'のりば・出口', 370, 84, 64, ink, 800)
  txt(c, 'Tracks 1-4 / Exits', 370, 150, 34)
  txt(c, other, 676, 110, 150, ink, 800)
  rect(c, '#f6d21f', 736, 30, 20, 160)
  txt(c, five ? '船橋・千葉方面' : '御茶ノ水方面', 930, 84, 48, ink, 800)
  txt(c, five ? 'for Funabashi & Chiba' : 'for Ochanomizu', 930, 146, 28)
  side(1168, 1)
}, .9))

// Doorways of the toilets: a lit passage and a figure on the coloured surround. Those
// for men and women mirror each other.
export const restroom = (women: boolean) => once('restroom/' + women, () => label(768, 952, c => {
  if (!women) {
    c.translate(768, 0)
    c.scale(-1, 1)
  }
  const tone = women ? '#d3202c' : '#2743ae'
  rect(c, tone, 0, 0, 768, 952)
  const light = c.createLinearGradient(190, 0, 660, 0)
  light.addColorStop(0, '#e4e1d6')
  light.addColorStop(1, '#fbfaf3')
  c.fillStyle = light
  c.fillRect(190, 104, 470, 848)
  const shape = (color: string, points: number[][]) => {
    c.fillStyle = color
    c.beginPath()
    for (const [x, y] of points) c.lineTo(x, y)
    c.fill()
  }
  shape('#8f8d88', [[190, 640], [660, 952], [190, 952]])
  shape('#d8d5c9', [[190, 104], [660, 104], [190, 190]])
  c.strokeStyle = '#b3b0a5'
  c.lineWidth = 3
  for (const x of [300, 412, 536]) {
    c.beginPath()
    c.moveTo(x, 104 + (x - 190) * -.02 + 40)
    c.lineTo(x, 640 + (x - 190) * .66)
    c.stroke()
  }
  for (const [x, y, r] of [[262, 330, 20], [500, 356, 30]]) rect(c, tone, x, y, r, r)
  c.strokeStyle = '#e9e9e2'
  c.lineWidth = 12
  c.strokeRect(190, 104, 470, 870)
  c.fillStyle = white
  c.beginPath()
  c.arc(95, 190, 19, 0, 7)
  c.fill()
  c.beginPath()
  if (women) {
    c.moveTo(80, 214)
    c.lineTo(110, 214)
    c.lineTo(134, 300)
    c.lineTo(56, 300)
  } else c.roundRect(69, 214, 52, 86, 12)
  c.fill()
  for (const x of [80, 98]) rect(c, white, x, 290, 12, 74, 5)
  rect(c, '#e8e9e2', 48, 412, 94, 56, 5)
  for (const x of [56, 84, 112]) rect(c, '#4c5557', x, 420, 22, 18, 3)
}, .5))
// Narrow upright boards of painted steel
export const siding = (tone: 'cool' | 'worn') => once('sobu/siding/' + tone, () => label(1024, 640, c => {
  const [base, lit, gap] = tone === 'cool' ? ['#dce0e0', '#e8ebea', '#bcc3c4'] : ['#dcd7c5', '#e9e5d6', '#b5ad99']
  rect(c, base, 0, 0, 1024, 640)
  for (let x = 0; x < 1024; x += 32) {
    rect(c, lit, x, 0, 10, 640)
    rect(c, gap, x + 27, 0, 5, 640)
  }
  if (tone === 'worn') for (const [x, w, h] of [[190, 22, 220], [604, 30, 340], [880, 16, 180]]) rect(c, '#8f7f6628', x, 0, w, h)
}))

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

// Large cream panels in dark joints, in the halls
export const panelling = () => once('sobu/panelling', () => {
  const m = label(1024, 1024, c => {
    rect(c, '#e0ddd0', 0, 0, 1024, 1024)
    const gloss = c.createLinearGradient(0, 0, 0, 1024)
    gloss.addColorStop(0, '#ffffff50')
    gloss.addColorStop(.6, '#ffffff00')
    gloss.addColorStop(1, '#8a806c50')
    c.fillStyle = gloss
    c.fillRect(0, 0, 1024, 1024)
    for (const x of [0, 512]) rect(c, '#8d8a7e', x, 0, 4, 1024)
    for (const y of [330, 660]) rect(c, '#a19d90', 0, y, 1024, 4)
    for (const [x, y, w, h] of [[90, 700, 60, 180], [640, 60, 22, 200], [838, 640, 44, 120]]) rect(c, '#8f7f6620', x, y, w, h, 20)
    rect(c, '#63665f', 0, 984, 1024, 40)
  })
  m.roughness = .5
  return m
})

// Speckled stone around the stairs in the floor of platform 5
export const granite = () => once('sobu/granite', () => {
  const m = label(1024, 512, c => {
    rect(c, '#9b9d9b', 0, 0, 1024, 512)
    let n = 11
    const next = () => (n = (n * 1103 + 377) % 65521) / 65521
    for (let i = 0; i < 5200; i++) rect(c, ['#b9bbb8', '#7d807e', '#c9cac6', '#6b6e6d'][i % 4], next() * 1024, next() * 512, 2 + next() * 3, 2 + next() * 2)
    for (const x of [0, 512]) rect(c, '#6c6f6d', x, 0, 3, 512)
    rect(c, '#55585a', 0, 484, 1024, 28)
  })
  m.roughness = .36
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
