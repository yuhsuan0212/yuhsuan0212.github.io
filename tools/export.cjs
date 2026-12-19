// Run npm ci and npm run export with Chrome and pdfLaTeX (including XCharter).
const fs = require('node:fs/promises')
const { tmpdir } = require('node:os')
const execFile = require('node:util').promisify(require('node:child_process').execFile)
const { resolve } = require('node:path')
const { pathToFileURL } = require('node:url')
const { chromium } = require('playwright')
const { PDFDocument } = require('pdf-lib')
const sharp = require('sharp')

async function compileResume() {
  const cwd = await fs.mkdtemp(resolve(tmpdir(), 'public-resume-'))
  try {
    const source = await fs.readFile('resume/general.tex', 'utf8')
    if (/\+886|\btel:|\b09(?:[ -]?\d){8}\b/.test(source)) {
      throw Error('Check the public resume for private contact details')
    }
    await fs.writeFile(resolve(cwd, 'general.tex'), source)
    for (let pass = 0; pass < 2; pass++) {
      await execFile('pdflatex', ['-interaction=nonstopmode', '-halt-on-error',
        '-no-shell-escape', 'general.tex'], {cwd, windowsHide:true, timeout:60000})
    }
    const bytes = await fs.readFile(resolve(cwd, 'general.pdf'))
    const doc = await PDFDocument.load(bytes)
    if (doc.getPageCount() !== 1) throw Error('Public resume must fit on one page')
    console.log('Resume: 1 page')
    return bytes
  } finally {
    await fs.rm(cwd, {recursive:true, force:true})
  }
}

async function generate(browser) {
  const resume = await compileResume()
  const page = await browser.newPage({viewport:{width:1280,height:720}, reducedMotion:'reduce'})
  const base = pathToFileURL(resolve('index.html'))
  const home = 'https://yuhsuan0212.github.io/'
  const thumbs = 'assets/images/thumbnails'
  await fs.mkdir(thumbs, {recursive:true})
  async function load(path) {
    await page.goto(new URL(path,base).href)
    await page.evaluate(async () => {
      await Promise.all([...document.images].filter(i=>i.src).map(img=>{
        img.loading='eager'
        return img.decode()
      }))
      await document.fonts.ready
    })
  }
  async function pdf(name,count) {
    // Keep local disk paths out of links in shared documents.
    await page.evaluate(home=>{
      for (const a of document.links) {
        const link=a.getAttribute('href')
        if (link.startsWith('#')) continue
        a.href=new URL(link,home).href
      }
    },home)
    const bytes = await page.pdf({preferCSSPageSize:true, printBackground:true})
    const doc = await PDFDocument.load(bytes)
    console.log(name,doc.getPageCount(),'pages')
    if(doc.getPageCount()!==count) throw Error('Check print layout for '+name)
    return bytes
  }
  await load('presentation.html')
  const sections = page.locator('main section')
  const count = await sections.count()
  const previews = []
  for(let i=0;i<count;i++) {
    await page.selectOption('select',String(i))
    await sections.nth(i).waitFor()
    const frame=await page.screenshot()
    previews.push(await sharp(frame).resize(480).webp({quality:84}).toBuffer())
  }
  await page.selectOption('select','0')
  // JPEG streams keep full-size photos from ballooning in Chrome's PDF output.
  for (const img of await page.locator('main img[src$=".webp"]:not(.schools img)').elementHandles()) {
    const src = await img.getAttribute('src')
    const jpeg = await sharp(src).jpeg({quality:91}).toBuffer()
    await img.evaluate(async (el,data) => {
      el.src = 'data:image/jpeg;base64,' + data
      await el.decode()
    },jpeg.toString('base64'))
  }
  await page.evaluate(()=>{document.title='Yu-Hsuan Chi | AI Research and Engineering'})
  const slides = await pdf('Presentation',count)
  await load('index.html')
  await page.setViewportSize({width:1200,height:630})
  await page.addStyleTag({content:`
    header,footer,section,.links,.status,.intro p{display:none!important}
    .wrap{width:1080px}.hero{height:630px;padding:0}
    .intro h1{font-size:98px;margin:0 0 18px}.role{font-size:38px}
    .art{width:49%;right:-2%}
    .intro:after{display:block;content:'Language model safety · GPU computing';font:24px Arial;color:#565650;margin-top:30px}
    .hero:after{content:'yuhsuan0212.github.io';position:absolute;bottom:52px;font:22px Arial;color:#b63c14}
  `})
  await page.screenshot({path:'assets/images/share.png'})
  for (const [i,bytes] of previews.entries()) {
    await fs.writeFile(thumbs+'/'+String(i+1).padStart(2,'0')+'.webp',bytes)
  }
  await fs.writeFile('assets/documents/Yu-Hsuan-Chi-Presentation.pdf',slides)
  await fs.writeFile('assets/documents/Yu-Hsuan-Chi-Resume.pdf',resume)
}
async function run(){
  const browser = await chromium.launch({channel:'chrome'})
  try { await generate(browser) } finally { await browser.close() }
}
run().catch(err=>{console.error(err);process.exitCode=1})

