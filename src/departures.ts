import type { Group, Material } from 'three'
import { box, label, once, paint, rod, signFaceDepth, slab } from './parts'
import { group, rect, sheet, txt, type Route } from './stationArt'

// The boards with the next trains and the clocks beside them, after photographs
// of the station. A grey plate names the track. Below it, lamps show the trains
// on a matrix of 192 by 32 dots behind dark glass.
// Sizes over the platforms of the line overhead, and the larger ones below.
export const board = {w: 1.27, h: .43, plate: .171}
export const wideBoard = {w: 1.5, h: .535, plate: .222}
export const dial = {w: .44, h: .36}
export const wideDial = {w: .54, h: .47}
const rim = .007

const shell = paint(0xa9aeab, .41, .65)
const bezel = paint(0x4b4a48, .55, .3)
const hand = paint(0x191e1e, .47)

// Characters of 16 rows, written as hexadecimal digits. They come from the
// Shinonome fonts, which are in the public domain. The figures are drawn here.
type Font = {step: number, glyphs: Record<string, string>}
const wide: Font = {step: 16, glyphs: {
  山: '008000800080008000802082208220822082208220822082208220823ffe0000', 手: '000800300fc00080008000803ffe0080008000807fff00800080008000800180',
  線: '081008200afc728414fc08840c8412fc7d1008122dfc2a582a542a9249110830', 約: '084008400a40727e148208820d0212427d22091228122a022902290248040818',
  分: '03e00020042004100810080810042ff241110110011002100210041008101060', 後: '084008481088131024d0442408420bfd104110fc3188564810301070118c1603',
  大: '008000800080008000807fff0080008001400140022002200410080810046003', 宮: '010001007ffe40024ff2081008100ff0010002001ff81008100810081ff80000',
  南: '008000807fff008000801ffc1224114417f4108410841ffc108410841084108c', 浦: '102408220fff0020402023fe222202220bfe0a22122213fe2222222242224226',
  和: '010006003c7e0442044204427fc20c420e42154214c22442447e040004000400', 船: '043c08041f24112419241544154213821d7d71441944154415442144217c4300',
  磯: '00a47ea4137810a410aa117d27e43c2227ff6494249424c83d29011502230441', 子: '00001ff80008001000200040008000807fff0080008000800080008000800180',
  中: '0080008000803ffe208220822082208220823ffe008000800080008000800080', 野: '00003ffe290429483f30291029ff3f12081408187f10081008100f1070100030',
  千: '000800301fc000800080008000807fff00800080008000800080008000800080', 葉: '02107fff021004903ffe049004f0040007fc00807fff01c002a00c9870870080',
}}
const slim: Font = {step: 12, glyphs: {
  各: '0800f81081082904604600901081083fcd0a1081081081f8', 駅: '000fbea22a22f22a3ef28a28a28fa80a40a4aa48a28a2341',
  停: '1101fe10010027c2442447ffb01b0127c210210210210230', 車: '040ffe0400407fc4444447fc4444447fc040ffe040040040',
  上: '04004004004004004004007c040040040040040040040ffe', 野: '000ffcac8ac8fb0a90a90afef94218218f90210210390e30',
  池: '41025025005085c85c4741d41d405425425445844084283e', 袋: '15014814823e7e0a10a1020a246246ffe0a40a4318dc8306',
  東: '040ffe0400407fc4444447fc4444447fc0e00e0358c46040', 京: '040ffe0003f82082082082083f80400402482442444440c0',
  品: '0003f02102102102102103f0000fbe8a28a28a28a28a2fbe', 川: '202222222222222222222222222222222222222422402802',
  '・': '000000000000000000000180180000000000000000000000',
}}
const big: Font = {step: 13, glyphs: {
  0: '0003f07f8c0cc0cc0cc0cc0cc0cc0cc0cc0cc0c7f83f0000', 1: '0000c01c07c04c00c00c00c00c00c00c00c00c03f03f0000',
  2: '0003f07f8c0cc0c00c0180300600c0180300600ffcffc000', 3: '0003f07f8c0c00c00c0181f01f001800c00cc0c7f83f0000',
  4: '0000300700700f00b01b0330630c30ffcffc030030030000', 5: '000ffcffcc00c00c00ff0ff800c00c00cc0cc0c7f83f0000',
  6: '0003f07f8c0cc00c00df0ff8c0cc0cc0cc0cc0c7f83f0000', 7: '000ffcffcc0c00c0180180300300600600c00c00c00c0000',
  8: '0003f07f8c0cc0cc0c6183f07f8c0cc0cc0cc0c7f83f0000', 9: '0003f07f8c0cc0cc0cc0cc0c7fc3ec00c00cc0c7f83f0000',
  ':': '000000000000c00c00000000000000c00c00000000000000',
}}
// The last one is 方面, one character above the other.
const small: Font = {step: 8, glyphs: {
  2: '00003c66c30303060c183060c0ffff00', 6: '00003c66c3c0c0dcf6c3c3c3c3663c00', 面: '10fe203c24448c00fe10feaabaaafe00',
}}
const narrow: Record<string, number> = {'・': 10, ':': 5}

const green = '#4dff6a', amber = '#ff8a2a', red = '#ff3b2e'
type Lamps = {
  print: (font: Font, words: string, x: number, y: number, color: string) => void
  fill: (x: number, y: number, w: number, h: number, color: string) => void
}
export type Screen = (lamps: Lamps) => void

// Two or three characters are spread over the space for four.
function printBound({print}: Lamps, words: string, middle: number, y: number) {
  const step = words.length === 2 ? 32 : 24
  const from = middle - ((words.length - 1) * step + 16) / 2
  ;[...words].forEach((char, i) => print(wide, char, from + i * step, y, amber))
}

export const stopping = (trains: {time: string, last: string}[]): Screen => lamps => trains.forEach(({time, last}, i) => {
  lamps.print(slim, '各駅停車', 0, 16 * i, green)
  lamps.print(big, time, 52, 16 * i, green)
  printBound(lamps, last, 152, 16 * i)
})

export const circling = (to: string, minutes: string[]): Screen => ({print}) => minutes.forEach((wait, i) => {
  const y = 16 * i
  print(wide, '山手線', 8, y, amber)
  print(wide, '約', 56, y, green)
  print(small, wait, 72, y, green)
  print(wide, '分後', 80, y, green)
  print(slim, to, 114, y, amber)
  print(small, '面', 173, y, amber)
})

// The second row shows the trains on their way over the last three stations.
export const approaching = (time: string, last: string, trains: number[]): Screen => lamps => {
  const {print, fill} = lamps
  print(slim, '各駅停車', 0, 0, green)
  printBound(lamps, last, 90, 0)
  print(big, time, 134, 0, green)
  fill(0, 25, 180, 2, green)
  for (const x of [41, 89, 137, 185]) {
    const here = x === 185
    fill(x - 6, 22, 12, 8, here ? red : green)
    fill(x - 4, 24, 8, 4, here ? amber : '#0f0d0e')
  }
  for (const x of trains) {
    fill(x - 7, 17, 14, 4, amber)
    fill(x - 5, 16, 12, 1, amber)
  }
  for (let i = 0; i < 4; i++) fill(181 + i, 17 + i, 8 - 2 * i, 1, red)
}

const lamps = (screen: Screen) => {
  const dot = 5
  return label(1230, 242, c => {
    rect(c, '#070809', 0, 0, 1230, 242)
    rect(c, '#0f0d0e', 135, 41, 192 * dot, 32 * dot)
    const fill: Lamps['fill'] = (x, y, w, h, color) => {
      for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) {
        rect(c, color, 135 + (x + i) * dot, 41 + (y + j) * dot, dot - 1, dot - 1)
      }
    }
    const print: Lamps['print'] = ({step, glyphs}, words, x, y, color) => {
      for (const char of words) {
        const rows = glyphs[char], digits = rows.length / 16
        for (let j = 0; j < 16; j++) {
          const bits = parseInt(rows.slice(j * digits, (j + 1) * digits), 16)
          for (let i = 0; i < 4 * digits; i++) if (bits >> 4 * digits - 1 - i & 1) fill(x + i, y + j, 1, 1, color)
        }
        x += narrow[char] ?? step
      }
    }
    screen({print, fill})
  }, 2.7)
}

// The number stands on the side of the track. The line and the destination
// lean on the coloured bar from both sides.
const heading = ({number, color, code, ja, note = '', en, to, toEn}: Route, right: boolean) => label(1230, 166, c => {
  const at = (x: number, w = 0) => right ? 1230 - x - w : x
  const sans = '"Helvetica Neue", Arial, "Hiragino Sans", "BIZ UDGothic", Meiryo, sans-serif'
  const write = (words: string, x: number, y: number, size: number, before: boolean, weight = 500) => {
    c.fillStyle = '#e4e6e4'
    c.textAlign = before === right ? 'left' : 'right'
    c.textBaseline = 'middle'
    c.font = `${weight} ${size}px ${sans}`
    c.fillText(words, at(x), y)
    return c.measureText(words).width
  }
  rect(c, '#454e53', 0, 0, 1230, 166)
  txt(c, String(number), at(80), 88, 156, '#e4e6e4', 500, sans)
  // The remark follows the name, whichever end is at the bar.
  const [first, second] = right ? [ja, note] : [note, ja]
  const size = (words: string) => words === note ? 44 : 62
  const width = first ? write(first, 564, 54, size(first), true) : 0
  if (second) write(second, 564 - width, 54, size(second), true)
  write(en, 564, 113, 38, true, 400)
  rect(c, color, at(585, 60), 26, 60, 54, 5)
  rect(c, '#f1f2ee', at(590, 50), 31, 50, 44, 3)
  txt(c, code, at(615), 54, 33, '#121820', 700, sans)
  rect(c, color, at(585, 60), 84, 60, 82)
  write(to.replace('・', '･') + '方面', 664, 46, 44, false)
  write(toEn, 664, 90, 29, false, 400)
}, .5)

// Both faces keep the number on the side of the same track.
export type Print = {head: Material, lamps: Material}
export function printDepartures(route: Route, screen: Screen, right: boolean) {
  const show = lamps(screen)
  return [right, !right].map((side): Print => ({head: heading(route, side), lamps: show}))
}

export function departureBoard(g: Group, [front, rear]: Print[], {w, h, plate} = board) {
  slab(g, shell, 0, 0, 0, w, h, .2, .006)
  for (const [dir, {head, lamps}] of [[1, front], [-1, rear]] as const) {
    const turn = dir > 0 ? 0 : Math.PI, high = h - 2 * rim - plate
    for (const face of [head, lamps]) face.setValues(signFaceDepth)
    sheet(g, head, 0, h / 2 - rim - plate / 2, dir * .104, w - 2 * rim, plate, turn)
    sheet(g, lamps, 0, -h / 2 + rim + high / 2, dir * .104, w - 2 * rim, high, turn)
  }
}

// Station clocks have a wide dial with rounded corners. Marks and figures keep
// their true direction but follow the shape of the dial.
const dialFace = (color: string, glow: number) => once('clock/' + color, () => label(516, 420, c => {
  rect(c, '#4b4a48', 0, 0, 516, 420)
  rect(c, color, 26, 26, 464, 368, 56)
  const around = (minute: number, w: number, h: number) => {
    const a = minute * Math.PI / 30, r = 1 / Math.hypot(Math.sin(a) / w, Math.cos(a) / h)
    return [258 + r * Math.sin(a), 210 - r * Math.cos(a)]
  }
  c.fillStyle = '#1a1c18'
  for (let i = 0; i < 60; i++) {
    const [x, y] = around(i, 203, 166)
    if (i % 5 === 0) c.fillRect(x - 6, y - 6, 12, 12)
    else {
      c.save()
      c.translate(x, y)
      c.rotate(i * Math.PI / 30)
      c.fillRect(-1.5, -5, 3, 10)
      c.restore()
    }
  }
  for (let i = 1; i <= 12; i++) {
    const [x, y] = around(5 * i, 170, 134)
    txt(c, String(i), x, y + 2, 54, '#1a1c18', 700, 'Superclarendon, Clarendon, Rockwell, Georgia, serif')
  }
}, glow))

export function clock(g: Group, lit: boolean, top: number, {w, h} = dial) {
  const size = h / dial.h
  const face = lit ? dialFace('#b2e60c', .62) : dialFace('#e9ebe4', .2)
  face.setValues(signFaceDepth)
  rod(g, bezel, 0, h / 2, 0, 0, top, 0, .02)
  slab(g, bezel, 0, 0, 0, w, h, .19, .008)
  for (const dir of [1, -1]) {
    const front = group(g, 0, 0, dir * .099, dir > 0 ? 0 : Math.PI)
    sheet(front, face, 0, 0, 0, w - .01, h - .01)
    for (const [turn, length, wide] of [[17.4 / 12, .108, .013], [24 / 60, .16, .01]]) {
      const a = turn * 2 * Math.PI, from = (length / 2 - .022) * size
      box(front, hand, from * Math.sin(a), from * Math.cos(a), .008, wide * size, length * size, .004, 0, 0, -a)
    }
    rod(front, hand, 0, 0, .004, 0, 0, .014, .009)
  }
}
