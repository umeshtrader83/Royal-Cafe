// Local Auth and PostgREST transport for browser tests. No calls to the hosted project.
const http=require('node:http')
const {createHash}=require('node:crypto')
const {readFileSync}=require('node:fs')
const {PGlite}=require('@electric-sql/pglite')
module.exports=async function testApi(){
 const db=new PGlite()
 const proof='local-test'
 const id='00000000-0000-0000-0000-000000000001'
 const user={id,email:'a@b.co',role:'authenticated',aud:'authenticated',app_metadata:{provider:'email'},user_metadata:{name:'Test'},created_at:new Date().toISOString()}
 const admin={...user,id:id.slice(0,-1)+'2',email:'staff@example.com',user_metadata:{name:'Manager'}}
 const encode=x=>Buffer.from(JSON.stringify(x)).toString('base64url')
 const exp=Math.floor(Date.now()/1000)+3600
 const jwt=[encode({alg:'HS256',typ:'JWT'}),encode({sub:id,role:'authenticated',exp}),encode('test')].join('.')
 const adminJwt=[encode({alg:'HS256',typ:'JWT'}),encode({sub:admin.id,role:'authenticated',exp}),encode('staff')].join('.')
 await db.exec(`create role anon; create role authenticated; create schema auth;
 create table auth.users(id uuid primary key,email text,raw_user_meta_data jsonb,email_confirmed_at timestamptz default now(),created_at timestamptz default now());
 insert into auth.users values('00000000-0000-0000-0000-000000000001'); create function auth.uid() returns uuid language sql as 'select nullif(current_setting(''test.uid'',true),'''')::uuid';`)
 await db.exec(readFileSync('supabase/migrations/20261215_cafe.sql','utf8').replace('__CAFE_HASH__',createHash('sha256').update(proof).digest('hex')))
 await db.exec(readFileSync('supabase/migrations/20261218_shop.sql','utf8'))
 await db.query("insert into public.cafe_admin_invites(email) values($1)",[createHash('sha256').update(admin.email).digest('hex')])
 await db.query("insert into auth.users(id,email,email_confirmed_at) values($1,$2,null)",[admin.id,admin.email])
 const pending=await db.query("select role from public.cafe_users where id=$1",[admin.id])
 if(pending.rows[0].role!=='user')throw Error('Unverified admin invitation')
 await db.query("update auth.users set email_confirmed_at=now() where id=$1",[admin.id])
 const server=http.createServer(async(req,res)=>{
  const path=req.url.split('?')[0]
  const actor=req.headers.authorization==='Bearer '+jwt?user:req.headers.authorization==='Bearer '+adminJwt?admin:null
  let raw=''
  for await(const chunk of req)raw+=chunk
  const body=JSON.parse(raw||'{}')
  function send(value,status=200){
   res.writeHead(status,{'Content-Type':'application/json'})
   res.end(JSON.stringify(value))
  }
  try{
   if(path==='/auth/v1/user'&&actor)return send(actor)
   if(path==='/auth/v1/logout')return send({})
   if(['/auth/v1/signup','/auth/v1/token'].includes(path)&&[user.email,admin.email].includes(body.email)&&body.password==='test123456'){
    return send({user:body.email===admin.email?admin:user,access_token:body.email===admin.email?adminJwt:jwt,refresh_token:'local',expires_in:3600,expires_at:exp,token_type:'bearer'})
   }
   if(path==='/rest/v1/rpc/cafe_store'){
    const result=await db.transaction(async tx=>{
     await tx.query("select set_config('test.uid',$1,true)",[actor?.id||''])
     
     return (await tx.query('select public.cafe_store($1,$2,$3) as result',[body.op,JSON.stringify(body.p),body.proof])).rows[0].result
    })
    return send(result)
   }
   send({message:'Unexpected test request '+path},400)
  }catch(e){console.error(e.message);send({message:e.message,code:e.code},400)}
 })
 await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve))
 process.env.SUPABASE_SERVER_URL='http://127.0.0.1:'+server.address().port
 process.env.CAFE_STORE_SECRET=proof
 return async()=>{server.close();await db.close()}
}


