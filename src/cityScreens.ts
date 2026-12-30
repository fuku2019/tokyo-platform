import { label, signFaceDepth } from './parts'
import { rect, txt, white } from './stationArt'

const printed = (width: number, height: number, glow: number, draw: (c: CanvasRenderingContext2D) => void) =>
  Object.assign(label(width, height, draw, glow), signFaceDepth)

// The programme on the big screen, seen through its grid of LED panels.
export function visionScreen() {
  return printed(1024, 576, .62, c => {
    const sky = c.createLinearGradient(0, 0, 0, 576)
    sky.addColorStop(0, '#1b1464')
    sky.addColorStop(.55, '#a4278f')
    sky.addColorStop(1, '#ff8a4c')
    c.fillStyle = sky
    c.fillRect(0, 0, 1024, 576)
    c.fillStyle = '#ffd95e'
    c.beginPath()
    c.arc(766, 318, 128, 0, Math.PI * 2)
    c.fill()
    for (let i = 0; i < 9; i++) rect(c, '#a4278f', 620, 316 + i * 16, 292, 3 + i)
    for (let i = 0; i < 34; i++) {
      const h = 60 + (i * 53) % 97 + 40 * Math.sin(i)
      rect(c, '#150c3a', i * 31, 576 - h, 28, h)
      for (let j = 0; j < h / 18 - 1; j++) if ((i * 7 + j * 5) % 4) rect(c, '#62e6ff', i * 31 + 6, 586 - h + j * 18, 5, 6)
    }
    // The festival mascot is a boxy robot with an antenna.
    rect(c, '#f3f6ff', 676, 214, 180, 138, 26)
    rect(c, '#17163f', 696, 236, 140, 74, 18)
    rect(c, '#62f0ff', 722, 256, 24, 34, 10)
    rect(c, '#62f0ff', 786, 256, 24, 34, 10)
    rect(c, '#ff5a78', 742, 322, 48, 10, 5)
    rect(c, '#f3f6ff', 708, 366, 116, 104, 20)
    rect(c, '#ff5a78', 744, 392, 44, 44, 22)
    rect(c, '#f3f6ff', 761, 168, 10, 48)
    rect(c, '#ff5a78', 752, 148, 28, 28, 14)
    c.textAlign = 'left'
    txt(c, '電気まつり', 330, 168, 112, white, 900)
    txt(c, '8.29 SAT – 8.30 SUN', 330, 268, 50, '#ffe27a', 800)
    txt(c, '秋葉原 電気街口広場', 330, 340, 42, white, 700)
    for (let x = 0; x < 1024; x += 64) rect(c, '#0005', x, 0, 2, 576)
    for (let y = 0; y < 576; y += 64) rect(c, '#0005', 0, y, 1024, 2)
  })
}

// A fictional electronics store large enough to fill the block.
export function storeSigns() {
  const banner = printed(2048, 512, .34, c => {
    rect(c, '#d71920', 0, 0, 2048, 512)
    rect(c, '#ffe100', 0, 392, 2048, 120)
    txt(c, '東光カメラ', 760, 208, 288, white, 900)
    rect(c, white, 1430, 60, 550, 270, 24)
    txt(c, 'AKIBA', 1705, 146, 128, '#d71920', 900)
    txt(c, '本 店', 1705, 262, 104, '#1d2a6b', 900)
    txt(c, 'カメラ・パソコン・家電・ゲーム・おもちゃ・時計', 1024, 454, 78, '#1d2a6b', 900)
  })
  const column = printed(384, 1536, .34, c => {
    rect(c, '#1d2a6b', 0, 0, 384, 1536)
    rect(c, '#ffe100', 0, 0, 384, 236)
    txt(c, '全館', 192, 78, 96, '#d71920', 900)
    txt(c, '営業中', 192, 178, 96, '#d71920', 900)
    const floors = ['８ レストラン', '７ 時計・書籍', '６ おもちゃ', '５ オーディオ', '４ テレビ', '３ カメラ', '２ パソコン', '１ スマホ']
    floors.forEach((name, i) => {
      rect(c, i % 2 ? '#26378a' : '#1d2a6b', 0, 236 + i * 162, 384, 162)
      txt(c, name, 192, 320 + i * 162, 52, white, 800)
    })
  })
  return [banner, column]
}
