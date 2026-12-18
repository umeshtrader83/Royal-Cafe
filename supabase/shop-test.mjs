import assert from 'node:assert/strict'
import start from './test-api.cjs'
const close=await start()
const post=async(path,body,token)=>{
 const r=await fetch(process.env.SUPABASE_SERVER_URL+path,{method:'POST',body:JSON.stringify(body),headers:{Authorization:'Bearer '+token}})
 const value=await r.json()
 if(!r.ok)throw Error(value.message)
 return value
}
try{
 const sign=async email=>(await post('/auth/v1/token',{email,password:'test123456'})).access_token
 const admin=await sign('staff@example.com'),user=await sign('a@b.co')
 const call=(token,op,p={})=>post('/rest/v1/rpc/cafe_store',{op,p,proof:'local-test'},token)
 const products=async()=> (await call(user,'state')).products
 assert.equal((await call(admin,'state')).users.length,2)
 assert.deepEqual((await call(user,'state',{staff:true})).users,[])
 assert.equal((await call(undefined,'identity')).admin,false)
 const product={name:'Test',description:'Test stock',category:'Nut',artwork:0,stock:1,price:2200,active:true}
 await assert.rejects(call(user,'product',product),/Admin access/)
 const saved=await call(admin,'product',product)
 assert.equal((await products()).at(-1).name,'Test')
 const edited=await call(admin,'product',{...saved,price:2500})
 await assert.rejects(call(admin,'product',saved),/Inventory changed/)
 const order=base=>call(user,'save',{kind:'order',email:'a@b.co',name:'Test',status:'Received',data:{items:[{id:saved.id,name:'Test',base,qty:1}]}})
 await assert.rejects(order(2200),/Menu changed/)
 const id=await order(2500)
 await assert.rejects(order(2500),/Not enough stock/)
 assert.equal((await products()).at(-1).stock,0)
 await call(user,'update',{id,status:'Cancelled',before:'Received'})
 assert.equal((await products()).at(-1).stock,1)
 const current=(await products()).at(-1)
 await assert.rejects(call(user,'archive',current),/Admin access/)
 const archived=await call(admin,'archive',current)
 assert.equal((await products()).length,6)
 assert.equal((await call(admin,'restore',archived)).active,false)
 console.log('Product and role checks passed')
}finally{await close()}
