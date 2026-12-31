import { Group, Mesh, PlaneGeometry, type Material, type Object3D } from 'three'
import type { Line, Track } from './layout'
import { label } from './parts'

export type Page = CanvasRenderingContext2D
export const ink = '#121820'
export const orange = '#f06415'
export const white = '#fafbf3'
export const mincho = '"Yu Mincho", "Hiragino Mincho ProN", "MS Mincho", serif'

// Line colours and station numbers. Akihabara is JY03 and JK28.
export const lines: Record<Line, {
  color: string, deep: string, code: string, no: number, ja: string, en: string, cars: number,
}> = {
  yamanote: {color: '#80c241', deep: '#3f7f1f', code: 'JY', no: 3, ja: '山手線', en: 'Yamanote Line', cars: 11},
  keihin: {color: '#00a7e1', deep: '#075f94', code: 'JK', no: 28, ja: '京浜東北線', en: 'Keihin-Tōhoku Line', cars: 10},
}

// Where each of the four tracks leads, in the words used on the boards.
// The boards over the platform have room for two places only.
export const bound: Record<Track['number'], {ja: string, en: string, loop: string, last: string[], short: string, shortEn: string}> = {
  1: {ja: '上野・赤羽・大宮', en: 'for Ueno, Akabane & Ōmiya', loop: '', last: ['大宮', '南浦和'],
    short: '上野・大宮', shortEn: 'for Ueno & Ōmiya'},
  2: {ja: '上野・池袋・新宿', en: 'for Ueno, Ikebukuro & Shinjuku', loop: '(内回り)', last: [],
    short: '上野・池袋', shortEn: 'for Ueno & Ikebukuro'},
  3: {ja: '東京・品川・渋谷', en: 'for Tōkyō, Shinagawa & Shibuya', loop: '(外回り)', last: [],
    short: '東京・品川', shortEn: 'for Tōkyō & Shinagawa'},
  4: {ja: '東京・品川・横浜', en: 'for Tōkyō, Shinagawa & Yokohama', loop: '', last: ['大船', '磯子'],
    short: '東京・横浜', shortEn: 'for Tōkyō & Yokohama'},
}

export function rect(c: Page, color: string, x: number, y: number, w: number, h: number, r = 0) {
  c.fillStyle = color
  if (r === 0) c.fillRect(x, y, w, h)
  else {
    c.beginPath()
    c.roundRect(x, y, w, h, r)
    c.fill()
  }
}

export function txt(c: Page, words: string, x: number, y: number, size: number, color = ink,
    weight = 700, family = 'Arial, "BIZ UDGothic", Meiryo, sans-serif') {
  c.fillStyle = color
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.font = weight + ' ' + size + 'px ' + family
  c.fillText(words, x, y)
}

// Rounded station number: line code above the number, framed in line colour.
// The three-letter code marks the interchange itself, not its neighbours.
export function badge(c: Page, line: Line, no: number, x: number, y: number, s: number, letters = '') {
  const {color, code} = lines[line]
  const a = s / 2
  if (letters) {
    rect(c, ink, x - a*1.2, y - a*1.62, s*1.2, s*1.42 + a*.98, .19*s)
    txt(c, letters, x, y - a*1.27, s*.31, white)
  }
  rect(c, color, x - a, y - a, s, s, .15*s)
  rect(c, white, x - .78*a, y - .78*a, s*.78, s*.78, .06*s)
  txt(c, code, x, y - .175*s, s*.26)
  txt(c, String(no).padStart(2, '0'), x, y + .155*s, s*.405)
}

export function group(parent: Object3D, x: number, y: number, z: number, ry = 0) {
  const g = new Group()
  g.position.set(x, y, z)
  g.rotation.y = ry
  parent.add(g)
  return g
}

// All signs use +Z as the viewing side, with the origin centred on the print.
export function sheet(parent: Object3D, mat: Material, x: number, y: number, z: number,
    w: number, h: number, ry = 0, rx = 0, rz = 0) {
  const p = new Mesh(new PlaneGeometry(w, h), mat)
  p.position.set(x, y, z)
  p.rotation.set(rx, ry, rz, 'YXZ')
  parent.add(p)
  return p
}

// What the boards over a platform say about one of its tracks.
export type Route = {
  number: number, color: string, code: string, ja: string, note?: string, en: string, to: string, toEn: string, floor?: string
}

// Both kinds of board keep the number on the side of the track, so the two
// faces mirror each other. Positions count from the end with the number.
function flanked(c: Page, right: boolean) {
  const at = (x: number, w = 0) => right ? 1200 - x - w : x
  const write = (words: string, x: number, y: number, size: number, room: number) => {
    c.fillStyle = white
    c.textAlign = right ? 'right' : 'left'
    c.textBaseline = 'middle'
    c.font = `700 ${size}px Arial, "BIZ UDGothic", Meiryo, sans-serif`
    c.fillText(words, at(x), y, room)
  }
  return {at, write}
}

export function numberBoard({number, color, ja, note = '', en, to, toEn, floor}: Route, right: boolean) {
  return label(1024, 346, c => {
    c.scale(1024 / 1200, 1024 / 1200)
    const {at, write} = flanked(c, right)
    rect(c, '#3b4448', 0, 0, 1200, 406)
    txt(c, String(number), at(150), 214, 310, white)
    rect(c, color, at(300, 46), 34, 46, 338)
    write(ja + note, 384, 76, 62, 560)
    write(en, 384, 136, 38, 560)
    write(to + '方面', 384, 238, Math.min(102, 780 / (to.length + 2)), 780)
    write(toEn, 384, 334, 46, 780)
    if (floor) {
      rect(c, white, at(1050, 104), 46, 104, 74, 8)
      txt(c, floor, at(1102), 86, 56, '#2a3135')
    }
  }, .75)
}
