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

export const trackBoard = (number: Upper) => once('board/' + number, () => label(1536, 430, c => {
  rect(c, '#23282a', 0, 0, 1536, 430)
  rect(c, yellow, 1150, 40, 40, 350)
  txt(c, String(number), 1360, 226, 350, white)
  txt(c, towards[number].long + ' 方面', 584, 126, number === 5 ? 88 : 94, white)
  txt(c, towards[number].en, 584, 232, 60, white)
  txt(c, '総武線  Sōbu Line', 584, 336, 66, yellow)
}, .7))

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

export const barrierSign = () => once('barrier', () => label(1024, 512, c => {
  rect(c, '#f7f6ef', 0, 0, 1024, 512)
  for (const y of [0, 452]) {
    rect(c, '#ffc400', 0, y, 1024, 60)
    c.fillStyle = '#1b1b18'
    for (let i = -1; i < 18; i++) {
      c.beginPath()
      c.moveTo(i * 64, y + 60)
      c.lineTo(i * 64 + 32, y + 60)
      c.lineTo(i * 64 + 64, y)
      c.lineTo(i * 64 + 32, y)
      c.fill()
    }
  }
  txt(c, 'ホーム改良工事中', 512, 146, 104, ink, 800)
  txt(c, 'この先は立ち入りできません', 512, 256, 58)
  txt(c, 'Platform improvement works', 512, 330, 50, '#3a3a36')
  txt(c, 'NO ENTRY', 512, 400, 64, '#c22a1c', 800)
}, .05))
