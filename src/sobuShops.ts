import { once, label } from './parts'
import { bound, ink, lines, rect, txt, white, badge, type Page } from './stationArt'
import { type Island } from './layout'

// Fronts of the shops, machines and cases around platforms 5 and 6. The forms follow
// the indoor panoramas of October 2018, all names and prints are made up.
const green = '#2f9a4b'

// The way back down from the platforms overhead: a field in the colour of each line
// on both sides of a white arrow
export const downSign = ({tracks}: Island) => once('down/' + tracks[1].number, () => label(1920, 240, c => {
  rect(c, '#1b1e20', 0, 0, 1920, 240)
  const pair = [tracks[1], tracks[-1]].sort((a, b) => a.number - b.number)
  pair.forEach(({number, line}, i) => {
    const x = i ? 1066 : 24, d = i ? 1 : -1, w = 830
    rect(c, lines[line].color, x, 24, w, 192, 10)
    const at = (u: number) => x + w / 2 + d * u
    txt(c, String(number), at(356), 130, 168, white, 800)
    txt(c, bound[number].short + '方面', at(136), 92, 48, white, 800)
    txt(c, bound[number].shortEn, at(136), 156, 28, white)
    badge(c, line, lines[line].no, at(-86), 120, 84)
    txt(c, lines[line].ja, at(-250), 96, lines[line].ja.length > 4 ? 40 : 54, white, 800)
    txt(c, lines[line].en, at(-250), 152, 24, white)
    rect(c, '#1b1e20', at(-376) - 28, 156, 56, 46, 6)
    txt(c, '2F', at(-376), 181, 34, white)
  })
  c.strokeStyle = c.fillStyle = white
  c.lineWidth = 24
  c.beginPath()
  c.moveTo(960, 40)
  c.lineTo(960, 170)
  c.stroke()
  c.beginPath()
  c.moveTo(960, 206)
  c.lineTo(904, 132)
  c.lineTo(1016, 132)
  c.fill()
}, .8))

// A black board along the parapet of the stairs: both tracks with a strip map
export const stairBoard = ({tracks}: Island, right: boolean) => once(`stairs/${tracks[1].number}/${right}`, () => label(1536, 420, c => {
  rect(c, '#1b1e20', 0, 0, 1536, 420)
  const x0 = right ? 0 : 160
  const pair = [tracks[1], tracks[-1]].sort((a, b) => a.number - b.number)
  pair.forEach(({number, line}, i) => {
    const y = 105 + i * 210
    txt(c, String(number), x0 + 90, y + 6, 190, white, 800)
    rect(c, lines[line].color, x0 + 170, y - 80, 26, 160)
    txt(c, bound[number].short + '方面', x0 + 424, y - 38, 58, white, 800)
    txt(c, lines[line].ja, x0 + 424, y + 40, 44, white)
    rect(c, '#f4f5ef', x0 + 660, y - 86, 690, 172, 6)
    rect(c, lines[line].color, x0 + 690, y - 18, 630, 20)
    for (let k = 0; k < 18; k++) {
      rect(c, white, x0 + 702 + k * 35, y - 14, 12, 12)
      rect(c, '#5d6466', x0 + 704 + k * 35, y + 16, 8, 30 + (k * 7) % 18)
    }
  })
  if (right) txt(c, '↘', 1440, 210, 170, white, 800)
  else txt(c, '↙', 90, 210, 170, white, 800)
  rect(c, '#5d6466', x0 + 30, 208, 1300, 4)
}, .35))

// White notices on walls and parapets
export const notice = (kind: 'smoke' | 'run' | 'queue') => once('notice/' + kind, () => label(320, 448, c => {
  rect(c, '#f8f8f4', 0, 0, 320, 448)
  const [ja, en] = {smoke: ['禁煙', 'No Smoking'], run: ['かけこみ注意', 'Do not rush'], queue: ['整列乗車', 'Please line up']}[kind]
  txt(c, ja, 160, 62, ja.length > 4 ? 48 : 76, kind === 'smoke' ? ink : '#c2201c', 800)
  txt(c, en, 160, 118, 32)
  c.lineWidth = 22
  c.strokeStyle = '#c2201c'
  c.beginPath()
  c.arc(160, 244, 88, 0, 7)
  c.stroke()
  if (kind === 'smoke') {
    rect(c, '#3c4042', 102, 234, 92, 20)
    rect(c, '#e07b2c', 198, 234, 20, 20)
  } else for (let k = 0; k < 3; k++) {
    c.fillStyle = '#3c4042'
    c.beginPath()
    c.arc(118 + k * 42, 208, 14, 0, 7)
    c.fill()
    rect(c, '#3c4042', 104 + k * 42, 226, 28, 62, 9)
  }
  c.beginPath()
  c.moveTo(98, 182)
  c.lineTo(222, 306)
  c.stroke()
  for (const [y, w] of [[366, 240], [392, 200], [418, 224]]) rect(c, '#8b9192', 160 - w / 2, y, w, 10)
}))

// Raised dots in front of stairs and doors
export const dots = () => once('sobu/dots', () => label(512, 256, c => {
  rect(c, '#dba41e', 0, 0, 512, 256)
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
    rect(c, '#a67a12', i * 128, j * 128, 128, 3)
    rect(c, '#a67a12', i * 128, j * 128, 3, 128)
    for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) {
      const x = i * 128 + 18 + a * 23, y = j * 128 + 18 + b * 23
      c.fillStyle = '#a27510'
      c.beginPath()
      c.arc(x + 1, y + 2, 8, 0, 7)
      c.fill()
      c.fillStyle = '#f2c64b'
      c.beginPath()
      c.arc(x, y, 7, 0, 7)
      c.fill()
    }
  }
}))
// A strip on the columns beside a way down
export const exitStrip = (left: boolean) => once('exit strip/' + left, () => label(256, 1024, c => {
  rect(c, '#fbc400', 0, 0, 256, 1024)
  rect(c, ink, 26, 40, 92, 78, 8)
  txt(c, '1F', 72, 81, 56, '#fbc400', 800)
  c.strokeStyle = c.fillStyle = ink
  c.lineWidth = 17
  const x = (t: number) => 178 + (left ? -t : t)
  c.beginPath()
  c.moveTo(x(-34), 44)
  c.lineTo(x(20), 98)
  c.stroke()
  c.beginPath()
  for (const [t, y] of [[40, 118], [34, 62], [-16, 112]]) c.lineTo(x(t), y)
  c.fill()
  // Escalators and stairs
  rect(c, ink, 30, 160, 92, 92, 8)
  rect(c, ink, 134, 160, 92, 92, 8)
  c.strokeStyle = '#fbc400'
  c.lineWidth = 11
  c.beginPath()
  for (const [px, py] of [[44, 234], [64, 234], [92, 182], [110, 182]]) c.lineTo(px, py)
  c.stroke()
  c.beginPath()
  for (const [px, py] of [[146, 236], [146, 216], [168, 216], [168, 198], [190, 198], [190, 180], [214, 180]]) c.lineTo(px, py)
  c.stroke()
  txt(c, '出口', 128, 318, 84, ink, 800)
  txt(c, 'Exit', 128, 384, 44)
  rect(c, ink, 24, 426, 208, 5)
  txt(c, '電気街改札', 128, 476, 38, ink, 800)
  txt(c, 'Electric Town Gate', 128, 512, 21)
  txt(c, '中央改札', 128, 572, 38, ink, 800)
  txt(c, 'Central Gate', 128, 608, 21)
  txt(c, '昭和通り改札', 128, 668, 34, ink, 800)
  txt(c, 'Shōwa-dōri Gate', 128, 704, 21)
  rect(c, '#1b1e20', 0, 752, 256, 272)
  txt(c, 'お手洗い', 128, 806, 40, white, 800)
  txt(c, 'Toilets', 128, 846, 26, white)
  txt(c, 'エレベーター', 128, 912, 32, white, 800)
  txt(c, 'Elevator', 128, 950, 26, white)
}, .3))
// Round stickers keep those who walk up and down apart.
export const footArrow = (up: boolean) => once('sobu/foot arrow/' + up, () => label(256, 256, c => {
  rect(c, up ? '#f5f3ea' : '#eda81d', 0, 0, 256, 256)
  c.fillStyle = up ? '#eda81d' : white
  c.beginPath()
  for (const [x, y] of [[128, 34], [212, 120], [164, 120], [164, 216], [92, 216], [92, 120], [44, 120]]) c.lineTo(x, y)
  c.fill()
}))

// A plain roller shutter, two widths to a picture
export const slats = (color = '#a9a89c') => once('sobu/slats/' + color, () => label(512, 512, c => {
  rect(c, color, 0, 0, 512, 512)
  for (let y = 0; y < 512; y += 16) {
    rect(c, '#ffffff38', 0, y, 512, 5)
    rect(c, '#00000048', 0, y + 12, 512, 4)
  }
  rect(c, '#00000030', 0, 470, 512, 42)
}))

const fascia = (key: string, width: number, draw: (c: Page) => void, glow = .7) => once('fascia/' + key, () => label(width, 128, draw, glow))
export const kioskFascia = () => fascia('kiosk', 2048, c => {
  rect(c, green, 0, 0, 1400, 128)
  rect(c, '#263a86', 1400, 0, 648, 128)
  txt(c, '売店', 330, 58, 92, white, 800)
  txt(c, 'おにぎり・お茶・新聞', 930, 58, 64, white, 800)
  txt(c, 'おみやげ', 1724, 62, 76, white, 800)
})
// `short`: for narrow fronts such as a corner that is cut off
export const shopFascia = (short = false) => fascia('shop/' + short, short ? 768 : 1536, c => {
  const w = short ? 768 : 1536
  rect(c, green, 0, 0, w, 128)
  rect(c, '#1d6f35', 0, 106, w, 22)
  txt(c, '売店', short ? 384 : 300, 52, 76, white, 800)
  if (!short) txt(c, 'おにぎり・お茶・新聞・電池', 940, 52, 58, white, 800)
})
export const pastel = () => fascia('pastel', 2048, c => {
  rect(c, '#f2efe4', 0, 0, 2048, 128)
  const tints = ['#f3c6cf', '#bfe0d4', '#f6e3a4', '#c9cdea', '#f4d3b5']
  for (let i = 0; i < 20; i++) {
    c.fillStyle = tints[i % 5]
    c.beginPath()
    const x = i * 104 - 20
    if (i % 2) for (const [a, y] of [[0, 0], [150, 0], [74, 128]]) c.lineTo(x + a, y)
    else for (const [a, y] of [[0, 128], [150, 128], [74, 0]]) c.lineTo(x + a, y)
    c.fill()
  }
  rect(c, '#f9f8f2', 760, 12, 528, 104, 52)
  txt(c, 'お菓子・雑貨', 1024, 66, 68, '#6b4d8f', 800)
}, .45)
// A bright shop with its counter behind glass
export const cafe = () => once('sobu/cafe', () => label(1024, 768, c => {
  const light = c.createLinearGradient(0, 130, 0, 768)
  light.addColorStop(0, '#fff6df')
  light.addColorStop(1, '#c6ab7e')
  c.fillStyle = light
  c.fillRect(0, 0, 1024, 768)
  rect(c, '#f6f3e8', 0, 0, 1024, 120)
  txt(c, '回路珈琲', 360, 62, 84, '#5a3a22', 800)
  txt(c, 'COFFEE & SANDWICHES', 756, 64, 34, '#5a3a22')
  for (const y of [210, 300, 390]) {
    rect(c, '#8c6a42', 60, y, 620, 12)
    for (let i = 0; i < 22; i++) rect(c, ['#fbf7ea', '#b5533c', '#d9b25b', '#5b7f63'][(i * 3 + y) % 4], 70 + i * 28, y - 40 - (i % 3) * 8, 20, 40 + (i % 3) * 8, 5)
  }
  rect(c, '#3a2c20', 730, 170, 250, 230, 6)
  for (let k = 0; k < 6; k++) {
    rect(c, '#f4ead2', 752, 196 + k * 32, 130, 9)
    rect(c, '#e8c56a', 906, 196 + k * 32, 50, 9)
  }
  rect(c, '#6d4b2e', 0, 520, 1024, 248)
  rect(c, '#e9dfc8', 0, 500, 1024, 26)
  for (let x = 0; x < 1024; x += 64) rect(c, '#573a22', x, 528, 4, 240)
  for (const x of [0, 336, 680, 1012]) rect(c, '#b9bdb9', x, 120, 12, 648)
}, .55))

// The noodle shop beside the passage: dark boards, a long window and samples
export const noodles = () => once('sobu/noodles', () => label(1536, 640, c => {
  rect(c, '#2c3450', 0, 0, 1536, 640)
  for (let i = 0; i < 500; i++) rect(c, i % 2 ? '#343d5c' : '#252c45', (i * 397) % 1536, (i * 211) % 640, 14, 3)
  for (const [x, w] of [[470, 480], [990, 500]]) {
    rect(c, '#8a8377', x, 90, w, 200)
    const glow = c.createLinearGradient(0, 100, 0, 280)
    glow.addColorStop(0, '#f6e7c4')
    glow.addColorStop(1, '#a98f68')
    c.fillStyle = glow
    c.fillRect(x + 12, 102, w - 24, 176)
    rect(c, '#c9bfa9', x, 308, w, 62)
    for (let k = 0; k < 5; k++) rect(c, '#4b4437', x + 40 + k * w / 5, 200, 60, 78, 8)
  }
  txt(c, '生そば', 710, 340, 48, '#232a42', 800)
  txt(c, 'うどん', 1240, 340, 48, '#232a42', 800)
  rect(c, '#9da19c', 120, 80, 250, 480)
  rect(c, '#f9f6ea', 132, 92, 226, 120)
  txt(c, 'そば・うどん', 245, 154, 36, '#232a42', 800)
  for (let j = 0; j < 4; j++) {
    rect(c, '#efe0bb', 132, 222 + j * 82, 226, 74)
    for (let i = 0; i < 3; i++) {
      c.fillStyle = ['#5a2b1e', '#2b2b2b', '#8a3423'][(i + j) % 3]
      c.beginPath()
      c.ellipse(170 + i * 75, 268 + j * 82, 30, 17, 0, 0, 7)
      c.fill()
      c.fillStyle = ['#e5c27a', '#d98b4a', '#b9c27a'][(i * 2 + j) % 3]
      c.beginPath()
      c.ellipse(170 + i * 75, 262 + j * 82, 23, 11, 0, 0, 7)
      c.fill()
    }
  }
}, .35))

// A black machine for coffee
export const coffee = () => once('sobu/coffee', () => label(512, 832, c => {
  rect(c, '#1d1f22', 0, 0, 512, 832)
  const light = c.createLinearGradient(0, 40, 0, 430)
  light.addColorStop(0, '#6b4a32')
  light.addColorStop(1, '#2a1c14')
  c.fillStyle = light
  c.fillRect(34, 40, 444, 390)
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
    rect(c, ['#f3eee0', '#b98550', '#e7dcc2', '#7a4b2c'][(i + j) % 4], 66 + i * 104, 84 + j * 160, 66, 96, 12)
    rect(c, '#fbfaf2', 66 + i * 104, 192 + j * 160, 66, 20)
  }
  txt(c, '回路珈琲', 256, 480, 62, '#e9dcc0', 800)
  rect(c, '#5b6166', 352, 540, 110, 130, 8)
  rect(c, '#9fd8e6', 366, 556, 82, 40)
  rect(c, '#0b0c0d', 70, 560, 230, 190, 14)
  rect(c, '#9aa0a2', 62, 760, 388, 10)
}, .4))

// Worn steel door, half a window and a notice beside each other
export const rustyDoor = () => once('sobu/rusty door', () => label(320, 768, c => {
  rect(c, '#b9bdb9', 0, 0, 320, 768)
  c.strokeStyle = '#8b908d'
  c.lineWidth = 6
  c.strokeRect(20, 20, 280, 728)
  for (const [x, y, w, h, a] of [[90, 260, 120, 96, '66'], [120, 236, 70, 160, '55'], [60, 300, 190, 44, '3c'], [30, 640, 60, 90, '4a'], [220, 90, 24, 200, '30']] as const) {
    c.fillStyle = '#8a5a34' + a
    c.beginPath()
    c.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, .2, 0, 7)
    c.fill()
  }
  rect(c, '#6b706e', 262, 372, 20, 52, 6)
}))
export const reminder = () => once('sobu/reminder', () => label(384, 512, c => {
  rect(c, '#27306f', 0, 0, 384, 512)
  c.strokeStyle = '#dfe3f2'
  c.lineWidth = 4
  c.strokeRect(14, 14, 356, 484)
  txt(c, 'お知らせ', 192, 72, 64, white, 800)
  txt(c, 'きっぷは1階の', 192, 168, 40, '#f4c64a', 800)
  txt(c, '改札の前で', 192, 220, 40, '#f4c64a', 800)
  txt(c, 'お買い求めください', 192, 272, 34, '#f4c64a', 800)
  for (const [y, w] of [[330, 290], [362, 250], [394, 270], [426, 200], [458, 230]]) rect(c, '#c3c9e4', 192 - w / 2, y, w, 9)
}, .15))
// Large letters on a wall of brown, glossy boards
export const teahouse = () => once('sobu/teahouse', () => label(1792, 512, c => {
  rect(c, '#80603a', 0, 0, 1792, 512)
  const gloss = c.createLinearGradient(0, 0, 0, 512)
  gloss.addColorStop(0, '#ffffff2c')
  gloss.addColorStop(.4, '#ffffff00')
  gloss.addColorStop(1, '#00000030')
  c.fillStyle = gloss
  c.fillRect(0, 0, 1792, 512)
  for (const x of [0, 448, 896, 1344, 1788]) rect(c, '#5e4427', x, 0, 4, 512)
  txt(c, '喫茶 回路', 860, 226, 300, '#f7f6f0', 800)
  rect(c, '#f7f6f0', 210, 418, 1180, 12)
}, .25))
export const umberBoards = () => once('sobu/umber', () => label(512, 512, c => {
  rect(c, '#80603a', 0, 0, 512, 512)
  rect(c, '#917049', 0, 40, 512, 90)
  for (const y of [0, 256]) rect(c, '#5e4427', 0, y, 512, 4)
  rect(c, '#5e4427', 0, 0, 4, 512)
}))
// Directory of the floors beside the shutter
export const directory = () => once('sobu/directory', () => label(448, 832, c => {
  rect(c, '#f4f5f4', 0, 0, 448, 832)
  txt(c, '喫茶 回路', 224, 84, 76, '#6b2a22', 800)
  txt(c, '3F のりば口', 224, 150, 34)
  for (let i = 0; i < 6; i++) {
    const y = 210 + i * 96
    rect(c, '#dfe3e6', 30, y, 388, 84, 4)
    txt(c, String(6 - i), 66, y + 44, 48, '#37424a', 800)
    for (const [x, w] of [[110, 120], [250, 150]]) for (const d of [22, 44, 62]) rect(c, '#8f999f', x, y + d, w - d * .6, 8)
  }
}, .35))
// A machine with a large screen
export const terminal = () => once('sobu/terminal', () => label(896, 784, c => {
  rect(c, '#3a3d40', 0, 0, 896, 784)
  rect(c, '#1c1e20', 20, 20, 656, 420)
  rect(c, '#efe9da', 120, 110, 460, 270)
  rect(c, '#c9402b', 120, 110, 460, 40)
  txt(c, 'のみもの', 350, 132, 32, white, 800)
  const cans = ['#c8382b', '#2b6cae', '#efc12f', '#3c8f55', '#b58a5c', '#e88632', '#6b4aa0']
  for (let i = 0; i < 14; i++) rect(c, cans[i * 3 % 7], 146 + i % 7 * 60, 176 + Math.floor(i / 7) * 100, 34, 74, 7)
  rect(c, '#1c1e20', 700, 20, 176, 420)
  for (const y of [90, 190, 290]) rect(c, '#5c6266', 742, y, 92, 62, 30)
  rect(c, '#85898b', 0, 462, 896, 322)
  rect(c, '#2a2c2e', 190, 540, 330, 52, 6)
  rect(c, '#d9dcda', 580, 566, 40, 50, 4)
  rect(c, '#6e7274', 690, 462, 6, 322)
}, .55))
export const slender = () => once('sobu/slender', () => label(320, 896, c => {
  rect(c, '#e4e6e3', 0, 0, 320, 896)
  rect(c, '#b9402f', 20, 24, 280, 34)
  const cans = ['#c8382b', '#2b6cae', '#efc12f', '#3c8f55', '#b58a5c']
  for (let i = 0; i < 15; i++) rect(c, cans[i * 2 % 5], 30 + i % 5 * 54, 84 + Math.floor(i / 5) * 92, 36, 70, 6)
  rect(c, '#2b2f31', 190, 400, 84, 60, 5)
  rect(c, '#c9ccc9', 40, 400, 110, 90, 5)
  rect(c, '#2b2f31', 60, 690, 200, 110, 6)
}, .5))

// Cabinet with a hose for the fire brigade
export const hydrant = () => once('sobu/hydrant', () => label(384, 832, c => {
  rect(c, '#dcdcd5', 0, 0, 384, 832)
  rect(c, '#b6b7b0', 0, 0, 384, 8)
  rect(c, '#9b9d97', 0, 300, 384, 5)
  for (const x of [78, 306]) {
    c.fillStyle = '#b3b9b4'
    c.beginPath()
    c.ellipse(x, 176, 46, 34, 0, 0, 7)
    c.fill()
  }
  for (const [y, r, color] of [[92, 34, '#e23c2b'], [196, 42, '#c61f17'], [196, 24, '#e9503c']] as const) {
    c.fillStyle = color
    c.beginPath()
    c.arc(192, y, r, 0, 7)
    c.fill()
  }
  txt(c, '消 火 栓', 192, 392, 56)
  rect(c, '#4a4e4c', 42, 500, 22, 84, 5)
}))

// Windows behind wire, in a frame of two
export const grille = () => once('sobu/grille', () => label(640, 400, c => {
  rect(c, '#9da09a', 0, 0, 640, 400)
  for (const x of [16, 328]) {
    rect(c, '#5f6d73', x, 16, 296, 368)
    rect(c, '#77868b', x, 16, 296, 120)
    c.strokeStyle = '#b6bab4'
    c.lineWidth = 2
    for (let i = 10; i < 296; i += 14) {
      c.beginPath()
      c.moveTo(x + i, 16)
      c.lineTo(x + i, 384)
      c.stroke()
    }
    for (let i = 10; i < 368; i += 14) {
      c.beginPath()
      c.moveTo(x, 16 + i)
      c.lineTo(x + 296, 16 + i)
      c.stroke()
    }
  }
}, .15))
// Two sashes with blinds or dark glass
export const sash = () => once('sobu/sash', () => label(512, 224, c => {
  rect(c, '#a8a79b', 0, 0, 512, 224)
  for (const [x, tone] of [[12, '#53626a'], [262, '#3d4a51']] as const) {
    rect(c, tone, x, 12, 238, 200)
    rect(c, '#8fa3ab60', x, 12, 238, 64)
    rect(c, '#c2c1b6', x + (x < 100 ? 228 : 0), 12, 10, 200)
  }
}, .1))

// Large dark screens with a green line, between the stairs of platform 6
export const screen = () => once('sobu/screen', () => label(640, 768, c => {
  rect(c, '#191b1d', 0, 0, 640, 768)
  const shine = c.createLinearGradient(0, 0, 640, 380)
  shine.addColorStop(0, '#39424a')
  shine.addColorStop(.5, '#1e252b')
  shine.addColorStop(1, '#333b43')
  c.fillStyle = shine
  c.fillRect(34, 34, 572, 356)
  txt(c, '真空管堂', 320, 190, 84, '#f0b55a', 800)
  txt(c, 'VACUUM TUBES & AMPS', 320, 270, 36, '#d8c7a6')
  rect(c, '#3ecf6d', 0, 430, 640, 16)
  rect(c, '#3ecf6d', 0, 730, 640, 26)
}, .35))

export const brick = () => once('sobu/brick', () => label(512, 256, c => {
  rect(c, '#b9a99a', 0, 0, 512, 256)
  for (let j = 0; j < 8; j++) for (let i = -1; i < 8; i++) {
    rect(c, ['#8a3f35', '#964a3d', '#7c362e'][(i * 2 + j * 3 + 6) % 3], i * 64 + (j % 2) * 32 + 2, j * 32 + 2, 60, 28)
  }
}))
export const orangeTile = () => once('sobu/orange', () => label(256, 512, c => {
  rect(c, '#e8d9c6', 0, 0, 256, 512)
  for (let j = 0; j < 16; j++) for (let i = 0; i < 8; i++) rect(c, (i * 5 + j * 3) % 4 ? '#d2562f' : '#dd6a3f', i * 32 + 1, j * 32 + 1, 30, 30)
}))
export const timber = () => once('sobu/timber', () => label(512, 512, c => {
  rect(c, '#b98f63', 0, 0, 512, 512)
  for (let x = 0; x < 512; x += 42) {
    rect(c, ['#c39a6c', '#ab8157', '#bb9265', '#b38a5e'][(x / 42 * 3) % 4 | 0], x, 0, 40, 512)
    for (let k = 0; k < 5; k++) rect(c, '#8d673f38', x + 4 + k * 7, (k * 97) % 130, 2, 300 + (k * 41) % 150)
    rect(c, '#7b5836', x + 40, 0, 2, 512)
  }
}))

// Glass front of a lift with the board above its doors
export const liftSign = (letter: string) => once('sobu/lift sign/' + letter, () => label(512, 512, c => {
  rect(c, '#f9faf5', 0, 0, 512, 512)
  c.fillStyle = '#3360b2'
  c.beginPath()
  c.arc(226, 176, 138, 0, 7)
  c.fill()
  rect(c, white, 150, 160, 152, 120, 8)
  for (const x of [188, 226, 264]) {
    rect(c, '#3360b2', x - 11, 196, 22, 70, 6)
    c.beginPath()
    c.arc(x, 184, 10, 0, 7)
    c.fill()
  }
  txt(c, '↑↓', 226, 104, 72, white, 800)
  c.strokeStyle = '#3360b2'
  c.lineWidth = 12
  c.beginPath()
  c.arc(428, 96, 52, 0, 7)
  c.stroke()
  txt(c, letter, 428, 100, 72, '#3360b2', 800)
  txt(c, 'エレベーター', 256, 378, 66, ink, 800)
  txt(c, 'Elevator', 256, 452, 44)
}, .55))
export const liftDoor = () => once('sobu/lift door', () => label(384, 768, c => {
  rect(c, '#b4b9b7', 0, 0, 384, 768)
  for (const x of [14, 196]) {
    rect(c, '#ced3d0', x, 12, 174, 756)
    rect(c, '#3e4b52', x + 52, 130, 70, 330, 10)
    rect(c, '#8299a4', x + 58, 140, 20, 310, 6)
  }
  rect(c, '#fbbd00', 74, 510, 236, 96, 6)
  txt(c, '点検中', 192, 562, 64, '#1b1b18', 800)
}, .15))

// Dark posts on both sides of the escalators at the end of the concourse
export const postBoard = (number: 3 | 4) => once('sobu/post/' + number, () => label(256, 1280, c => {
  const {line} = {3: {line: 'yamanote'}, 4: {line: 'keihin'}}[number] as {line: 'yamanote' | 'keihin'}
  rect(c, '#2b2f35', 0, 0, 256, 1280)
  txt(c, bound[number].short, 128, 330, 84, white, 800)
  txt(c, '方面', 128, 418, 62, white)
  badge(c, line, lines[line].no, 128, 560, 130)
  rect(c, lines[line].color, 24, 690, 208, 20)
  txt(c, String(number), 128, 800, 150, white, 800)
  txt(c, lines[line].ja, 128, 912, lines[line].ja.length > 4 ? 40 : 58, white)
}, .3))

// The first of the places that the trains of a track go to
const first = (number: 1 | 2 | 3 | 4) => bound[number].short.split('・')[0]

// On a slim board beside the column at the head of the stairs: the tracks below, the
// other ones and the way out
export const headBoard = ({tracks}: Island) => once('sobu/head/' + tracks[1].number, () => label(256, 1664, c => {
  const pair = [tracks[1], tracks[-1]].sort((a, b) => a.number - b.number), west = pair[0].number === 1
  rect(c, '#2b2f35', 0, 0, 256, 1664)
  txt(c, '2F', 80, 84, 84, white, 800)
  txt(c, '↖', 190, 80, 100, white, 800)
  txt(c, first(pair[0].number) + '方面', 128, 214, 52, white, 800)
  for (const [i, {number, line}] of pair.entries()) {
    const y = 350 + i * 160
    rect(c, lines[line].color, 20, y - 66, 216, 132)
    txt(c, String(number), 70, y + 4, 120, white, 800)
    badge(c, line, lines[line].no, 176, y, 92)
  }
  rect(c, '#f7f8f2', 0, 640, 256, 196)
  txt(c, west ? '←' : '↑', 62, 738, 96, ink, 800)
  txt(c, west ? '3・4' : '1・2', 168, 738, 76, ink, 800)
  rect(c, '#fbc400', 0, 836, 256, 210)
  txt(c, '←', 62, 940, 96, ink, 800)
  txt(c, '出口', 168, 940, 74, ink, 800)
}, .3))

// Over the hall before the stairs to platform 1/2, for those who come from the east: the
// escalators to platform 3/4 on the left and these stairs, and the way out behind them
export const choiceBoard = ({tracks}: Island) => once('sobu/choice', () => label(2048, 208, c => {
  rect(c, '#23282a', 0, 0, 2048, 208)
  rect(c, '#f7f8f2', 12, 12, 690, 184)
  txt(c, '←', 88, 100, 150, ink, 800)
  txt(c, 'エスカレーター', 292, 78, 42, ink, 800)
  txt(c, 'Escalator', 292, 138, 34)
  txt(c, '3・4', 538, 74, 92, ink, 800)
  txt(c, first(3) + '方面', 538, 150, 40, ink)
  txt(c, '↖', 790, 100, 150, white, 800)
  rect(c, '#f7f8f2', 872, 12, 950, 184)
  txt(c, first(1) + '方面', 1010, 66, 58, ink, 800)
  txt(c, 'for Ueno', 974, 146, 34)
  rect(c, ink, 1090, 120, 62, 52, 6)
  txt(c, '2F', 1121, 148, 36, white)
  for (const [i, {number, line}] of [tracks[1], tracks[-1]].sort((a, b) => a.number - b.number).entries()) {
    const x = 1216 + i * 306
    txt(c, String(number), x, 100, 128, ink, 800)
    rect(c, lines[line].color, x + 50, 30, 18, 142)
    txt(c, lines[line].ja, x + 158, 74, lines[line].ja.length > 4 ? 32 : 46, ink, 800)
    txt(c, lines[line].en, x + 158, 136, 20)
  }
  rect(c, '#fbc400', 1834, 12, 202, 184)
  txt(c, '↩', 1886, 100, 110, ink, 800)
  txt(c, '出口', 1980, 100, 50, ink, 800)
}, .9))

// On a white pillar: the four tracks below, one above the other
export const pillarBoard = () => once('sobu/pillar', () => label(768, 1152, c => {
  rect(c, '#f4f5f0', 0, 0, 768, 1152)
  txt(c, '←', 130, 110, 190, ink, 800)
  for (const [i, number] of ([1, 2, 3, 4] as const).entries()) {
    const line = number % 3 === 1 ? 'keihin' : 'yamanote', y = 330 + i * 214
    txt(c, String(number), 120, y + 6, 190, ink, 800)
    rect(c, lines[line].color, 226, y - 62, 44, 124)
    txt(c, bound[number].short + '方面', 500, y - 32, 62, ink, 800)
    txt(c, lines[line].ja, 500, y + 38, 46, ink)
    if (i < 3) rect(c, '#b9bcb6', 40, y + 106, 688, 3)
  }
}, .3))

// White panels around the works
export const hoarding = (door: boolean) => once('sobu/hoarding/' + door, () => label(512, 768, c => {
  rect(c, '#dfe5ea', 0, 0, 512, 768)
  for (const x of [0, 254, 508]) rect(c, '#9aa4ab', x, 0, 4, 768)
  rect(c, '#b4bdc3', 0, 0, 512, 10)
  rect(c, '#8b949a', 0, 744, 512, 24)
  if (door) {
    for (const x of [14, 268]) {
      c.strokeStyle = '#939da4'
      c.lineWidth = 8
      c.strokeRect(x, 50, 230, 690)
      rect(c, '#939da4', x, 390, 230, 8)
    }
    rect(c, '#3d4448', 238, 400, 14, 44, 5)
    return
  }
  rect(c, '#fbfaf2', 300, 190, 160, 216)
  rect(c, '#c7331f', 300, 190, 160, 46)
  txt(c, '改良工事中', 380, 214, 28, white, 800)
  for (let k = 0; k < 4; k++) rect(c, '#7c8487', 318, 256 + k * 32, 124 - (k % 2) * 30, 10)
}))

// The screen of photographs along the wall over the seats
export const landscape = (i: number) => once('sobu/landscape/' + i % 4, () => label(640, 384, c => {
  const [sky, hill, ground] = [['#8fc1e4', '#4f7f9c', '#5f8f4e'], ['#f0c48a', '#9c5a3c', '#c2703a'], ['#b8d6e6', '#6b7f9f', '#3f6f8f'], ['#9fd0d8', '#3f7a55', '#a9b95a']][i % 4]
  const air = c.createLinearGradient(0, 0, 0, 240)
  air.addColorStop(0, sky)
  air.addColorStop(1, '#f3efe2')
  c.fillStyle = air
  c.fillRect(0, 0, 640, 384)
  c.fillStyle = hill
  c.beginPath()
  c.moveTo(0, 230)
  for (const [x, y] of [[120, 150 + i * 9], [210, 190], [340, 90 + i * 14], [470, 180], [560, 150], [640, 210], [640, 384], [0, 384]]) c.lineTo(x, y)
  c.fill()
  rect(c, ground, 0, 262, 640, 122)
  for (let k = 0; k < 90; k++) rect(c, k % 2 ? '#ffffff30' : '#00000020', (k * 73) % 640, 266 + (k * 37) % 112, 30, 5)
  rect(c, '#f7f6ee', 0, 340, 640, 44)
  txt(c, ['高原の夏', '紅葉の谷', '朝の湖', '里山の春'][i % 4], 150, 363, 32, ink, 800)
}, .12))
export const restAd = () => once('sobu/long ad', () => label(1792, 320, c => {
  rect(c, '#26282b', 0, 0, 1792, 320)
  const cup = (x: number, tint: string) => {
    c.fillStyle = '#f4f1e6'
    c.beginPath()
    c.arc(x, 160, 122, 0, 7)
    c.fill()
    c.fillStyle = tint
    c.beginPath()
    c.arc(x, 160, 92, 0, 7)
    c.fill()
  }
  cup(170, '#5a3322')
  cup(420, '#e0b35a')
  cup(1620, '#a8452f')
  txt(c, '喫茶 回路', 1020, 128, 124, '#f4ead2', 800)
  txt(c, 'COFFEE · PUDDING · TOAST', 1020, 236, 48, '#cbbf9f')
}, .35))

// Boards along the parapet of the stairs on platform 5, for those who come from the concourse
export const parapetBoard = (kind: 'arrow' | 'route' | 'other' | 'lift') => once('sobu/parapet/' + kind, () => label(kind === 'arrow' ? 640 : 768, 448, c => {
  const w = kind === 'arrow' ? 640 : 768
  if (kind === 'arrow' || kind === 'route') {
    rect(c, '#2b2d2e', 0, 0, w, 448)
    if (kind === 'arrow') {
      txt(c, '←', 150, 226, 200, white, 800)
      txt(c, '5', 400, 236, 320, white, 800)
      rect(c, '#ffd400', 540, 60, 40, 330)
    } else {
      txt(c, '御茶ノ水・新宿方面', 384, 110, 92, white, 800)
      txt(c, 'for Ochanomizu & Shinjuku', 384, 186, 46, white)
      txt(c, '総武線', 210, 300, 92, white, 800)
      txt(c, 'Sōbu Line', 210, 374, 46, white)
    }
    return
  }
  rect(c, '#f4f4ee', 0, 0, w, 448)
  rect(c, '#c7271d', 0, 0, w, 96)
  txt(c, 'ご案内', 384, 52, 64, white, 800)
  for (const [i, t] of (kind === 'other' ? ['千葉方面へは', '線路の反対側の', '6番線です。'] : ['1階へは', '奥のエレベーターを', 'ご利用ください。']).entries()) {
    txt(c, t, 384, 166 + i * 92, 66, i === 2 && kind === 'other' ? '#b3231a' : ink, 800)
  }
}, .3))
// On the wall above the way from the concourse: platform 5 and the way out
export const hallSign = (exit: boolean) => once('sobu/hall sign/' + exit, () => label(1024, 240, c => {
  rect(c, '#f2d21b', 0, 0, 1024, 240)
  c.strokeStyle = '#d2b00c'
  c.lineWidth = 6
  c.strokeRect(6, 6, 1012, 228)
  if (exit) {
    txt(c, '昭和通り改札', 560, 88, 74, ink, 800)
    txt(c, 'Shōwa-dōri Gate', 560, 152, 36)
    txt(c, '→', 896, 120, 150, ink, 800)
    rect(c, ink, 526, 184, 68, 42, 6)
    txt(c, '1F', 560, 206, 32, '#f2d21b')
  } else {
    txt(c, '5', 110, 126, 190, ink, 800)
    txt(c, '御茶ノ水・新宿方面', 530, 76, 74, ink, 800)
    txt(c, 'for Ochanomizu & Shinjuku', 530, 136, 36)
    txt(c, '総武線  Sōbu Line', 470, 196, 42)
    rect(c, ink, 924, 176, 72, 46, 6)
    txt(c, '3F', 960, 200, 34, '#f2d21b')
  }
}, .25))
