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
    txt(c, '電光夜市', 330, 160, 136, white, 900)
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
    txt(c, '電波カメラ', 735, 208, 270, white, 900)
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

// Advertisements beside track 1 and on the station building, all of them made
// up. The last panel is bare and weathered.
export function tracksideBoards() {
  const w = 768, h = 512, tall = 600
  const art = [
    (c: CanvasRenderingContext2D) => {
      rect(c, '#0d2f5c', 0, 0, w, h)
      for (let i = 0; i < 46; i++) rect(c, ['#1c5c93', '#2b87b5', '#164a7c'][i % 3], (i * 137) % w, (i * 71) % h, 60 + i % 5 * 18, 5, 3)
      for (const [x, y, s, color] of [[560, 200, 1.5, '#ffb03a'], [640, 340, 1, '#ff7a4d'], [470, 380, .8, '#ffe08a']] as const) {
        c.fillStyle = color
        c.beginPath()
        c.ellipse(x, y, 74 * s, 40 * s, 0, 0, Math.PI * 2)
        c.moveTo(x + 62 * s, y)
        c.lineTo(x + 118 * s, y - 38 * s)
        c.lineTo(x + 118 * s, y + 38 * s)
        c.fill()
        rect(c, '#14202c', x - 46 * s, y - 14 * s, 13 * s, 13 * s, 6 * s)
      }
      txt(c, '夜の水族館', 230, 150, 88, white, 900)
      txt(c, '夏休み 毎日２１時まで', 230, 250, 38, '#a9e2ff', 700)
      txt(c, '電気街水族館', 230, 440, 42, white, 800)
    },
    (c: CanvasRenderingContext2D) => {
      rect(c, '#f4ead6', 0, 0, w, h)
      rect(c, '#6b3b22', 430, 170, 250, 220, 40)
      rect(c, '#f4ead6', 462, 200, 186, 160, 26)
      rect(c, '#3b1f12', 480, 216, 150, 128, 18)
      rect(c, '#6b3b22', 660, 220, 76, 110, 34)
      rect(c, '#f4ead6', 680, 242, 34, 66, 16)
      for (const x of [500, 550, 600]) rect(c, '#c9b39a', x, 70, 12, 80, 6)
      txt(c, '回路珈琲', 220, 170, 96, '#3b1f12', 900)
      txt(c, 'ひと息、つなごう。', 220, 275, 42, '#8a5a3a', 700)
      txt(c, '電気街口を出てすぐ', 220, 440, 34, '#3b1f12', 700)
    },
    (c: CanvasRenderingContext2D) => {
      rect(c, '#f6c415', 0, 0, w, h)
      rect(c, '#1b2a33', 0, 388, w, 124)
      rect(c, '#e8eef0', 300, 210, 440, 150, 30)
      rect(c, '#2c8f4e', 300, 300, 440, 26)
      for (let i = 0; i < 5; i++) rect(c, '#23323a', 330 + i * 80, 232, 58, 50, 8)
      for (let i = 0; i < 6; i++) rect(c, '#1b2a33', 330 + i * 70, 350, 36, 36, 18)
      txt(c, '鉄道模型フェア', 384, 104, 92, '#1b2a33', 900)
      txt(c, '豆機関車 秋葉原本店 ８階', 384, 450, 48, '#f6c415', 800)
    },
    (c: CanvasRenderingContext2D) => {
      const sky = c.createLinearGradient(0, 0, 0, h)
      sky.addColorStop(0, '#2d86c9')
      sky.addColorStop(1, '#d9f0f5')
      c.fillStyle = sky
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#4b8b57'
      c.beginPath()
      c.moveTo(0, 400)
      for (let x = 0; x <= w; x += 32) c.lineTo(x, 390 - 90 * Math.abs(Math.sin(x / 130)) - 24 * Math.sin(x / 37))
      c.lineTo(w, h)
      c.lineTo(0, h)
      c.fill()
      rect(c, '#3a6f49', 0, 430, w, 82)
      txt(c, '高原まで、９０分。', 384, 130, 84, white, 900)
      txt(c, '夏の旅きっぷ 発売中', 384, 470, 46, white, 800)
    },
    (c: CanvasRenderingContext2D) => {
      rect(c, '#b3122a', 0, 0, w, h)
      for (let i = 0; i < 12; i++) {
        c.fillStyle = i % 2 ? '#c81d36' : '#a10d22'
        c.beginPath()
        c.moveTo(384, 300)
        c.arc(384, 300, 640, i * Math.PI / 6, (i + 1) * Math.PI / 6)
        c.fill()
      }
      rect(c, '#fff6dc', 84, 70, 600, 372, 20)
      txt(c, '電光夜市', 384, 172, 134, '#b3122a', 900)
      txt(c, '８月２９日 ・ ３０日', 384, 290, 58, '#24252b', 800)
      txt(c, '秋葉原 電気街口広場', 384, 380, 44, '#24252b', 700)
    },
  ]
  const bare = (c: CanvasRenderingContext2D) => {
    rect(c, '#e9e8e3', 0, 0, w, h)
    for (let i = 0; i < 260; i++) {
      rect(c, i % 3 ? '#8f8d8518' : '#ffffff60', (i * 197) % w, (i * 83) % 300, 2 + i % 7, 20 + (i * 37) % 190)
    }
  }
  return [...art, bare].map(draw => printed(w, tall, .16, c => {
    c.textAlign = 'center'
    c.scale(1, tall / h)
    draw(c)
  }))
}
