import { Group, type Material } from 'three'
import { sobu, type Side } from './layout'
import { ball, box, label, once, paint, panel, rod } from './parts'
import { priority, towards, type Upper } from './sobuArt'
import { ink, rect, sheet, txt, white as paper, type Page } from './stationArt'

// The light doors fitted on platforms 5 and 6 in 2025. Leaves of open tubes and
// one flat beam meet at a pair of posts, and slide past a low fixed panel
// between their cases.
const {deck, edge, east, west} = sobu
const white = paint(0xe6e8e4, .36, .06)
const shade = paint(0xc3c7c4, .42, .12)
const alloy = paint(0xc2c3bd, .34, .4)
const taupe = paint(0xa9a59d, .44, .2)
const yellow = paint(0xeec21f, .46, .05)
const dark = paint(0x33383a, .6, .3)
const lamp = paint(0xf2a53a, .3, .05, 1.6)

// Trains of ten cars, 20 m each, with four doors. Car 1 leads towards Chiba and
// the stairs from platforms 1 and 2 come up behind car 6.
const carLength = 20, doorOffsets = [-7.23, -2.41, 2.41, 7.23]
const half = 1.15
const line = edge + .43
export const doorways = Array.from({length: 10}, (_, i) => i + 1).flatMap(car =>
  doorOffsets.map((offset, i) => ({x: 6 + (car - 6) * carLength + offset, car, door: i + 1})))
  .filter(({x}) => x > east + 2.2 && x < west - 2.2)
// Doors next to the spaces for wheelchairs
const spacious = ({car, door}: {car: number, door: number}) => (car === 4 && door === 4) || (car === 7 && door === 1)

const plateArt = (car: number, door: number) => once(`gate/${car}/${door}`, () => label(160, 96, c => {
  rect(c, paper, 0, 0, 160, 96)
  rect(c, '#ffd400', 0, 0, 160, 14)
  txt(c, String(car), 38, 56, 58, ink, 800)
  txt(c, '号車', 82, 64, 24)
  txt(c, `${door}番ドア`, 124, 40, 17)
  txt(c, `Car ${car}`, 126, 66, 17)
}))

const caution = () => once('gate/caution', () => label(128, 192, c => {
  rect(c, paper, 0, 0, 128, 192)
  rect(c, '#c9271c', 0, 0, 128, 40)
  txt(c, 'ご注意', 64, 21, 30, paper, 800)
  c.strokeStyle = '#c9271c'
  c.lineWidth = 9
  c.beginPath()
  c.arc(64, 98, 38, 0, 7)
  c.moveTo(38, 72)
  c.lineTo(90, 124)
  c.stroke()
  rect(c, ink, 58, 76, 11, 44, 4)
  txt(c, 'よりかからない', 64, 158, 16)
  txt(c, "Don't lean", 64, 178, 16)
}))

const notice = () => once('gate/notice', () => label(256, 72, c => {
  rect(c, '#c9271c', 0, 0, 256, 72)
  txt(c, '乗り出さないでください', 128, 25, 21, paper, 800)
  txt(c, 'Do not lean over the doors', 128, 52, 17, paper)
}))

const wheelchair = () => once('gate/wheelchair', () => label(256, 512, c => {
  const fade = c.createLinearGradient(0, 0, 0, 512)
  fade.addColorStop(0, '#e6e8e4')
  fade.addColorStop(.36, '#dcb4cc')
  fade.addColorStop(1, '#a43a7c')
  c.fillStyle = fade
  c.fillRect(0, 0, 256, 512)
  rect(c, '#2d4d9b', 58, 236, 140, 176, 10)
  c.strokeStyle = c.fillStyle = paper
  c.lineWidth = 11
  c.beginPath()
  c.arc(118, 356, 32, .2, 4.6)
  c.stroke()
  c.beginPath()
  c.moveTo(116, 288)
  c.lineTo(120, 338)
  c.lineTo(154, 338)
  c.lineTo(168, 378)
  c.stroke()
  c.beginPath()
  c.arc(114, 268, 13, 0, 7)
  c.fill()
}))

// From the opening outwards: the low shoulder takes the beam and the lower
// tubes, the tall part behind it the handrail.
const wide = .5, tall = .14, top = 1.3
const outline = [[0, .02], [wide, .02], [wide, top], [tall, top], [tall, 1], [0, .86]]

function casing(g: Group, s: Side, dir: number, special: boolean, car: number, door: number) {
  const x = (a: number) => dir * (half + a)
  panel(g, white, outline.map(([a, y]) => [x(a), y]), 0, .27, 'z')
  box(g, shade, x((tall + wide) / 2), top + .006, 0, wide - tall - .03, .012, .235)
  box(g, dark, x(wide / 2), .01, 0, wide - .04, .02, .24)
  ball(g, lamp, x(.23), top + .016, s * .05, .021, .018, .021)
  // Lock and hatch for the staff, facing the platform.
  const front = s * .135, turn = s > 0 ? 0 : Math.PI
  box(g, shade, x(.33), .8, front + s * .002, .25, .27, .005)
  box(g, white, x(.33), .8, front + s * .004, .24, .26, .005)
  for (const [a, y] of [[.33, 1.08], [.4, .75]]) {
    rod(g, alloy, x(a), y, front, x(a), y, front + s * .013, .021, 14)
    rod(g, dark, x(a), y, front + s * .012, x(a), y, front + s * .015, .009, 8)
  }
  if (special) sheet(g, wheelchair(), x(wide / 2), .33, front + s * .003, wide - .02, .58, turn)
  sheet(g, plateArt(car, door), x(.23), 1.2, front + s * .003, .13, .078, turn)
  sheet(g, caution(), x(.42), 1.19, front + s * .003, .075, .112, turn)
  // Sensor and hatch on the side of the track.
  box(g, yellow, x(.2), 1.08, -s * .146, .075, .3, .02)
  box(g, dark, x(.33), .5, -s * .142, .16, .21, .014)
  box(g, shade, x(.33), .5, -s * .15, .13, .18, .008)
}

function leaf(g: Group, s: Side, dir: number) {
  const x = (a: number) => dir * a
  const post = .034
  const rail = (y: number, from: number, r: number) => {
    rod(g, alloy, x(post), y, 0, x(from), y, 0, r, 12)
    rod(g, yellow, x(from - .1), y, 0, x(from), y, 0, r + .009, 12)
    box(g, yellow, x(post + .05), y, 0, .036, 2 * r + .014, 2 * r + .014)
  }
  rail(1.15, half + tall, .028)
  rail(.44, half, .022)
  rail(.17, half, .022)
  // Yellow strip below the handrail
  box(g, yellow, x((post + half + tall) / 2), 1.1, s * .012, half + tall - post, .026, .012)
  box(g, taupe, x((post + half + .06) / 2), .81, 0, half + .06 - post, .2, .046)
  for (const y of [.704, .916]) box(g, alloy, x((post + half + .06) / 2), y, 0, half + .06 - post, .012, .056)
  box(g, alloy, x(post), .66, 0, .046, 1.04, .05)
  for (const y of [1.187, .13]) box(g, yellow, x(post), y, 0, .05, .024, .054)
}

// Fixed panel between the cases of neighbouring doors.
function screen(g: Group, s: Side, from: number, to: number, sticker: boolean) {
  const x = (from + to) / 2, w = to - from
  box(g, white, x, .72, 0, w, .84, .1)
  box(g, white, x, 1.165, 0, w, .06, .19)
  box(g, shade, x, .305, 0, w, .02, .108)
  if (sticker) sheet(g, notice(), x, 1.06, s * .053, .3, .084, s > 0 ? 0 : Math.PI)
}

export function buildSobuGates(root: Group) {
  const all = new Group()
  all.name = 'gates'
  all.position.y = deck
  root.add(all)
  for (const s of [-1, 1] as Side[]) {
    doorways.forEach((at, i) => {
      const g = new Group()
      g.position.set(at.x, 0, s * line)
      all.add(g)
      for (const dir of [-1, 1]) {
        casing(g, s, dir, spacious(at), at.car, at.door)
        leaf(g, s, dir)
      }
      const reach = half + wide
      const next = doorways[i + 1]?.x ?? west
      screen(g, s, reach, next - at.x - (next === west ? .1 : reach), i % 2 === 0)
      if (i === 0) screen(g, s, east + .1 - at.x, -reach, false)
    })
  }
}

// Printed strip along the edge: red line, ribbed slabs below the doors, two
// rows of tactile tiles and the joint towards the floor of the hall.
export const curb = 1.4
const curbLength = 1.4375
const edging = () => once('sobu/edge', () => label(1024, 1024, c => {
  const m = 1024 / curb
  rect(c, '#8f918c', 0, 0, 1024, 1024)
  for (let y = .1; y < .75; y += .026) {
    rect(c, '#a5a7a1', 0, y * m, 1024, 8)
    rect(c, '#797b77', 0, y * m + 10, 1024, 5)
  }
  for (const x of [0, 512]) rect(c, '#5c5d59', x, .09 * m, 5, .66 * m)
  rect(c, '#c4502d', 0, 0, 1024, .085 * m)
  rect(c, '#e0dfd6', 0, .085 * m, 1024, 7)
  const tile = 1024 / 5
  for (let row = 0; row < 2; row++) for (let i = 0; i < 5; i++) {
    const x = i * tile, y = .75 * m + row * .3 * m, h = .3 * m
    rect(c, '#a27610', x, y, tile, h)
    rect(c, ['#dba51f', '#d59f1c', '#dfab27'][(i * 2 + row) % 3], x + 2, y + 2, tile - 4, h - 4)
    for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) {
      const cx = x + (a + .5) * tile / 5, cy = y + (b + .5) * h / 5
      dot(c, '#a47510', cx + 1.5, cy + 2.5, 11.5)
      dot(c, '#efbf3f', cx, cy, 10)
      dot(c, '#f6cf63', cx - 2, cy - 2.5, 5)
    }
  }
  rect(c, '#3a3833', 0, 1.35 * m, 1024, .05 * m)
}))

function dot(c: Page, color: string, x: number, y: number, r: number) {
  c.fillStyle = color
  c.beginPath()
  c.arc(x, y, r, 0, 7)
  c.fill()
}

export function layCurb(g: Group, x: number, length: number) {
  const n = Math.round(length / curbLength)
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
    sheet(g, edging(), x + (i + .5 - n / 2) * length / n, deck, s * (edge + curb / 2), length / n, curb, s > 0 ? 0 : Math.PI, -Math.PI / 2)
      .name = 'floor'
  }
}

const tape = (number: Upper) => once('sobu/tape/' + number, () => label(1536, 56, c => {
  rect(c, '#f0c419', 0, 0, 1536, 56)
  const words = `${towards[number].ja}方面  ${towards[number].en}`
  for (const x of [392, 1144]) txt(c, words, x, 30, 33, '#2a2412', 800)
}))
const bare = paint(0xe6bb1a, .56, .02)

// The label field at the head of a queue
const field = () => once('sobu/queue field', () => label(96, 256, c => {
  rect(c, '#f0c419', 0, 0, 96, 256)
  rect(c, '#2f7d4f', 0, 0, 96, 92)
  txt(c, '2列', 48, 48, 44, paper, 800)
  for (const [i, char] of [...'整列乗車'].entries()) txt(c, char, 48, 118 + i * 38, 36, ink, 800)
}))

// Lines for the queues, one metre apart in front of every door.
export function layTape(g: Group) {
  const from = edge + curb + .04, long = 2.05
  // The place for wheelchairs in front of the doors that have room for them
  for (const s of [-1, 1]) for (const at of doorways.filter(spacious)) {
    sheet(g, priority(), at.x, deck + .0065, s * (from + .65), 1.5, 1.25, s > 0 ? Math.PI : 0, -Math.PI / 2)
  }
  for (const s of [-1, 1]) for (const door of doorways) {
    const {x} = door
    const strip = (mat: Material, dx: number) =>
      sheet(g, mat, x + dx, deck + .004, s * (from + long / 2), long, .085, -s * Math.PI / 2, -Math.PI / 2)
    strip(tape(s < 0 ? 5 : 6), -.97)
    box(g, bare, x, deck + .002, s * (from + long / 2), .065, .004, long)
    // The middle one would lie on the place for wheelchairs.
    for (const dx of spacious(door) ? [-.97, .97] : [-.97, 0, .97]) {
      sheet(g, field(), x + dx, deck + .0085, s * (from + .27), .18, .48, s > 0 ? Math.PI : 0, -Math.PI / 2)
    }
    strip(tape(s < 0 ? 5 : 6), .97)
    box(g, bare, x + .97 - .19, deck + .002, s * (from + .025), .3, .004, .05)
  }
}
