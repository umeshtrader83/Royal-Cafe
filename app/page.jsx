'use client'
import {useEffect,useState,useRef} from 'react'
import {flavors,price} from '../lib/menu.mjs'
import {fresh} from './ui'
import {Header,Footer} from './Frame'
import Catalog from './Catalog'
import {Hero} from './Hero'
import Dialogs from './Dialogs'

async function api(action,body={}){
 const response=await fetch('/api/'+action,{method:'POST',headers:{'x-cafe':'1','Content-Type':'application/json'},body:JSON.stringify(body)})
 const data=await response.json()
 if(!response.ok)throw Error(data.error||'Request failed')
 return data
}
function observePage(){
 const motion=matchMedia('(prefers-reduced-motion: reduce)')
 const header=document.querySelector('header'),quote=document.querySelector('blockquote')
 const observer=new IntersectionObserver(entries=>entries.forEach(e=>e.target.classList.toggle('visible',e.isIntersecting)))
 document.querySelectorAll('.card,.source,.drips,.glass,.melt').forEach(el=>observer.observe(el))
 function update(){
  header.classList.toggle('cream',document.querySelector('#menu').getBoundingClientRect().top<=112)
  header.classList.toggle('black',document.querySelector('#ingredients').getBoundingClientRect().top<=112)
  header.classList.toggle('sticky',scrollY>25)
  const progress=(innerHeight*.9-quote.getBoundingClientRect().top)/(innerHeight*.5)
  Array.from(quote.children).forEach((el,i)=>el.style.opacity=motion.matches||progress>i/quote.children.length?1:.22)
 }
 addEventListener('scroll',update,{passive:true})
 update()
 return ()=>{observer.disconnect();removeEventListener('scroll',update)}
}
export default function Storefront(){
 const [item,setItem]=useState(()=>fresh(6))
 const [cart,setCart]=useState([])
 const [state,setState]=useState({rows:[],reviews:[]})
 const [view,setView]=useState('')
 const [error,setError]=useState('')
 const [mode,setMode]=useState('Delivery')
 const [paused,setPaused]=useState(false)
 const [busy,setBusy]=useState(false)
 const resume=useRef('account')
 const total=cart.reduce((sum,it)=>sum+price(it),mode==='Delivery'?750:0)
 function save(items){setCart(items);localStorage.cart=JSON.stringify(items)}
 function show(next){setError('');setView(next)}
 function fail(e){setView(current=>current||'error');setError(e.message)}
 async function load(next){
  const user=await api('state')
  setState(user)
  if(next==='reviews')return show(next)
  if(!user.name){resume.current=next;return show('signin')}
  show(user.admin?'account':next)
 }
 useEffect(observePage,[])
 useEffect(()=>{
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  const sync=()=>setPaused(motion.matches)
  sync();motion.addEventListener('change',sync)
  try{
   const saved=JSON.parse(localStorage.cart||'[]')
   saved.forEach(price)
   setCart(saved)
  }catch{setCart([])}
  let active=true
  const charge=new URLSearchParams(location.search).get('tap_id')
  async function init(){
   if(location.search.includes("confirm=retry")){show("signin");setError("Please sign in after confirming your email.");history.replaceState({},"","/")}
   if(!charge){const user=await api('state');if(active)setState(user);return}
   const result=await api('verify',{id:charge})
   if(!active)return
   if(result.paid)save([])
   history.replaceState({},'','/')
   await load('account')
  }
  init().catch(e=>{if(active)fail(e)})
  return ()=>{active=false;motion.removeEventListener('change',sync)}
 },[])
 function go(id){
  show('')
  const behavior=matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'
  if(id==='shakes')window.scrollTo({top:0,behavior})
  else document.getElementById(id).scrollIntoView({behavior})
 }
 async function action(value){
  const [a,x,...rest]=value.split(' '),n=Number(x)
  switch(a){
   case 'book':case 'checkout':case 'review':case 'account':case 'reviews':return load(a)
   case 'home':setItem(fresh(6));return go('shakes')
   case 'menu':case 'ingredients':case 'visit':case 'shakes':return go(a)
   case 'add':case 'quick':save([...cart,a==='add'?item:fresh(n)]);return show('bag')
   case 'remove':return save(cart.filter((_,i)=>i!==n))
   case 'explore':setPaused(true);setItem(fresh(n));return go('shakes')
   case 'Pickup':case 'Delivery':return setMode(a)
   case 'bag':case 'register':case 'admin':case 'signin':return show(a)
   case 'close':return show('')
   case 'logout':await api(a);setState(await api('state'));return show('')
   case 'verify':await api(a,{id:x});return load('account')
   case 'update':await api(a,{id:n,status:rest.join(' ')});return load('account')
  }
 }
 async function submit(e){
  e.preventDefault()
  if(busy)return
  const form=e.target,a=form.id,b=Object.fromEntries(new FormData(form))
  setBusy(true)
  try{
   if(a==='booking')Object.assign(b,{slot:b.date+'T'+b.time,people:+b.people})
   if(a==='order')Object.assign(b,{mode,items:cart,total,online:b.payment==='tap'})
   if(a==='review')b.rating=+b.rating
   const result=await api(a,b)
   if(result.confirm){show('signin');setError('Check your inbox to confirm your email, then sign in. Your bag is saved.');return}
   if(a==='subscribe'){form.reset();return show('subscribe')}
   if(result.url)return location.assign(result.url)
   if(a==='order')save([])
   const next=['register','login'].includes(a)?resume.current:a==='review'?'reviews':'account'
   resume.current='account'
   await load(next)
  }catch(e){fail(e)}finally{setBusy(false)}
 }
 const bg=flavors[item.id][2]
 return <div className={[6,9,2].includes(item.id)?'store deep':'store'} style={{'--bg':bg,'--ink':flavors[item.id][3],'--pour':bg}}
 onClick={e=>{const a=e.target.closest('[data-a]')?.dataset.a;if(a)action(a).catch(fail)}} onSubmit={submit}>
 <Header name={state.name} count={cart.reduce((n,i)=>n+i.qty,0)}/>
 <Hero {...{item,setItem,paused,setPaused,open:!!view}}/>
 <Catalog/><Footer/>
 <Dialogs {...{view,state,cart,total,mode,error,busy}} close={()=>show('')}/>
 </div>
}
