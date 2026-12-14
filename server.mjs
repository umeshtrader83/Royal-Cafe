import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {DatabaseSync} from 'node:sqlite'
import {randomBytes,scrypt,timingSafeEqual,createHash} from 'node:crypto'
import {promisify} from 'node:util'
import {price,stages} from './public/menu.mjs'
const {PORT=3030,ADMIN_PASSWORD,TAP_SECRET,SITE_URL,DB='cafe.db'}=process.env
const online=!!(TAP_SECRET&&SITE_URL?.startsWith('https://'))
const db=new DatabaseSync(DB)
db.exec(`pragma journal_mode=WAL; pragma busy_timeout=5000;
create table if not exists subscribers(email text primary key);
create table if not exists users(email text primary key,name text,salt text,hash blob);
create table if not exists sessions(token text primary key,email text,expires integer);
create table if not exists records(id integer primary key,email text,kind text,data text,status text,charge text,created text default current_timestamp);
create index if not exists owner on records(email,kind);
create unique index if not exists payment on records(charge);`)
const sql=q=>db.prepare(q),random=()=>randomBytes(32).toString('hex'),digest=x=>createHash('sha256').update(x).digest('hex')
const check=(ok,msg='Invalid request')=>{if(!ok)throw new Error(msg,{cause:'input'})}
function field(x,max=120){check(typeof x==='string'&&x.trim()&&x.length<=max,'Check required fields');return x.trim()}
async function tap(path,body){
const r=await fetch('https://api.tap.company/v2/charges/'+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+TAP_SECRET,'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(15000)})
check(r.ok,'Payment service unavailable')
return r.json()}
async function verify(id){
check(online&&/^chg_[\w-]+$/.test(id))
const row=sql('select * from records where charge=?').get(id)
check(row,'Unknown charge')
const c=await tap(id)
check(c.id===id&&c.currency==='KWD'&&Math.round(c.amount*1000)===JSON.parse(row.data).total)
if(c.status==='CAPTURED')sql("update records set status='Received' where id=? and status='Awaiting payment'").run(row.id)
return {paid:c.status==='CAPTURED'}}
const attempts=new Map()
setInterval(()=>attempts.clear(),600000).unref()
async function api(a,b,req,res){
const token=digest(req.headers.cookie?.match(/(?:^|; )sid=([a-f0-9]+)/)?.[1]||'')
const email=sql('select email from sessions where token=? and expires>?').get(token,Date.now())?.email
const admin=email==='admin'
const cookie=v=>res.setHeader('Set-Cookie','sid='+v+'; HttpOnly; SameSite=Lax; Path=/; Max-Age='+(v?604800:0)+(SITE_URL?.startsWith('https:')?'; Secure':''))
if(a==='state'){
const rows=email?sql('select * from records '+(admin?'':'where email=? ')+'order by id desc limit 200').all(...(admin?[]:[email])):[]
return {online,admin,name:admin?'Admin':sql('select name from users where email=?').get(email||'')?.name,rows:rows.map(r=>({...r,data:JSON.parse(r.data)})),reviews:sql("select name,data from records join users using(email) where kind='review' and status='Published' order by id desc limit 30").all().map(r=>({...JSON.parse(r.data),name:r.name}))}}
if(a==='subscribe'){
const e=field(b.email).toLowerCase()
check(/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e),'Enter an email address')
sql('insert or ignore into subscribers values(?)').run(e)
return {}}
if(a==='logout'){sql('delete from sessions where token=?').run(token);cookie('');return {}}
if(['login','register'].includes(a)){
const ip=req.socket.remoteAddress
attempts.set(ip,(attempts.get(ip)||0)+1)
check(attempts.get(ip)<=40,'Too many attempts. Try again later.')
const e=field(b.email).toLowerCase(),p=field(b.password,256)
if(e==='admin'&&a==='login')check(ADMIN_PASSWORD&&ADMIN_PASSWORD.length>=12&&timingSafeEqual(Buffer.from(digest(p)),Buffer.from(digest(ADMIN_PASSWORD))),'Admin login unavailable or incorrect')
else{
check(/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)&&p.length>=8,'Enter an email and at least 8 password characters')
const user=sql('select * from users where email=?').get(e),salt=user?.salt||random()
const hash=await promisify(scrypt)(p,salt,64)
if(a==='register')check(sql('insert or ignore into users values(?,?,?,?)').run(e,field(b.name,40),salt,hash).changes,'Email already registered')
else check(user&&timingSafeEqual(hash,user.hash),'Incorrect email or password')}
const key=random()
sql('insert into sessions values(?,?,?)').run(digest(key),e,Date.now()+604800000);cookie(key);return {}}
check(email,'Please sign in')
if(a==='verify'){check(admin||sql('select id from records where email=? and charge=?').get(email,b.id));return verify(b.id)}
if(a==='update'){
const r=sql('select * from records where id=?').get(b.id)
check(r&&(admin||r.email===email))
const pickup=JSON.parse(r.data).mode==='Pickup'
const flow=stages.filter(x=>!pickup||x!=='Out for delivery')
const allowed=r.kind==='booking'?['Confirmed','Cancelled']:r.kind==='review'?['Hidden','Published']:[flow[flow.indexOf(r.status)+1],'Cancelled']
check(typeof b.status==='string'&&allowed.includes(b.status)&&!['Completed','Cancelled','Awaiting payment'].includes(r.status)&&(admin||b.status==='Cancelled'&&['Pending','Received','Confirmed'].includes(r.status))&&!(r.charge&&b.status==='Cancelled'),'Change unavailable')
sql('update records set status=? where id=?').run(b.status,r.id);return {}}
check(!admin,'Use a customer account')
function save(data,status){return sql('insert into records(email,kind,data,status) values(?,?,?,?)').run(email,a,JSON.stringify(data),status).lastInsertRowid}
if(a==='review'){
check([1,2,3,4,5].includes(b.rating)&&sql("select id from records where email=? and kind='order' and status='Completed'").get(email),'Complete an order before reviewing')
check(!sql("select id from records where email=? and kind='review'").get(email),'You already reviewed the café')
return {id:save({rating:b.rating,text:field(b.text,500)},'Published')}}
const phone=field(b.phone,8)
check(/^[2569]\d{7}$/.test(phone),'Enter an 8-digit Kuwait phone number')
if(a==='booking'){
const slot=field(b.slot,16),time=Date.parse(slot+':00+03:00')
check(/^\d{4}-\d\d-\d\dT(0[89]|1\d|2[01]):00$/.test(slot)&&time>Date.now()&&time<Date.now()+90*86400000&&Number.isInteger(b.people)&&b.people>=1&&b.people<=8,'Choose a future hourly slot within 90 days')
db.exec('begin immediate')
try{
check(sql("select count(*) n from records where kind='booking' and status!='Cancelled' and json_extract(data,'$.slot')=?").get(slot).n<6,'Fully booked. Choose another time.')
const id=save({slot,people:b.people,phone},'Pending');db.exec('commit');return {id}}
catch(e){db.exec('rollback');throw e}}
check(a==='order'&&Array.isArray(b.items)&&b.items.length&&b.items.length<=30&&['Delivery','Pickup'].includes(b.mode))
const items=b.items.map(({id,picks,adds,qty})=>({id,picks,adds,qty}))
const address=b.mode==='Delivery'?field(b.address,300):''
const total=items.reduce((s,i)=>s+price(i),address?750:0)
check(total===b.total&&(!b.online||online),'Check order total')
const id=save({phone,address,items,total,mode:b.mode,payment:b.online?'Tap':'Cash'},b.online?'Awaiting payment':'Received')
if(!b.online)return {id}
const c=await tap('',{amount:total/1000,currency:'KWD',customer_initiated:true,threeDSecure:true,save_card:false,reference:{order:String(id)},customer:{first_name:sql('select name from users where email=?').get(email).name,email,phone:{country_code:'965',number:phone}},source:{id:'src_all'},redirect:{url:SITE_URL+'/'},post:{url:SITE_URL+'/tap'}})
check(c.transaction?.url?.startsWith('https://'),'Payment unavailable')
sql('update records set charge=? where id=?').run(c.id,id)
return {url:c.transaction.url}}
createServer(async(req,res)=>{
res.setHeader('Cache-Control','no-store')
res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'")
try{
const path=new URL(req.url,'http://localhost').pathname
const mime={'/':'text/html','/app.mjs':'text/javascript','/menu.mjs':'text/javascript','/style.css':'text/css','/shakes.png':'image/png','/ingredients.png':'image/png','/glasses.png':'image/png'}
if(Object.hasOwn(mime,path)){res.setHeader('Content-Type',mime[path]);return res.end(await readFile('public'+(path==='/'?'/index.html':path)))}
check(req.method==='POST'&&(path==='/tap'||path.startsWith('/api/')&&req.headers['x-cafe']==='1'))
let raw='';req.setEncoding('utf8');for await(const chunk of req){raw+=chunk;check(raw.length<40000)}
const b=JSON.parse(raw)
res.setHeader('Content-Type','application/json')
res.end(JSON.stringify(path==='/tap'?await verify(b.id):await api(path.slice(5),b,req,res)))
}catch(e){if(e.cause!=='input')console.error(e.message);res.statusCode=400;res.end(JSON.stringify({error:e.cause==='input'?e.message:'Request failed. Please try again.'}))}
}).listen(Number(PORT),'127.0.0.1',()=>console.log('http://127.0.0.1:'+PORT))
