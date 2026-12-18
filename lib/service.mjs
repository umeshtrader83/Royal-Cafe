import {randomBytes,createHash,timingSafeEqual} from 'node:crypto'
import {cookies} from 'next/headers'
import {createClient} from '../utils/supabase/server'
import {price,stages} from './menu.mjs'

const {ADMIN_PASSWORD,TAP_SECRET,CAFE_STORE_SECRET}=process.env
const SITE_URL=process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL
 ? 'https://'+process.env.VERCEL_PROJECT_PRODUCTION_URL : undefined)
const online=!!(TAP_SECRET&&SITE_URL?.startsWith('https://'))
const digest=x=>createHash('sha256').update(x).digest('hex')
const check=(ok,msg='Invalid request')=>{if(!ok)throw new Error(msg,{cause:'input'})}
function field(x,max=120){check(typeof x==='string'&&x.trim()&&x.length<=max,'Check required fields');return x.trim()}
async function tap(path,body){
const r=await fetch('https://api.tap.company/v2/charges/'+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+TAP_SECRET,'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(15000)})
check(r.ok,'Payment service unavailable')
return r.json()}
const attempts=new Map()
setInterval(()=>attempts.clear(),600000).unref()

async function api(a,b,req){
 const jar=await cookies()
 const supabase=createClient(jar)
 const token=digest(jar.get('cafe_admin')?.value||'')
 async function store(op,p={}){
  check(CAFE_STORE_SECRET,'Database configuration missing')
  const {data,error}=await supabase.rpc('cafe_store',{op,p,proof:CAFE_STORE_SECRET})
  if(error){
   if(error.code==='23505'&&a==='review')check(false,'You already reviewed the café')
   if(error.code==='P0001')check(false,error.message)
   console.error('Supabase operation failed',op,error.code)
   check(false,'Café database unavailable. Please try again.')
  }
  return data
 }
 async function clearStaff(){
  if(jar.has('cafe_admin')){
   await store('staff_logout',{token})
   jar.delete('cafe_admin')
  }
 }
 if(a==='subscribe'){
  const email=field(b.email).toLowerCase()
  check(/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email),'Enter an email address')
  await store('subscribe',{email})
  return {}
 }
 if(a==='logout'){
  await clearStaff()
  const {error}=await supabase.auth.signOut({scope:'local'})
  check(!error||error.name==='AuthSessionMissingError','Sign out failed')
  return {}
 }
 if(a==='register'||a==='login'){
  const ip=req.headers.get('x-forwarded-for')?.split(',').at(-1).trim()||'local'
  attempts.set(ip,(attempts.get(ip)||0)+1)
  check(attempts.get(ip)<=40,'Too many attempts. Try again later.')
  const email=field(b.email).toLowerCase(),password=field(b.password,256)
  if(email==='admin'&&a==='login'){
   check(ADMIN_PASSWORD?.length>=12&&timingSafeEqual(Buffer.from(digest(password)),Buffer.from(digest(ADMIN_PASSWORD))),'Admin login unavailable or incorrect')
   await clearStaff()
   await supabase.auth.signOut({scope:'local'})
   const key=randomBytes(32).toString('hex')
   await store('staff_login',{token:digest(key)})
   jar.set('cafe_admin',key,{httpOnly:true,sameSite:'lax',path:'/',maxAge:43200,secure:!!SITE_URL?.startsWith('https://')})
   return {}
  }
  check(/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)&&password.length>=8,'Enter an email and at least 8 password characters')
  const {data,error}=a==='register'
   ?await supabase.auth.signUp({email,password,options:{data:{name:field(b.name,40)},emailRedirectTo:(SITE_URL||'http://127.0.0.1:3031')+'/auth/callback'}})
   :await supabase.auth.signInWithPassword({email,password})
  check(!error,error?.message||'Unable to sign in')
  await clearStaff()
  return {confirm:!data.session}
 }
 const admin=jar.has('cafe_admin')&&await store('staff',{token})
 const staff=admin||a===null
 if(a===null||a==='verify'){
  const id=b.id
  check(online&&/^chg_[\w-]+$/.test(id))
  const row=await store('charge',{charge:id,staff})
  check(row,'Unknown charge')
  const c=await tap(id)
  check(c.id===id&&c.currency==='KWD'&&Math.round(c.amount*1000)===row.data.total)
  if(c.status==='CAPTURED')await store('paid',{charge:id})
  return {paid:c.status==='CAPTURED'}
 }
 const user=admin?null:(await supabase.auth.getUser()).data.user
 const email=user?.email
 const name=admin?'Admin':email?String(user.user_metadata?.name||'Customer').slice(0,40):undefined
 if(a==='state')return {online,admin,name,...await store('state',{staff})}
 check(admin||email,'Please sign in')
 if(a==='update'){
  const r=await store('record',{id:b.id,staff})
  check(r?.id)
  const pickup=r.data.mode==='Pickup'
const flow=stages.filter(x=>!pickup||x!=='Out for delivery')
const allowed=r.kind==='booking'?['Confirmed','Cancelled']:r.kind==='review'?['Hidden','Published']:[flow[flow.indexOf(r.status)+1],'Cancelled']
check(typeof b.status==='string'&&allowed.includes(b.status)&&!['Completed','Cancelled','Awaiting payment'].includes(r.status)&&(admin||b.status==='Cancelled'&&['Pending','Received','Confirmed'].includes(r.status))&&!(r.charge&&b.status==='Cancelled'),'Change unavailable')

  await store('update',{id:r.id,before:r.status,status:b.status,staff})
  return {}
 }
 check(!admin,'Use a customer account')
 const save=(data,status)=>store('save',{email,name,kind:a,data,status})
 if(a==='review'){
  check([1,2,3,4,5].includes(b.rating))
  return {id:await save({rating:b.rating,text:field(b.text,500)},'Published')}
 }
const phone=field(b.phone,8)
check(/^[2569]\d{7}$/.test(phone),'Enter an 8-digit Kuwait phone number')
if(a==='booking'){
const slot=field(b.slot,16),time=Date.parse(slot+':00+03:00')
check(/^\d{4}-\d\d-\d\dT(0[89]|1\d|2[01]):00$/.test(slot)&&time>Date.now()&&time<Date.now()+90*86400000&&Number.isInteger(b.people)&&b.people>=1&&b.people<=8,'Choose a future hourly slot within 90 days')

 return {id:await save({slot,people:b.people,phone},'Pending')}
}
check(a==='order'&&Array.isArray(b.items)&&b.items.length&&b.items.length<=30&&['Delivery','Pickup'].includes(b.mode))
const items=b.items.map(({id,picks,adds,qty})=>({id,picks,adds,qty}))
const address=b.mode==='Delivery'?field(b.address,300):''
const total=items.reduce((s,i)=>s+price(i),address?750:0)
check(total===b.total&&(!b.online||online),'Check order total')
const id=await save({phone,address,items,total,mode:b.mode,payment:b.online?'Tap':'Cash'},b.online?'Awaiting payment':'Received')
if(!b.online)return {id}
const c=await tap('',{amount:total/1000,currency:'KWD',customer_initiated:true,threeDSecure:true,save_card:false,reference:{order:String(id)},customer:{first_name:name,email,phone:{country_code:'965',number:phone}},source:{id:'src_all'},redirect:{url:SITE_URL+'/'},post:{url:SITE_URL+'/tap'}})
check(c.transaction?.url?.startsWith('https://'),'Payment unavailable')

await store('attach',{id,charge:c.id})
return {url:c.transaction.url}
}
export async function handle(request,action){
 const headers=new Headers({'Cache-Control':'no-store'})
 try{
  check(action===null||request.headers.get('x-cafe')==='1')
  let size=0,text=''
  const decoder=new TextDecoder()
  for await(const chunk of request.body||[]){
   size+=chunk.byteLength
   check(size<40000)
   text+=decoder.decode(chunk,{stream:true})
  }
  const body=JSON.parse(text+decoder.decode())
  check(body&&typeof body==='object')
  const result=await api(action,body,request)
  return Response.json(result,{headers})
 }catch(e){
  if(e.cause!=='input') console.error(e.message)
  return Response.json({error:e.cause==='input'?e.message:'Request failed. Please try again.'},{status:400,headers})
 }
}
