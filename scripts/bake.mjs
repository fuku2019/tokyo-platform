import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import { resolve } from 'node:path'

const future=process.argv.includes('--future')
const port=future?5390:5389
const server = await createServer({ server: {host:'127.0.0.1',port, strictPort:true, watch:null, hmr:false} })
await server.listen()
let browser
try {
  browser=await chromium.launch({channel:'chrome',headless:true, args:['--enable-gpu']})
  const page=await browser.newPage({acceptDownloads:true})
  page.on('console', message=>console.log(message.text()))
  const done=new Promise((resolve,reject)=>{
    page.once('pageerror', reject)
    page.once('download', resolve)
    page.once('crash',()=>reject(new Error('GPU bake page crashed')))
  })
  await page.goto('http://127.0.0.1:'+port+'/scripts/bake.html'+(future?'?future':''))
  const download=await done
  await download.saveAs(resolve(future?'public/afterlight.bin':'public/daylight.bin'))
} finally {
  await browser?.close()
  await server.close()
}
