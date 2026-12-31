import { Group } from 'three'
import { islands, islandSpan, midline, stairs, subway, type Island } from './layout'
import { box, label, once, paint, rod } from './parts'
import { badge, bound, lines, rect, sheet, txt, white } from './stationArt'
import { posters } from './stationPrint'
import { concrete, paving } from './surface'

const {south, north, west, east, height} = subway
const floor = stairs.floor
const ceiling = floor + height
const middle = (south + north) / 2
const length = west - east, centre = (west + east) / 2

function tiles() {
  return label(768, 1230, c => {
    rect(c, '#8f8b80', 0, 0, 768, 1230)
    const w = 768 / 10, h = 1230 / 16
    for (let y = 0; y < 16; y++) for (let x = 0; x < 10; x++) {
      const tone = (x * 7 + y * 13 + x * y * 5) % 9
      rect(c, y === 6 ? lines.yamanote.color : y === 7 ? lines.keihin.color :
        y === 15 ? '#5d5b56' : `hsl(${43 + tone},17%,${80 + tone * .7}%)`,
        x * w + 2, y * h + 2, w - 4, h - 4)
      rect(c, '#ffffff38', x * w + 3, y * h + 3, w - 7, 4)
    }
  })
}

// Both exits are shut for the works, so the passage only joins the platforms.
export function shutter(ja: string, en: string) {
  return label(1536, 1230, c => {
    rect(c, '#9da19d', 0, 0, 1536, 1230)
    for (let y = 214; y < 1230; y += 17) {
      rect(c, '#c4c7c0', 0, y, 1536, 6)
      rect(c, '#6d716e', 0, y + 12, 1536, 5)
    }
    rect(c, '#ffc400', 0, 0, 1536, 198)
    rect(c, '#1b1b18', 0, 198, 1536, 16)
    txt(c, ja, 768, 82, 112, '#1b1b18', 800)
    txt(c, en, 768, 164, 42, '#1b1b18')
    rect(c, '#fbfaf2', 448, 520, 640, 372, 8)
    rect(c, '#c7331f', 448, 520, 640, 74, 8)
    txt(c, '改良工事中', 768, 559, 50, white, 800)
    txt(c, 'この先 通り抜けできません', 768, 667, 46)
    txt(c, 'Closed for construction', 768, 735, 38)
    txt(c, 'のりかえは階段をご利用ください', 768, 827, 32, '#4c4c48')
  })
}

function platformSign({tracks}: Island) {
  return label(1536, 290, c => {
    rect(c, '#f8f8f1', 0, 0, 1536, 290)
    const pair = [tracks[1], tracks[-1]].sort((a, b) => a.number - b.number)
    pair.forEach(({number, line}, i) => {
      const x = i * 768
      rect(c, '#171a1c', x + 14, 18, 146, 254)
      rect(c, lines[line].color, x + 160, 18, 18, 254)
      txt(c, String(number), x + 87, 153, 190, white, 800)
      badge(c, line, lines[line].no, x + 262, 145, 128)
      c.textAlign = 'left'
      c.textBaseline = 'alphabetic'
      c.fillStyle = '#171a1c'
      c.font = '800 66px Arial, "BIZ UDGothic", Meiryo, sans-serif'
      c.fillText(lines[line].ja, x + 344, 112)
      c.font = '700 40px Arial, "BIZ UDGothic", Meiryo, sans-serif'
      c.fillText(bound[number].ja + ' 方面', x + 344, 176, 410)
      c.font = '600 29px Arial'
      c.fillText(bound[number].en, x + 344, 226, 410)
    })
  }, .55)
}

// A tiled passage below the tracks, linking the stairs of both platforms.
export async function buildUnderpass(root: Group) {
  const g = new Group()
  g.name = 'subway'
  root.add(g)
  const cast = concrete('concrete_floor', 0x8c8f90, .9, .6)
  const ground = once('deck/floor', () => concrete('concrete_floor', 0xbcd8ff, .68, .6, 'floor'))
  const white1 = paint(0xd9d8cf, .74, .04)
  const steel = paint(0x999997, .3, .78)
  const dark = paint(0x3d4142, .7, .3)
  const yellow = paint(0xe0ab26, .55, .08)
  const tube = paint(0xf2f6ee, .5, 0, 3)
  const wall = tiles()
  const bays = 12, bay = length / bays

  box(g, cast, centre, floor - .14, middle, length + .6, .26, north - south + .6)
  paving(g, ground, centre, middle, length, north - south, 3.54, floor)
  // The tiles of each side are laid from their own platform.
  box(g, steel, midline, floor + .002, middle, .11, .006, north - south)
  box(g, white1, centre, ceiling + .09, middle, length + .6, .18, north - south + .6)
  box(g, cast, centre, floor + height / 2, south - .15, length + .6, height + .2, .24)
  for (let i = 0; i < bays; i++) {
    sheet(g, wall, east + (i + .5) * bay, floor + height / 2, south, bay, height)
    if (i) box(g, dark, east + i * bay, ceiling - .012, middle, .025, .024, north - south)
  }
  // The north wall opens at the foot of each flight of stairs.
  const openings = islands.map(({x}) => x)
  for (const [from, to] of [[east, openings[1] - 1.05], [openings[1] + 1.05, openings[0] - 1.05], [openings[0] + 1.05, west]]) {
    const width = to - from, x = (from + to) / 2
    box(g, cast, x, floor + height / 2, north + .13, width, height + .2, .25)
    const panels = Math.max(1, Math.round(width / bay))
    for (let i = 0; i < panels; i++) {
      sheet(g, wall, from + (i + .5) * width / panels, floor + height / 2, north, width / panels, height, Math.PI)
    }
    if (width > 2) rod(g, steel, from + .25, floor + .88, north - .075, to - .25, floor + .88, north - .075, .022, 10)
  }
  rod(g, steel, east + .25, floor + .88, south + .075, west - .25, floor + .88, south + .075, .022, 10)

  // Tactile guidance branches from the middle of the passage to each stair.
  const plate = (x: number, z: number, w: number, d: number) => box(g, yellow, x, floor + .004, z, w, .009, d)
  plate(-islandSpan / 2, middle - .4, islandSpan, .29)
  for (const x of openings) {
    plate(x, (middle + north) / 2 - .06, .29, north - middle + .22)
    plate(x, north - .16, 1.7, .29)
  }
  for (const s of [south + .1, north - .1]) box(g, dark, centre, floor + .003, s, length, .005, .09)

  for (let i = 0; i < 6; i++) {
    const x = east + (i + .5) * length / 6
    box(g, white1, x, ceiling - .035, middle, 1.42, .07, .3)
    for (const s of [-1, 1]) box(g, tube, x, ceiling - .08, middle + s * .07, 1.32, .03, .045)
  }
  for (const z of [middle - 1.04, middle + 1.04]) {
    rod(g, steel, east, ceiling - .1, z, west, ceiling - .1, z, .034, 8)
  }

  // Shutters at either end carry the names of the exits.
  const ends: [number, string, string][] = [
    [west, '電気街口', 'Electric Town Exit'], [east, '昭和通り口', 'Shōwa-dōri Exit'],
  ]
  for (const [x, ja, en] of ends) {
    const s = x === west ? 1 : -1
    box(g, cast, x + s * .15, floor + height / 2, middle, .24, height + .2, north - south + .5)
    sheet(g, shutter(ja, en), x - s * .006, floor + height / 2, middle, north - south, height, -s * Math.PI / 2)
    for (const z of [south + .05, north - .05]) box(g, steel, x - s * .04, floor + height / 2, z, .08, height, .1)
  }

  for (const island of islands) {
    const {x} = island
    const sign = platformSign(island)
    for (const s of [-1, 1]) box(g, steel, x + s * 1.01, floor + height / 2, north - .012, .13, height, .07)
    // Above the foot of the stairs, and hung across the way from the other side.
    box(g, dark, x, ceiling - .21, north - .02, 1.86, .37, .06)
    sheet(g, sign, x, ceiling - .21, north - .054, 1.82, .344, Math.PI)
    const s = -island.inner
    const hung = x - s * 2.3
    box(g, dark, hung, ceiling - .24, middle, .07, .37, 1.86)
    sheet(g, sign, hung - s * .039, ceiling - .24, middle, 1.82, .344, -s * Math.PI / 2)
    const back = islands[islands.length - 1 - islands.indexOf(island)]
    sheet(g, platformSign(back), hung + s * .039, ceiling - .24, middle, 1.82, .344, s * Math.PI / 2)
    // The slab above the last steps slopes down to the passage.
    const rise = -1.72 - ceiling, run = stairs.opening + .1 - north
    box(g, white1, x, (ceiling - 1.72) / 2 + .055, north + run / 2, 1.94, .1, Math.hypot(rise, run) + .12,
      -Math.atan2(rise, run))
  }

  const prints = await posters()
  for (let i = 0; i < 4; i++) {
    const x = -islandSpan / 2 + (i - 1.5) * 2.3
    box(g, steel, x, floor + 1.4, south + .018, .84, 1.17, .035)
    sheet(g, prints[(i + 1) % prints.length], x, floor + 1.4, south + .038, .78, 1.1)
  }
}
