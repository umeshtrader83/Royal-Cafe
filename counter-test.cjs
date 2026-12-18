const {chromium}=require('playwright'),sharp=require('sharp'),assert=require('node:assert')
;(async()=>{
const stop=await require('./test-server.cjs')()
const b=await chromium.launch({channel:'msedge'})
try{
const p=await b.newPage({viewport:{width:1440,height:900}})
p.setDefaultTimeout(24000)
p.on('pageerror',console.error)
await p.goto('http://127.0.0.1:3148')
const click=a=>p.click('[data-a="'+a+'"]')
async function shot(name,w=680){
await p.waitForTimeout(1050)
await sharp(await p.screenshot()).resize(w).toFile(name+'-small.jpg')}
await shot('landing')
await click('menu')
await shot('counter')
for(const id of [6,0,7,8,9,2]){
await click('quick '+id)
console.log((await p.innerText('dialog article:last-of-type')).slice(0,45))
await click('close')
}
assert.equal(await p.innerText('#count'),'6')
await click('filter Fruit')
assert.equal(await p.locator('.card:visible').count(),2)
await click('explore 7')
await p.waitForTimeout(1000)
assert.match(await p.innerText('h1'),/Banoffee/)
await click('ingredients');await shot('inside')
await click('visit');await shot('end')
await p.setViewportSize({width:390,height:844})
await click('menu');await shot('phone',320)
await click('quick 6')
assert.equal(await p.innerText('#count'),'7')
}finally{await b.close();await stop()}
})().then(()=>process.exit(),e=>{console.error(e);process.exit(1)})
