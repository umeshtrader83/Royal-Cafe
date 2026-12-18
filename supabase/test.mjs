import {PGlite} from '@electric-sql/pglite'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
const db=new PGlite()
const sql=readFileSync('supabase/migrations/20261215_cafe.sql','utf8').replace('__CAFE_HASH__',createHash('sha256').update('test').digest('hex'))
await db.exec(`create role anon;create role authenticated;create schema auth;
create table auth.users(id uuid primary key);
insert into auth.users values('00000000-0000-0000-0000-000000000001');
create function auth.uid() returns uuid language sql as 'select id from auth.users limit 1';`)
await db.exec(sql)
await db.exec('set role anon')
const call=async(op,p={},key='test')=>(await db.query('select public.cafe_store($1,$2,$3) as value',[op,JSON.stringify(p),key])).rows[0].value
await assert.rejects(call('state',{},'wrong'),/Access denied/)
await assert.rejects(db.query('select * from public.cafe_records'),/permission denied/)
const save=(kind,status,data={})=>call('save',{kind,status,data,email:'test@example.com',name:'Test'})
for(let i=0;i<6;i++)await save('booking','Pending',{slot:'2030-10-01T10:00'})
await assert.rejects(save('booking','Pending',{slot:'2030-10-01T10:00'}),/Fully booked/)
await assert.rejects(save('review','Published'),/Complete an order/)
const id=await save('order','Received')
await call('update',{id,before:'Received',status:'Completed'})
await save('review','Published',{text:'OK',rating:5})
assert.equal((await call('state')).reviews[0].name,'Test')
await assert.rejects(save('review','Published'),/duplicate key/)
await call('staff_login',{token:'x'})
assert.equal(await call('staff',{token:'x'}),true)
await call('staff_logout',{token:'x'})
assert.equal(await call('staff',{token:'x'}),false)
await db.close()
console.log('PostgreSQL checks passed')
