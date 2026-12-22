import {readFile} from 'node:fs/promises'
import {chromium,firefox} from 'playwright'
import {server} from '../playground/server.js'
import assert from 'node:assert/strict'

server.listen(0,'127.0.0.1')
let browser
try {
  if (process.env.CDP) browser = await chromium.connectOverCDP(process.env.CDP)
  else if (process.env.FAUNA_BROWSER==='firefox') browser = await firefox.launch({timeout:15000})
  else browser = await chromium.launch({timeout:15000,executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']})
  const page = browser.contexts()[0] ? await browser.contexts()[0].newPage() : await browser.newPage()
  await page.setViewportSize({width:1280,height:800})
  const errors = []
  page.on('pageerror', e=>{errors.push(e.message); console.error(e)})
  page.on('console', m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text())}})
  page.setDefaultTimeout(9000)
  await page.goto('http://127.0.0.1:'+server.address().port+(process.env.FAUNA_CPU?'/?cpu#aves/garajau_real':'/'))
  await page.waitForSelector('nav button[aria-current=true]',{timeout:10000})
  const models = JSON.parse(await readFile('models/catalogo.json'))
  const clips = JSON.parse(await readFile('animated/index.json'))
  assert.equal(await page.locator('nav button').count(),Object.keys(models).length)
  for (const risk of ['threatened','LC','DD','VU','EN','CR']) {
    await page.selectOption('#risk',risk)
    const categories = risk==='threatened' ? ['CR','EN','VU'] : [risk]
    const expected = Object.values(models).filter(m=>categories.includes(m.ameaca))
    assert.equal(await page.locator('nav button').count(),expected.length,risk)
  }
  await page.selectOption('#risk','')

  assert.equal(await page.getAttribute('#high','aria-pressed'),'true')
  const snap=async name=>{
    await page.waitForTimeout(450)
    if(process.env.SHOTS) await page.screenshot({path:process.env.SHOTS+'/'+name+'.png',timeout:5500})
  }
  if(!process.env.FAUNA_CPU){
    assert.equal(await page.getAttribute('nav button[aria-current=true]','data-key'),'invertebrados/egla_spinipalma')
    await snap('egla')
  }
  for (const key of ['mamiferos/gato_maracaja','aves/chaua']){
    await page.evaluate(key=>{location.hash=key},key)
    await page.waitForSelector('[aria-current=true][data-key="'+key+'"]')
    await snap(key.split('/')[1])
  }
  await page.click('#environment')
  await page.fill('#seed','8128')
  await page.locator('#seed').press('Tab')
  await page.selectOption('#density','150')
  await page.locator('#wind').press('End')
  await snap('ambiente')
  await page.locator('#day').press('ArrowLeft')
  await page.locator('#rain').press('ArrowRight')
  await page.locator('#rain').press('ArrowLeft')
  await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:{
    writeText:async text=>{window.sharedScene=text}
  }}))
  await page.click('#share')
  const shared=await page.evaluate(()=>window.sharedScene)
  assert.equal(new URL(shared).hash,'#aves/chaua')
  await page.goto(shared)
  await page.waitForSelector('nav button[aria-current=true]')
  await page.click('#environment')
  assert.equal(await page.inputValue('#seed'),'8128')
  assert.equal(await page.inputValue('#density'),'150')
  assert.equal(await page.inputValue('#wind'),'100')
  assert.equal(await page.inputValue('#day'),'84')
  await page.click('#shuffle')
  assert.notEqual(await page.inputValue('#seed'),'8128')
  await page.click('#defaults')
  assert.equal(await page.inputValue('#seed'),'172')
  await page.keyboard.press('Escape')
  assert.equal(await page.isHidden('#settings'),true)
  await page.selectOption('#habitat','cerrado')
  await snap('cerrado')
  await page.selectOption('#habitat','auto')
  await page.selectOption('#movement','Nadar')
  assert.equal(await page.locator('nav button').count(),Object.values(clips).filter(c=>c==='Nadar').length)
  await snap('inicio')
  await page.click('#compare')
  await page.waitForSelector('#compare[aria-pressed=true]')
  await snap('comparar')
  await page.mouse.move(800,400)
  await page.mouse.down()
  await page.mouse.move(920,430,{steps:4})
  await page.mouse.up()
  await snap('orbita')
  await page.click('#compare')
  await page.selectOption('#habitat','mar')
  await page.click('#low')
  for (const b of (await page.locator('nav button').all()).slice(0,6)) {
    await b.click()
    await page.waitForSelector('output',{state:'hidden'})
    assert.equal(await b.getAttribute('aria-current'),'true')
    await page.click('#pause')
    await page.selectOption('#clip','Automático')
    if (process.env.SHOTS) await page.screenshot({path:process.env.SHOTS+'/'+(await b.getAttribute('data-key')).split('/')[1]+'.png'})
  }
  await page.selectOption('#movement','')
  await page.selectOption('#group','anfibios')
  await page.locator('[data-key="anfibios/perereca_de_alcatrazes"]').click()
  await page.waitForSelector('output',{state:'hidden'})
  await page.waitForSelector('#player',{state:'visible'})
  assert.match(await page.getAttribute('#source','href'),/vol5\.pdf#page=76$/)
  await page.setViewportSize({width:390,height:844})
  await page.click('#environment')
  await page.selectOption('#density','0')
  assert.equal(await page.isDisabled('#wind'),true)
  await page.click('#closeSettings')
  await page.fill('#search','perereca')
  await snap('mobile')
  assert.ok(await page.evaluate(()=>document.querySelector('footer').getBoundingClientRect().bottom<=document.querySelector('aside').getBoundingClientRect().top+1))
  assert.ok(await page.locator('nav button').count())
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  assert.deepEqual(errors,[])
  console.log('Catálogo, seis animações, movimentos e layout móvel OK')
} finally {
  await browser?.close()
  server.close()
}
