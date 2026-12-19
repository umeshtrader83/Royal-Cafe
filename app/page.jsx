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
 const [notice,setNotice]=useState(null)
 useEffect(()=>{
  if(!notice)return
  const timer=setTimeout(()=>setNotice(null),2200)
  return ()=>clearTimeout(timer)
 },[notice])
 const resume=useRef('account')
 const products=state.products||[]
 const chosen=products.find(p=>p.id===item.id)||products[0]
 const total=cart.reduce((sum,it)=>sum+price(it),mode==='Delivery'?750:0)
 function save(items){setCart(items);localStorage.cart=JSON.stringify(items)}
 function sync(user){
  if(user.admin){location.replace('/admin');return true}
  setState(user)
  if(user.products) setCart(existing=>existing.map(it=>{
   const product=user.products.find(p=>p.id===it.id)
   return product?{...it,name:product.name,base:product.price}:it
  }))
  return false
 }
 function show(next){setNotice(null);setError('');setView(next)}
 function fail(e){setView(current=>current||'error');setError(e.message)}
 async function load(next){
  const user=await api('state')
  if(sync(user))return
  if(next==='checkout'&&cart.some(i=>!user.products.some(p=>p.id===i.id&&p.price===(i.base??flavors[i.id]?.[1])&&(p.stock===null||p.stock>=i.qty)))){show('bag');setError('Stock or pricing changed. Please review your bag.');return}
  if(next==='reviews')return show(next)
  if(!user.name){resume.current=next;return show('signin')}
  show(next)
 }
 useEffect(observePage,[state.products])
 useEffect(()=>{
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  const syncMotion=()=>setPaused(motion.matches)
  syncMotion();motion.addEventListener('change',syncMotion)
  try{
   const saved=JSON.parse(localStorage.cart||'[]')
   saved.forEach(i=>price(i))
   setCart(saved)
  }catch{setCart([])}
  let active=true
  const charge=new URLSearchParams(location.search).get('tap_id')
  async function init(){
   if(!charge){const user=await api('state');if(active){sync(user);if(!user.name&&location.search.includes('signin=1'))show('signin')};return}
   const result=await api('verify',{id:charge})
   if(!active)return
   if(result.paid)save([])
   history.replaceState({},'','/')
   await load('account')
  }
  init().catch(e=>{if(active)fail(e)})
  return ()=>{active=false;motion.removeEventListener('change',syncMotion)}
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
   case 'add':case 'quick':{
    const p=a==='add'?chosen:products.find(p=>p.id===n)
    const added=a==='add'?{...item,id:p.id}:fresh(n)
    if(p.stock!=null&&cart.filter(i=>i.id===p.id).reduce((q,i)=>q+i.qty,added.qty)>p.stock)throw Error('Not enough stock for this quantity.')
    save([...cart,{...added,base:p.price,name:p.name}])
    setNotice({name:p.name,qty:added.qty})
    return
   }
   case 'remove':return save(cart.filter((_,i)=>i!==n))
   case 'explore':setPaused(true);setItem(fresh(n));return go('shakes')
   case 'Pickup':case 'Delivery':return setMode(a)
   case 'bag':case 'register':case 'signin':return show(a)
   case 'close':resume.current='account';return show('')
   case 'logout':await api(a);location.replace('/');return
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
   if(a==='order'&&cart.some(i=>!products.some(p=>p.id===i.id)))throw Error('Remove unavailable items from your bag.')
   if(a==='booking')Object.assign(b,{slot:b.date+'T'+b.time,people:+b.people})
   if(a==='order')Object.assign(b,{mode,items:cart,total,online:b.payment==='tap'})
   if(a==='review')b.rating=+b.rating
   const result=await api(a,b)
   if(a==='subscribe'){form.reset();return show('subscribe')}
   if(result.url)return location.assign(result.url)
   if(a==='order')save([])
   const signedIn=['register','login'].includes(a)
   if(signedIn&&result.role==='admin')return location.replace('/admin')
   const next=signedIn?resume.current:a==='review'?'reviews':'account'
   if(signedIn&&next==='account'){
    resume.current='account'
    if(!sync(await api('state'))){show('');history.replaceState({},'','/');go('shakes')}
    return
   }
   resume.current='account'
   await load(next)
  }catch(e){fail(e)}finally{setBusy(false)}
 }
 const art=chosen?.artwork??6
 const bg=flavors[art][2]
 return <div className={[6,9,2].includes(art)?'store deep':'store'} style={{'--bg':bg,'--ink':flavors[art][3],'--pour':bg}}
 onClick={e=>{const a=e.target.closest('[data-a]')?.dataset.a;if(a)action(a).catch(fail)}} onSubmit={submit}>
 <Header name={state.name} count={cart.reduce((n,i)=>n+i.qty,0)}/>
 {chosen?<Hero products={products} item={{...item,id:chosen.id,base:chosen.price}} {...{setItem,paused,setPaused,open:!!view}}/>:<main><h2>{state.products?'Menu temporarily unavailable':'Loading menu…'}</h2></main>}
 <Catalog products={products}/><Footer/>
 <div role="status" className="bag-notice">{notice&&<span>{notice.qty} × {notice.name} added to bag</span>}</div>
 <Dialogs {...{view,state,cart,total,mode,error,busy}} close={()=>show('')}/>
 </div>
}
