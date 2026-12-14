process.env.DB=':memory:'
process.env.PORT='3148'
process.env.ADMIN_PASSWORD='temporary-demo-123'
const {chromium}=require('playwright')
;(async()=>{
await import('./server.mjs')
const browser=await chromium.launch({channel:'msedge'})
try{
const p=await browser.newPage({viewport:{width:1440,height:900}})
p.setDefaultTimeout(3000)
p.on('pageerror',console.error)
await p.goto('http://127.0.0.1:3148')
await p.waitForTimeout(800)
await p.screenshot({path:'preview.png'})
const click=a=>p.click('[data-a="'+a+'"]'),fill=(k,v)=>p.fill('dialog [name='+k+']',v),submit=()=>p.click('dialog form button')
await click('next');await click('pick 0 2');await click('add');await click('checkout');await click('register')
await fill('name','Test');await fill('email','a@b.co');await fill('password','test123456');await submit()
await fill('phone','55555555');await fill('address','Test');await submit()
await p.waitForSelector('article');console.log(await p.innerText('dialog'))
await click('close');await click('book');await fill('date',new Date(Date.now()+172800000).toISOString().slice(0,10));await fill('phone','55555555');await submit()
await click('logout');await p.waitForSelector('dialog',{state:'hidden'});await click('account');await click('admin');await fill('password',process.env.ADMIN_PASSWORD);await submit()
await click('update 2 Confirmed')
for(const step of ['Preparing','Ready','Out for delivery','Completed'])await click('update 1 '+step)
await p.waitForSelector('text=Completed',{timeout:1000}).catch(()=>{})
console.log(await p.innerText('dialog'))
await click('logout');await p.waitForSelector('dialog',{state:'hidden'});await click('reviews');await click('review');await fill('email','a@b.co');await fill('password','test123456');await submit()
await fill('text','Excellent');await submit();await p.waitForSelector('article')
console.log(await p.innerText('dialog'))
await click('close');await p.setViewportSize({width:390,height:844});await p.screenshot({path:'mobile.png',fullPage:true})
}finally{await browser.close()}
})().then(()=>process.exit(),e=>{console.error(e);process.exit(1)})

