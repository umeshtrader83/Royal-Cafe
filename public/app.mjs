import {lineup,flavors,options,extras,price,stages} from './menu.mjs'
const $=s=>document.querySelector(s), modal=$('dialog'), esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const money=n=>(n/1000).toFixed(3)+' KD'
const btn=(a,t,c='')=>`<button type="button" class="${c}" data-a="${a}">${t}</button>`
const sprite=i=>`<div class="art" style="background-position:${i%3*50}% ${i>2?100:0}%"></div>`
const art=id=>sprite(lineup.indexOf(id))
const ingredient=id=>art(id).replace('class="art"','class="fruit"')
const fresh=id=>({id,picks:[1,0,1,1],adds:[false,false,false],qty:1})
let item={id:0,picks:[1,0,1,1],adds:[false,false,false],qty:1},cart=JSON.parse(localStorage.cart||'[]'),state={rows:[],reviews:[]},mode='Delivery',resume='account'
function bagCount(){localStorage.cart=JSON.stringify(cart);$('#count').textContent=cart.reduce((n,i)=>n+i.qty,0)}
const motion=matchMedia('(prefers-reduced-motion: reduce)')
let paused=motion.matches,timer
const toggle=document.createElement('button')
toggle.className='rotation'
function schedule(){
  clearTimeout(timer)
  toggle.title=paused?'Play carousel':'Pause carousel'
  toggle.setAttribute('aria-label',toggle.title)
  toggle.textContent=paused?'▶':'Ⅱ'
  if(scrollY>150||paused||document.hidden||modal.open)return
  timer=setTimeout(()=>{
    if(modal.open||document.hidden||$('#builder').matches(':hover, :focus-within')||$('#picker').matches(':hover, :focus-within'))return schedule()
    select(lineup[(lineup.indexOf(item.id)+1)%6])
  },3500)
}
toggle.onclick=()=>{paused=!paused;schedule()}
motion.onchange=()=>{paused=motion.matches;schedule()}
document.addEventListener('visibilitychange',schedule)
modal.addEventListener('close',schedule)
function pauseBuilder(){paused=true;schedule()}
$('#builder').addEventListener('click',pauseBuilder,true)
$('#builder').addEventListener('change',pauseBuilder,true)
function select(i){
const previous=$('#hero .art:last-child')
const direction=(lineup.indexOf(i)-lineup.indexOf(item.id)+6)%6===5?-1:1
item.id=i
const [name,,bg,ink,desc]=flavors[item.id]
document.documentElement.style.setProperty('--pour',bg);document.body.style.cssText='--bg:'+bg+';--ink:'+ink
$('#info').innerHTML=`<div class="label">0${lineup.indexOf(i)+1} &nbsp; ━━━ &nbsp; SIGNATURE SHAKES</div><h1>${name.split(' ')[0]}<br><em>${name.split(' ')[1]}</em></h1><p>${desc}</p><div class="cost"></div>`
$('#info .label').append(toggle)
$('.word').textContent=flavors[i][5].toUpperCase()
document.body.classList.toggle('deep',[6,9,2].includes(i))
$('#hero').innerHTML=ingredient(i)+ingredient(i)+art(i)
$('#info h1').insertAdjacentHTML('afterend','<strong>'+lines[lineup.indexOf(i)]+'</strong>')
$('#info .cost').insertAdjacentHTML('beforebegin','<div class="tags">'+tags[lineup.indexOf(i)].split(',').map(t=>'<span>'+t+'</span>').join('')+'</div>')
if(previous&&!motion.matches){
  const hero=$('#hero')
  const stream=document.createElementNS('http://www.w3.org/2000/svg','svg')
  stream.setAttribute('viewBox','0 0 500 500')
  stream.setAttribute('class','pour')
  stream.setAttribute('aria-hidden','true')
  stream.style.scale=direction+' 1'
  stream.innerHTML='<path pathLength="1" d="M72 124 C125 252 192 -26 346 105 S474 122 485 152" fill="none" stroke="'+bg+'" stroke-width="21" stroke-linecap="round"/><path pathLength="1" d="M72 120 C125 248 192 -30 346 101 S474 118 485 148" fill="none" stroke="#fff9" stroke-width="4" stroke-linecap="round"/>'
  hero.prepend(stream)
  setTimeout(()=>stream.remove(),900)
  previous.classList.add('leaving')
  hero.prepend(previous)
  const exit=previous.animate([{opacity:1},{opacity:0,transform:`translateX(${-direction*86}%) rotate(${-direction*24}deg) scale(.86)`}],{duration:650,easing:'ease-in',fill:'forwards'})
  exit.onfinish=()=>previous.remove()
  hero.lastElementChild.animate([{opacity:0,transform:`translateX(${direction*85}%) rotate(${direction*12}deg) scale(.85)`},{opacity:1,transform:'none'}],{duration:880,easing:'cubic-bezier(.22,.8,.2,1)',delay:110,fill:'backwards'})
  $('#info').animate([{opacity:0,transform:'translateY(18px)'},{opacity:1,transform:'none'}],{duration:580,easing:'ease-out'})
}
schedule()
$('#picker').innerHTML=btn('prev','←','arrow')+lineup.map(j=>{const [name,,bg]=flavors[j];return `<button title="${name}" aria-label="${name}" class="thumb ${item.id===j?'active':''}" style="background-color:${bg}" data-a="select ${j}">${art(j)}</button>`}).join('')+btn('next','→','arrow')
build()}
function build(){
$('.cost').innerHTML=money(price({...item,qty:1})).replace(' KD',' <small>KD</small>')
$('#builder').innerHTML='<div class="line"><h2>Build yours</h2>'+btn('reset','↺ &nbsp; Reset','reset')+'</div>'+options.map(([name,values,fees],i)=>`<h4>${name}</h4><div class="group">${values.map((v,j)=>btn('pick '+i+' '+j,v+(i===0?'<small>'+['12','16','20'][j]+' oz</small>':fees[j]?'<small>+0.250</small>':''),item.picks[i]===j?'dark':'')).join('')}</div>`).join('')+'<h4>Extras</h4>'+extras.map((x,i)=>`<label class="line"><input type="checkbox" data-extra="${i}" ${item.adds[i]?'checked':''}>${x}<span>+${money(i===2?500:150)}</span></label>`).join('')+`<div class="buy"><div>${btn('less','−')}${item.qty}${btn('more','+')}</div>${btn('add','Add to bag &nbsp; · &nbsp; '+money(price(item)),'dark')}</div>`}
async function api(a,b={}){
const r=await fetch('/api/'+a,{method:'POST',headers:{'x-cafe':'1'},body:JSON.stringify(b)})
const data=await r.json()
if(data.error)throw Error(data.error)
return data}
async function refresh(){state=await api('state');$('#user').textContent=state.name||'Sign in'}
function show(title,html){$('#content').innerHTML='<h2>'+title+'</h2>'+html;$('#error').textContent='';modal.showModal();modal.scrollTop=0}
const form=(a,html,t)=>`<form id="${a}">${html}<button class="dark wide">${t}</button></form>`
const input=(key,label,type='text',attrs='')=>`<label>${label}<input required name="${key}" type="${type}" ${attrs}></label>`
const phone=input('phone','Phone (+965)','tel','pattern="[2569][0-9]{7}"')
function auth(reg=false,admin=false){
show(reg?'Create account':admin?'Admin login':'Sign in',form(reg?'register':'login',(reg?input('name','Name'):'')+(admin?'<input name="email" type="hidden" value="admin">':input('email','Email','email'))+input('password','Password','password','minlength="8"'),reg?'Register':'Sign in')+btn(reg||admin?'signin':'register',reg||admin?'Customer sign in':'Create account')+(!admin?btn('admin','Admin login'):''))}
const describe=i=>`<b>${i.qty} × ${flavors[i.id][0]}</b> · ${money(price(i))}<p>${[...i.picks.map((p,j)=>options[j][1][p]),...extras.filter((_,j)=>i.adds[j])].join(' / ')}</p>`
const total=()=>cart.reduce((n,i)=>n+price(i),mode==='Delivery'?750:0)
function bag(){
show('Your bag',cart.length?cart.map((i,j)=>'<article>'+describe(i)+btn('remove '+j,'Remove')+'</article>').join('')+'<div class="group">'+['Delivery','Pickup'].map(m=>btn(m,m,m===mode?'dark':'')).join('')+'</div><p>'+(mode==='Delivery'?'Delivery fee · 0.750 KD':'Pickup at Churn · Kuwait City')+'</p>'+btn('checkout','Checkout · '+money(total()),'dark wide'):'<p>Your bag is empty.</p>'+btn('menu','Explore shakes','dark wide'))}
function history(){
show(state.admin?'Café admin':'My account','<p>'+esc(state.name)+'</p>'+btn('account','Refresh')+btn('logout','Sign out')+(state.rows.length?'':'<p>No activity yet.</p>')+state.rows.map(({id,kind,status,data:d,email,charge})=>{
const flow=stages.filter(x=>d.mode!=='Pickup'||x!=='Out for delivery')
const next=kind==='booking'?(status==='Pending'?'Confirmed':null):kind==='review'?(status==='Published'?'Hidden':'Published'):flow.includes(status)?flow[flow.indexOf(status)+1]:null
return `<article><b>#${id} · ${kind} · ${status}</b><p>${state.admin?esc(email):''} ${esc(d.phone||'')}</p>${kind==='booking'?d.slot.replace('T',' ')+' · '+d.people+' guests':kind==='review'?esc(d.text):d.items.map(describe).join('')+d.mode+' '+esc(d.address)+'<p>'+money(d.total)+' · '+d.payment+'</p>'}${next&&state.admin?btn('update '+id+' '+next,'→ '+next,'dark'):''}${!charge&&['Received','Confirmed','Pending'].includes(status)?btn('update '+id+' Cancelled','Cancel'):''}${charge&&status==='Awaiting payment'?btn('verify '+charge,'Check payment'):''}</article>`}).join(''))}
async function action(a,x,y){
const n=Number(x)
if(['book','checkout','review','account'].includes(a)){
await refresh()
if(!state.name){resume=a;return auth()}
if(state.admin)return history()}
switch(a){
case 'home':case 'reset':item=fresh(a==='home'?6:item.id);if(a==='home')go('shakes');return select(item.id)
case 'quick':cart.push(fresh(n));bagCount();return bag()
case 'explore':pauseBuilder();item=fresh(n);select(n);return go('shakes')
case 'filter':return filter(x)
case 'ingredients':case 'visit':case 'shakes':return go(a)
case 'next':case 'prev':return select(lineup[(lineup.indexOf(item.id)+(a==='next'?1:5))%6])
case 'select':modal.close();return select(n)
case 'pick':item.picks[n]=Number(y);return build()
case 'less':case 'more':item.qty=Math.max(1,Math.min(20,item.qty+(a==='more'?1:-1)));return build()
case 'add':cart.push(structuredClone(item));bagCount();return bag()
case 'remove':cart.splice(n,1);bagCount();return bag()
case 'Pickup':case 'Delivery':mode=a;return bag()
case 'bag':return bag()
case 'close':return modal.close()
case 'menu':return go('menu')
case 'register':case 'admin':case 'signin':return auth(a==='register',a==='admin')
case 'logout':await api(a);await refresh();return modal.close()
case 'account':return history()
case 'verify':await api(a,{id:x});return action('account')
case 'update':await api(a,{id:n,status:y});return action('account')
case 'checkout':return show(mode,form('order',phone+(mode==='Delivery'?input('address','Area, block, street and building'):'')+'<label>Payment<select name="payment"><option>Cash</option><option value="tap" '+(state.online?'':'disabled')+'>Tap · KNET / Card '+(state.online?'':'(unavailable)')+'</option></select></label>','Place order · '+money(total())))
case 'book':return show('Book a table','<p>Kuwait City · One hour per booking</p>'+form('booking',input('date','Date','date')+'<label>Time in Kuwait<select name="time">'+Array.from({length:14},(_,i)=>'<option>'+String(i+8).padStart(2,'0')+':00</option>').join('')+'</select></label>'+input('people','Guests','number','min="1" max="8" value="2"')+phone,'Request table'))
case 'reviews':await refresh();return show('Customer reviews',btn('review','Write a review','dark wide')+(state.reviews.map(r=>'<article>'+esc(r.name)+' · '+'★'.repeat(r.rating)+'<p>'+esc(r.text)+'</p></article>').join('')||'<p>No reviews yet.</p>'))
case 'review':return show('Review Churn','<p>One review per customer after a completed order.</p>'+form('review','<select name="rating">'+[5,4,3,2,1].map(i=>'<option value="'+i+'">'+'★'.repeat(i)+'</option>').join('')+'</select><textarea name="text" required maxlength="500" placeholder="How was your shake?"></textarea>','Publish review'))
}}
function fail(e){if(!modal.open)show('Something went wrong','');$('#error').textContent=e.message}
document.onclick=e=>{const a=e.target.closest('[data-a]')?.dataset.a;if(a)action(...a.split(' ').slice(0,2),a.split(' ').slice(2).join(' ')).catch(fail)}
document.onchange=e=>{if(e.target.dataset.extra!=null){item.adds[e.target.dataset.extra]=e.target.checked;build()}}
document.onsubmit=async e=>{
e.preventDefault()
const a=e.target.id,b=Object.fromEntries(new FormData(e.target))
e.submitter.disabled=true
try{
if(a==='booking')Object.assign(b,{slot:b.date+'T'+b.time,people:+b.people})
if(a==='order')Object.assign(b,{mode,items:cart,total:total(),online:b.payment==='tap'})
if(a==='review')b.rating=+b.rating
const result=await api(a,b)
if(a==='subscribe'){e.target.reset();e.submitter.disabled=false;return show('You’re on the list','<p>Your email has been saved for new flavour announcements.</p>')}
if(result.url)return location.assign(result.url)
if(a==='order'){cart=[];bagCount()}
if(['register','login'].includes(a)){const dest=resume;resume='account';return await action(dest)}
await action(a==='review'?'reviews':'account')
}catch(err){fail(err)}finally{e.submitter.disabled=false}}
const charge=new URLSearchParams(location.search).get('tap_id')
refresh().then(async()=>{if(charge){const r=await api('verify',{id:charge});if(r.paid){cart=[];bagCount()}window.history.replaceState({},'','/');await action('account')}}).catch(fail)
const lines=['Red, rich, a little wicked.','Slow-roasted. Fast gone.','Golden to the last drop.','A little fairground magic.','A spoonful of midnight.','Dark after dark.']
const tags=['Dark cherry,Vanilla bean,70% cacao','Pistachio,White chocolate,Sea salt','Banana,Toffee,Biscuit','Vanilla,Cotton candy','Purple yam,Coconut','Cocoa cookies,Malt,Fudge']
const sources=['Dark sweet cherries','Roasted pistachios','Freckled bananas','Spun sugar','Purple yam','Cocoa cookies']
const notes=['Pitted and folded into a ruby cherry ribbon.','Slow-roasted and ground into a smooth butter.','Ripe and sweet, paired with buttery toffee.','A cloud of pink and blue cotton candy.','Earthy, sweet ube blended with coconut milk.','Crushed into the shake for a deep cocoa crunch.']
const categories=['Fruit','Nut','Fruit','Candy','Root','Cookie']
function go(id){
  modal.close()
  if(id==='shakes')window.scrollTo({top:0,behavior:motion.matches?'instant':'smooth'})
  else document.getElementById(id).scrollIntoView({behavior:motion.matches?'instant':'smooth'})
}
function filter(category){
  for(const button of $('#filters').children)button.setAttribute('aria-pressed',button.textContent===category)
  for(const card of $('#products').children)card.hidden=category!=='All'&&card.dataset.category!==category
}
function initCounter(){
  $('#filters').innerHTML=['All',...new Set(categories)].map(x=>btn('filter '+x,x)).join('')
  lineup.forEach((id,i)=>{
    const [name,p,bg,ink,desc,word]=flavors[id]
    const style='style="--tone:'+bg+';--text:'+ink+'"'
    $('#products').insertAdjacentHTML('beforeend',`<div class="card" ${style} data-category="${categories[i]}">
      <div class="display"><b aria-hidden="true">${word}</b>${ingredient(id)}${ingredient(id)}${art(id)}</div>
      <div class="line"><small>${tags[i].split(',')[0]} thickshake</small><b>${money(p)}</b></div>
      <h3>${name}</h3><p>${desc}</p><div class="controls">${btn('explore '+id,'Explore flavour')}${btn('quick '+id,'Add +')}</div></div>`)
    $('#sources').insertAdjacentHTML('beforeend',`<div class="source" ${style}><b aria-hidden="true">0${i+1}</b>${ingredient(id)}<h3>${sources[i]}</h3><p>${notes[i]}</p></div>`)
  })
  filter('All')
  $('.ticker').innerHTML=('<div>'+lineup.map(id=>'<span style="color:'+flavors[id][2]+'">'+flavors[id][5]+' ✦ </span>').join('')+'</div>').repeat(2)
  for(let i=0;i<58;i++)$('.drips').insertAdjacentHTML('beforeend','<i style="height:'+(20+75*Math.sin(i*i*19.37+i*4.1)**2)+'%;flex:'+(1+i%4)+'"></i>')
  for(let i=0;i<10;i++)$('.melt').insertAdjacentHTML('beforeend','<i style="left:'+([5,13,23,35,45,55,62,73,81,95][i])+'%;height:'+(2+i%4)+'vw"></i>')
  const quote=$('blockquote')
  quote.innerHTML=quote.textContent.split(' ').map(w=>'<span>'+w+'</span>').join(' ')
  const reveal=new IntersectionObserver(entries=>entries.forEach(e=>e.target.classList.toggle('visible',e.isIntersecting)))
  document.querySelectorAll('.card,.source,.drips,.glass,.melt').forEach(el=>reveal.observe(el))
  let high=false
  function update(){
    if(high!==(scrollY>150)){high=!high;schedule()}
    const y=$('#menu').getBoundingClientRect().top
    $('header').classList.toggle('cream',y<=112)
    $('header').classList.toggle('black',$('#ingredients').getBoundingClientRect().top<=112)
    $('header').classList.toggle('sticky',scrollY>25)
    const progress=(innerHeight*.9-quote.getBoundingClientRect().top)/(innerHeight*.5)
    Array.from(quote.children).forEach((el,i)=>el.style.opacity=motion.matches||progress>i/quote.children.length?1:.22)
  }
  addEventListener('scroll',update,{passive:true})
  update()
  let start
  $('#hero').addEventListener('touchstart',e=>start=e.touches[0].clientX,{passive:true})
  $('#hero').addEventListener('touchend',e=>{
    const dx=e.changedTouches[0].clientX-start
    if(Math.abs(dx)>50)action(dx>0?'prev':'next')
  })
}
initCounter();select(6);bagCount()

