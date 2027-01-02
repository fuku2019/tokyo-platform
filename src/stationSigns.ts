import { type Group, type Material } from 'three'
import { bracket, sidesOf } from './canopy'
import { climb, columnX, girders as pairs, inValley, islands, isTaken, overhead, passesUnder, roofed, roofHeight, shellLines, sobu, squeeze, taken, type Island, type Side, type Track } from './layout'
import { circling, clock, departureBoard, printDepartures, stopping, wideBoard, wideDial, type Print } from './departures'
import { box, rod, slab, once, paint, label, signFaceDepth } from './parts'
import { badge, bound, group, ink, lines, numberBoard, rect, sheet, txt, white, type Route } from './stationArt'

const silver = paint(0xa9aeab, .41, .65)
const trim = paint(0x494d4e, .49, .46)
const seal = paint(0x191e1e, .47)
const yellow = paint(0xf2c21b, .4, .1)
const beige = paint(0xb3a690, .6, .2)
const red = paint(0xdb1917, .25, .13, .27)
const frame = paint(0xe0ddd2, .44, .28)
// From the middle of a column to its faces along the platform
const face = .135

const neighbours = {
  1: {ja: '御徒町', en: 'Okachimachi', offset: 1},
  [-1]: {ja: '神田', en: 'Kanda', offset: -1},
} as Record<Side, {ja: string, en: string, offset: number}>

// The name board as seen from one side of the platform. North lies to the
// left for a viewer facing east and to the right for one facing west.
function stationName(track: Track, side: Side) {
  const enamel = label(1840, 572, c => {
    const {line, toward} = track
    const {color, no} = lines[line]
    rect(c, '#f0f4ef', 0, 0, 1840, 572)
    badge(c, line, no, 545, 168, 150, 'AKB')
    txt(c, '秋 葉 原', 920, 134, 142)
    txt(c, 'あきはばら', 920, 246, 56)
    txt(c, '秋叶原', 1270, 112, 44, ink, 400)
    txt(c, '아키하바라', 1300, 170, 40, ink, 400, '"Apple SD Gothic Neo","Malgun Gothic",sans-serif')
    // The wards and the city that the fare system puts the station in
    for (const [i, char] of [...'山区'].entries()) {
      rect(c, ink, 1602 + 82 * i, 64, 72, 72, 8)
      rect(c, '#f0f4ef', 1608 + 82 * i, 70, 60, 60, 4)
      txt(c, char, 1638 + 82 * i, 102, 52)
    }
    // The band ends in an arrow towards the next station.
    const right = -side as Side, ahead = toward * right
    c.save()
    if (ahead < 0) {
      c.translate(1840, 0)
      c.scale(-1, 1)
    }
    c.fillStyle = '#1f7a3c'
    c.beginPath()
    c.moveTo(70, 296)
    c.lineTo(1710, 296)
    c.lineTo(1800, 356)
    c.lineTo(1710, 416)
    c.lineTo(70, 416)
    c.fill()
    c.restore()
    rect(c, color, 866, 296, 108, 120)
    txt(c, 'Akihabara', 920, 488, 82)
    for (const end of [-1, 1] as Side[]) {
      const next = neighbours[end * right as Side]
      const x = 920 + end * (end === ahead ? 560 : 680)
      txt(c, next.ja, x, 358, 82, white)
      txt(c, next.en, x, 486, 54)
      if (end === ahead) badge(c, line, no + next.offset, 920 + end * 800, 486, 92)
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

const route = ({number, line}: Track): Route => {
  const {color, code, ja, en} = lines[line], {loop, short, shortEn} = bound[number]
  return {number, color, code, ja, note: loop, en, to: short, toEn: shortEn}
}
// The loop line counts the minutes; the other one gives times of departure.
const screen = ({number, line}: Track) => line === 'yamanote' ? circling(bound[number].short, ['2', '6'])
  : stopping(bound[number].last.map((last, i) => ({last, time: ['17:26', '17:31'][i]})))

// Heights of what a sign can hang from: the roof, a corridor, rails below the girders
// of the line and the entrance hall overhead, or the floor of the halls.
const girders = [...pairs.flatMap(u => [sobu.z - u, sobu.z + u]), ...shellLines].sort((a, b) => a - b)
const spanAt = (island: Island, x: number, z: number) => {
  const i = girders.findIndex(at => at > z)
  if (i < 1 || girders[i] - girders[i - 1] > 9) return null
  const from = girders[i - 1] - .2, to = girders[i] + .2
  // No rail passes through the walls of the stairs.
  return Math.abs(x) < 1.6 && taken(island).some(([a, b]) => a < to && b > from && a > -40 && b - a > 9.9 && !(a > z && b > to + 1.9) && !(b < z && a < from - 1.9)) ? null : [from, to]
}
const roofAt = (island: Island, z: number, at = 0) => (x: number) =>
  roofed(island, z) ? passesUnder(island, z) ? overhead(island, x, z) : roofHeight(island, x, z) : spanAt(island, at, z) ? sobu.underside - .05 : overhead(island, x, z)
function rail(g: Group, island: Island, x: number, z: number, sign = x) {
  const span = spanAt(island, sign, z)
  if (span) box(g, trim, x, sobu.underside - .035, (span[0] + span[1]) / 2, .07, .07, span[1] - span[0])
}

function suspend(parent: Group, name: string, x: number, z: number, w: number, h: number,
    front: Material, back: Material, { casing = trim, y, yaw = 0, grip = .35, posts = false, top }: {casing?: Material, y: number, yaw?: number, grip?: number, posts?: boolean, top: (x: number) => number}) {
  const g = group(parent, x, y + h / 2, z, yaw)
  g.userData.rigid = true
  g.name = name
  const reach = (offset: number) => top(x + offset * Math.cos(yaw)) - g.position.y
  slab(g, casing, 0, 0, 0, w, h, .17, .015)
  for (const dir of [-1, 1]) {
    const offset = dir * w * grip
    const ceiling = reach(offset)
    rod(g, posts ? seal : silver, offset, h/2, 0, offset, ceiling, 0, posts ? .028 : .017)
    rod(g, trim, offset, h/2, 0, offset, h/2 + .074, 0, posts ? .045 : .03)
    box(g, casing, offset, ceiling - .046, 0, .17, .096, .21).name = 'anchor'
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
  // A thin third post in the middle of the large boards. Just off centre, it
  // counts among the right-hand supports that break in 2126.
  if (posts) rod(g, seal, .001, h / 2, 0, .001, reach(0), 0, .012)
  // The power lead is strapped to the right hanger.
  const lead = w * grip - .032
  rod(g, seal, lead, h / 2, 0, lead, reach(w * grip), 0, .008)
}

// Both platforms have a local centre line at x = 0. Hang the two faces along
// the tracks, with Kanda always toward -Z, regardless of the viewing side.
// They hang below the duct along the ridge. Where the roof slopes down to its
// middle, they hang lower, between the two beams.
const nameY = (island: Island, z: number) => inValley(island, z) || passesUnder(island, z) ? 2.13 : 2.33
function suspendName(g: Group, island: Island, z: number, west: Material, east: Material) {
  suspend(g, 'name', 0, z, 2.7, .89, west, east, { casing: seal, y: nameY(island, z), yaw: Math.PI / 2, grip: .486, posts: true, top: roofAt(island, z) })
}

// Departures on both sides of a clock. Each hangs on thin black pipes from the
// roof, or from a rail below the line overhead.
function departureRow(parent: Group, island: Island, at: number, boards: Record<Side, Print[]>) {
  const covered = roofed(island, at), corridor = passesUnder(island, at), bar = corridor ? climb.soffit - .035 : sobu.underside - .105
  // Where the platform narrows, batch.ts draws everything across it closer together
  // but moves rigid parts whole. So the row shrinks to fit between the girders.
  const c = squeeze(island, at), k = Math.min(1, (columnX - .105) * c / (wideDial.w / 2 + .02 + wideBoard.w))
  const size = {w: wideBoard.w * k, h: wideBoard.h * k, plate: wideBoard.plate * k}
  const dial = {w: wideDial.w * k, h: wideDial.h * k}, {w, h} = size, y = lowest + h / 2
  const top = (x: number) => covered ? roofHeight(island, x / c, at) : bar
  if (!covered && !corridor) for (const x of [-1.5, 1.5]) rail(parent, island, x, at, 2)
  const g = group(parent, 0, 0, at)
  g.name = 'row'
  g.userData.rigid = true
  if (!covered) box(g, trim, 0, bar, 0, 3.84, .07, .07)
  for (const side of [-1, 1] as Side[]) {
    const x = side * (dial.w / 2 + .02 + w / 2)
    const sign = group(g, x, y, 0)
    sign.name = 'led'
    departureBoard(sign, boards[side], size)
    for (const end of [-1, 1]) {
      const grip = end * w * .465, ceiling = top(x + grip) - y
      rod(sign, seal, grip, h / 2, 0, grip, ceiling, 0, .018, 6)
      box(sign, trim, grip, ceiling - .046, 0, .12, .096, .12).name = 'anchor'
    }
  }
  const time = group(g, 0, y, 0)
  time.name = 'clock'
  clock(time, true, top(0) - y, dial)
}

// A yellow box with a red button on a plate, fed by a corrugated lead
function button(post: Group, dir: number) {
  const g = group(post, 0, 0, dir * face, dir > 0 ? 0 : Math.PI)
  const print = once('emergency/button', () => label(200, 110, c => {
    rect(c, white, 0, 0, 200, 110)
    rect(c, '#d4060b', 0, 0, 200, 52)
    txt(c, '非常停止', 100, 28, 34, white)
    txt(c, '強く押してください', 100, 82, 21)
  }))
  // The backing covers the rivets of the column.
  box(g, beige, 0, 2, .015, .32, .43, .034)
  slab(g, yellow, 0, 2, .09, .25, .36, .12, .015)
  sheet(g, print, 0, 2.105, .155, .17, .094)
  rod(g, seal, 0, 1.955, .149, 0, 1.955, .162, .062, 16)
  rod(g, red, 0, 1.955, .162, 0, 1.955, .192, .043, 16)
  rod(g, seal, 0, 2.17, .09, .03, 2.33, .06, .022, 6)
  rod(g, seal, .03, 2.33, .06, .05, 2.4, -.02, .022, 6)
}

// The plate that points to the button hangs upright along the outer bracket of the
// roof and leans with it, its red end up.
function stopPlate(post: Group, out: number, dir: number, c: number) {
  const reach = columnX + .55, x = out * (reach - columnX) * c, long = .42, wide = .15
  const slope = Math.atan((bracket(reach + .2) - bracket(reach - .2)) / .4 / c)
  const print = once('emergency/plate', () => label(150, 420, c => {
    rect(c, white, 0, 0, 150, 420)
    rect(c, '#d4060b', 6, 6, 138, 148)
    txt(c, 'STOP', 75, 42, 50, white, 800)
    c.strokeStyle = white
    c.lineWidth = 9
    c.beginPath()
    c.arc(75, 106, 27, 0, 7)
    c.stroke()
    rect(c, white, 62, 93, 26, 26, 5)
    txt(c, '非常停止', 75, 190, 34)
    txt(c, 'ボタン', 75, 228, 34)
    txt(c, 'Emergency', 75, 272, 25)
    txt(c, 'Train Stop', 75, 302, 25)
    txt(c, 'Button', 75, 332, 25)
    c.fillStyle = '#d4060b'
    c.beginPath()
    for (const [x, y] of [[62, 356], [88, 356], [88, 380], [108, 380], [75, 412], [42, 380], [62, 380]]) c.lineTo(x, y)
    c.fill()
  }))
  const low = wide / 2 + .07
  const g = group(post, x + out * low * Math.sin(slope), bracket(reach) - low * Math.cos(slope), dir * .1, dir > 0 ? 0 : Math.PI)
  g.rotation.z = -out * dir * (Math.PI / 2 - slope)
  box(g, frame, 0, 0, 0, wide + .01, long + .01, .012)
  sheet(g, print, 0, 0, .011, wide, long)
  for (const y of [-.13, .13]) box(g, frame, -out * dir * (wide / 2 + .03), y, -.045, .09, .03, .08)
}

// Minutes to other stations of the line, from a panorama of 2019, and for the loop
// estimated. They cover the inner faces of one pair of columns.
const minutes: Record<Track['line'], [string, number][]> = {
  keihin: [['大宮', 47], ['さいたま新都心', 44], ['与野', 42], ['北浦和', 40], ['浦和', 37], ['南浦和', 35], ['蕨', 32], ['西川口', 29], ['川口', 26],
    ['赤羽', 23], ['東十条', 20], ['王子', 17], ['上中里', 15], ['田端', 12], ['西日暮里', 10], ['日暮里', 8], ['鶯谷', 6], ['上野', 4], ['御徒町', 2],
    ['秋葉原', 0], ['神田', 2], ['東京', 4], ['有楽町', 6], ['新橋', 8], ['浜松町', 10], ['田町', 13], ['品川', 16], ['大井町', 19], ['大森', 22],
    ['蒲田', 25], ['川崎', 29], ['鶴見', 33], ['新子安', 36], ['東神奈川', 39], ['横浜', 42]],
  yamanote: [['新宿', 29], ['新大久保', 27], ['高田馬場', 25], ['目白', 23], ['池袋', 20], ['大塚', 18], ['巣鴨', 16], ['駒込', 14], ['田端', 12],
    ['西日暮里', 10], ['日暮里', 8], ['鶯谷', 6], ['上野', 4], ['御徒町', 2], ['秋葉原', 0], ['神田', 2], ['東京', 4], ['有楽町', 6], ['新橋', 8],
    ['浜松町', 10], ['田町', 13], ['高輪ゲートウェイ', 15], ['品川', 18], ['大崎', 21], ['五反田', 23], ['目黒', 25], ['恵比寿', 27], ['渋谷', 30],
    ['原宿', 32], ['代々木', 34]],
}
const timeGuide = ({line}: Track) => once('times/' + line, () => label(288, 1274, c => {
  const {color, en} = lines[line], list = minutes[line], step = 1100 / list.length
  rect(c, white, 0, 0, 288, 1274)
  txt(c, line === 'keihin' ? '京浜東北・根岸線所要時間案内' : '山手線所要時間案内', 144, 46, line === 'keihin' ? 19 : 26, ink, 800)
  txt(c, (line === 'keihin' ? 'Keihin-Tōhoku–Negishi Line' : en) + ' Time Guide', 144, 76, 15)
  txt(c, 'のりかえ、待ち時間は含まれません。', 144, 106, 14)
  txt(c, '分', 104, 136, 17)
  rect(c, color, 78, 150, 52, step * list.length)
  for (const [i, [name, time]] of list.entries()) {
    const y = 150 + (i + .5) * step
    if (!time) {
      rect(c, '#d3122f', 24, y - step * .4, 240, step * .8, 4)
      txt(c, '秋葉原', 144, y + 1, 24, white, 800)
      continue
    }
    txt(c, String(time), 104, y + 1, 24, line === 'keihin' ? white : ink)
    rect(c, white, 82, y + step / 2 - 1, 44, 2)
    txt(c, name, 205, y + 1, Math.min(22, 140 / name.length))
  }
}, .1))
const guided = 110.3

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
  // Every other pair of columns has the buttons, half of the others the name of the
  // station. Those at platform 1/2 face north in the photographs of its north.
  const odd = island.seed ? 1 : 0
  for (const [i, z] of island.rows.entries()) for (const s of sidesOf(island, z)) {
    const post = group(g, columnX * s, 0, z)
    post.userData.rigid = true
    const dir = z > 40 === !odd ? 1 : -1
    if (s && !odd && z === guided) {
      const inner = group(post, -s * .14, 0, 0, -s * Math.PI / 2)
      box(inner, trim, 0, 1.07, .016, .4, 1.7, .032)
      sheet(inner, timeGuide(island.tracks[s as Side]), 0, 1.07, .037, .38, 1.68)
    }
    if (i % 2 === odd) {
      button(post, dir)
      if (s) stopPlate(post, s, dir, squeeze(island, z))
    } else if (i % 4 === (odd ? 0 : 3)) {
      // Clear of the boxes on some columns
      const dir = odd ? -1 : 1
      const side = group(post, 0, 0, dir * face, dir > 0 ? 0 : Math.PI)
      box(side, trim, 0, 1.45, .016, .218, 1.141, .032)
      sheet(side, plate(island.tracks[(s || dir) as Side]), 0, 1.45, .037, .211, 1.127)
    }
  }
}

// Positions along each platform, after photographs of the station. The name
// boards hang in the middle, between two of the arches. Departures and a clock
// hang in a row just beside an arch, and the numbers of the tracks from the
// roof outside the columns.
export const nameBoards = [[-43.13, -4.28, 61, 92.8, 126.29, 137.95], [-43.15, 90.05, -10, 16.8, 108.6]]
const trainBoards = [[-36.5, 12, 56, 98], [-68.5, -36.7, 55.6, 87]]
const numbers = [[-40, -8, 20.2, 54], [-88, -54.3, -40, 20.2, 54]]
// The lower edge of the departures
const lowest = 2.35

export function installSigns(g: Group, island: Island) {
  const {tracks} = island, i = islands.indexOf(island)
  const west = stationName(tracks[1], 1), east = stationName(tracks[-1], -1)
  for (const z of nameBoards[i]) {
    suspendName(g, island, z, west, east)
    if (!roofed(island, z)) rail(g, island, 0, z)
  }
  // Seen from the north, +X lies to the right.
  const boards = (side: Side) => printDepartures(route(tracks[side]), screen(tracks[side]), side > 0)
  const row = {[-1]: boards(-1), 1: boards(1)} as Record<Side, Print[]>
  for (const z of trainBoards[i]) departureRow(g, island, z, row)
  for (const sign of [-1, 1] as Side[]) {
    const track = route(tracks[sign])
    const number = [sign > 0, sign < 0].map(right => numberBoard(track, right))
    for (const z of numbers[i]) {
      // Clear of the girder and of the walls of a flight, below two of the purlins
      const x = sign * (isTaken(island, z) ? 3.05 : 2.99)
      suspend(g, 'number', x, z, 1.36, .5, number[0], number[1], {y: 2.35, grip: .17, top: roofAt(island, z, x)})
      if (!roofed(island, z)) for (const offset of [-.231, .231]) rail(g, island, x + offset, z)
    }
  }
  columns(g, island)
}
