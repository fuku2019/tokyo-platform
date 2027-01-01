import { type Group, type Material } from 'three'
import { bracket, columnX, sidesOf } from './canopy'
import { climb, along, girders as pairs, hallLines, islands, isTaken, overhead, roofed, roofHeight, shellLines, slim, sobu, taken, type Island, type Side, type Track } from './layout'
import { board, circling, clock, departureBoard, dial, printDepartures, stopping, type Print } from './departures'
import { box, rod, slab, once, paint, label, signFaceDepth } from './parts'
import { columnSign } from './sobuArt'
import { badge, bound, group, ink, lines, numberBoard, rect, sheet, txt, white, type Route } from './stationArt'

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

const route = ({number, line}: Track): Route => {
  const {color, code, ja, en} = lines[line], {loop, short, shortEn} = bound[number]
  return {number, color, code, ja, note: loop, en, to: short, toEn: shortEn}
}
// The loop line counts the minutes; the other one gives times of departure.
const screen = ({number, line}: Track) => line === 'yamanote' ? circling(bound[number].short, ['2', '6'])
  : stopping(bound[number].last.map((last, i) => ({last, time: ['17:26', '17:31'][i]})))

// Heights of what a sign can hang from: the roof, rails below the girders
// of the line and the halls overhead, or their floor.
const girders = [...pairs.flatMap(u => [sobu.z - u, sobu.z + u]), ...hallLines, ...shellLines].sort((a, b) => a - b)
const spanAt = (island: Island, x: number, z: number) => {
  const i = girders.findIndex(at => at > z), from = girders[i - 1] - .2, to = girders[i] + .2
  // No rail passes through the walls of the stairs.
  return Math.abs(x) < 1.6 && taken(island).some(([a, b]) => a < to && b > from && a > -40 && b - a > 9.9 && !(a > z && b > to + 1.9) && !(b < z && a < from - 1.9)) ? null : [from, to]
}
const roofAt = (island: Island, z: number, at = 0) => (x: number) =>
  roofed(island, z) ? Math.abs(x) < .15 ? 4.37 : roofHeight(x) : spanAt(island, at, z) ? sobu.underside - .05 : overhead(island, x, z)
function rail(g: Group, island: Island, x: number, z: number, sign = x) {
  const span = spanAt(island, sign, z)
  if (span) box(g, trim, x, sobu.underside - .035, (span[0] + span[1]) / 2, .07, .07, span[1] - span[0])
}

function suspend(parent: Group, name: string, x: number, z: number, w: number, h: number,
    front: Material, back: Material, { casing = trim, y = 2.42, yaw = 0, grip = .35, top }: {casing?: Material, y?: number, yaw?: number, grip?: number, top: (x: number) => number}) {
  const g = group(parent, x, y + h / 2, z, yaw)
  g.userData.rigid = true
  g.name = name
  const reach = (offset: number) => top(x + offset * Math.cos(yaw)) - g.position.y
  slab(g, casing, 0, 0, 0, w, h, .17, .015)
  for (const dir of [-1, 1]) {
    const offset = dir * w * grip
    const ceiling = reach(offset)
    rod(g, silver, offset, h/2, 0, offset, ceiling, 0, .017)
    rod(g, trim, offset, h/2, 0, offset, h/2 + .074, 0, .03)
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
  // The power lead is strapped to the right hanger.
  const lead = w * grip - .032
  rod(g, seal, lead, h / 2, 0, lead, reach(w * grip), 0, .008)
}

// Both platforms have a local centre line at x = 0. Hang the two faces along
// the tracks, with Kanda always toward -Z, regardless of the viewing side.
function suspendName(g: Group, island: Island, z: number, west: Material, east: Material) {
  suspend(g, 'name', 0, z, 2.32, .767, west, east, { casing: frame, y: 2.38, yaw: Math.PI / 2, top: roofAt(island, z) })
}

// Departures on both sides of a clock. Flat straps carry the boards, and two
// rails right above them hold the row together.
function departureRow(parent: Group, island: Island, at: number, boards: Record<Side, Print[]>) {
  const bar = roofed(island, at) ? 3.88 : sobu.underside - .105, {w, h} = board, z = 0
  if (!roofed(island, at)) for (const x of [-1.5, 1.5]) rail(parent, island, x, at, 2)
  const g = group(parent, 0, 0, at)
  g.name = 'row'
  g.userData.rigid = true
  box(g, trim, 0, bar, z, 2 * columnX, .07, .07)
  for (const y of [.048, .114]) box(g, trim, 0, rowHeight + h / 2 + y, z, 3.2, .03, .042)
  for (const side of [-1, 1] as Side[]) {
    const sign = group(g, side * (w / 2 + .26), rowHeight, z)
    sign.name = 'led'
    departureBoard(sign, boards[side])
    const top = bar - .02 - rowHeight
    for (const end of [-1, 1]) {
      box(sign, trim, end * w * .465, (h / 2 + top) / 2, 0, .03, top - h / 2, .052)
      box(sign, trim, end * w * .465, top - .046, 0, .12, .096, .12).name = 'anchor'
    }
  }
  const time = group(g, 0, rowHeight + (dial.h - h) / 2, z)
  time.name = 'clock'
  clock(time, true, bar - time.position.y)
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
  const ways = island.flights.map(f => ({number: f.number, at: along(f, climb.foot), dir: f.dir}))
  for (const [i, z] of island.rows.entries()) for (const s of sidesOf(island, z)) {
    const post = group(g, columnX * s, 0, z)
    post.userData.rigid = true
    // The faces towards the nearest stairs up carry the number of the track above.
    const near = ways.filter(w => (w.at - z) * w.dir > 0 && Math.abs(w.at - z) < 26)
      .sort((a, b) => Math.abs(a.at - z) - Math.abs(b.at - z))[0]
    if (near && !isTaken(island, z)) {
      const strip = group(post, 0, 0, -near.dir * .165, near.dir > 0 ? Math.PI : 0)
      // They end below the plate with the numbers of the platform.
      box(strip, trim, 0, 1.5, 0, .27, 1.16, .03)
      sheet(strip, columnSign(near.number, '↑'), 0, 1.5, .017, .25, 1.143)
    }
    for (const sign of (s ? [s] : [-1, 1]) as Side[]) {
      const side = group(post, .164 * sign, 0, 0, Math.PI*.5*sign)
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

// Positions along each platform, after photographs of the station. The name
// boards hang in the middle between two rows of columns. Departures and a clock
// share a bar between the columns, one bay before the stairs. The numbers of
// the tracks hang outside the columns, from the brackets of the roof.
export const nameBoards = [[-44, -4.8, 61, 91.8, 124, 148], [-84, -44, -10, 16.8, 91.4]]
const trainBoards = [[-36.5, 12, 56, 97.5], [-68.5, -36.7, 55.6, 88.1]]
const numbers = [[-40, -8, 20.2, 54], [-88, -56, -40, 20.2, 54]]
const rowHeight = 2.78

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
      const covered = roofed(island, z), x = sign * 2.72
      suspend(g, 'number', x, z, 1.36, .5, number[0], number[1],
        {y: 2.5, top: covered ? at => bracket(Math.abs(at), slim(island, z)) : roofAt(island, z, x)})
      if (!covered) for (const offset of [-.476, .476]) rail(g, island, x + offset, z)
    }
  }
  columns(g, island)
}
