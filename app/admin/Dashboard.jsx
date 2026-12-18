'use client'
import {useEffect,useState} from 'react'
import {Record} from '../Dialogs'
import {Art,money} from '../ui'
import {flavors,lineup} from '../../lib/menu.mjs'
const tabs=['Overview','Products','Orders','Bookings','Reviews','Users']
async function api(key,body={}){
 const r=await fetch('/api/'+key,{method:'POST',headers:{'Content-Type':'application/json','x-cafe':'1'},body:JSON.stringify(body)})
 const result=await r.json()
 if(!r.ok)throw Error(result.error)
 return result
}
function Editor({product:p,onSave,onClose,busy}){
 return <form className="edit" onSubmit={e=>{
  e.preventDefault()
  const v=Object.fromEntries(new FormData(e.target))
  onSave('product',{id:p.id,version:p.version,name:v.name,description:v.description,price:Math.round(Number(v.price)*1000),category:v.category,stock:v.stock===''?null:Number(v.stock),artwork:+v.artwork,active:!!v.active})
 }}>
 <h2>{p.id!=null?'Edit product':'Add product'}</h2>
 <div className="fields"><label>Product name<input required name="name" maxLength={50} defaultValue={p.name}/></label>
 <label>Category<input required name="category" maxLength={24} defaultValue={p.category}/></label>
 <label>Regular price (KD)<input name="price" type="number" min=".501" max="999.999" step=".001" required defaultValue={p.price?(p.price/1000).toFixed(3):''}/></label>
 <label>Stock (blank for unlimited)<input type="number" name="stock" min="0" max="1000000" defaultValue={p.stock??''}/></label>
 <label>Shake artwork<select name="artwork" defaultValue={p.artwork??6}>{lineup.map(id=><option value={id} key={id}>{flavors[id][0]}</option>)}</select></label>
 <label className="publish"><input type="checkbox" name="active" defaultChecked={p.active??true}/> Show on menu</label></div>
 <label>Description<textarea name="description" maxLength={350} required defaultValue={p.description}/></label>
 <button className="solid" disabled={busy}>Save product</button><button type="button" onClick={onClose}>Cancel</button></form>
}
export default function Dashboard(){
 const [data,set]=useState(null),[tab,select]=useState('Overview'),[editing,edit]=useState(null),[query,search]=useState(''),[busy,setBusy]=useState(false),[error,fail]=useState('')
 async function run(key='state',body){
  if(busy)return
  setBusy(true);fail('')
  try{
   const result=await api(key,body)
   if(key==='logout')return location.replace('/')
   const next=key==='state'?result:await api('state')
   if(!next.admin)return location.replace('/')
   set(next);edit(null)
  }catch(e){fail(e.message)}finally{setBusy(false)}
 }
 useEffect(()=>{run()},[])
 function go(t){select(t);edit(null);search('');fail('')}
 const products=data?.products||[],rows=data?.rows||[],users=data?.users||[]
 const matches=x=>JSON.stringify(x).toLowerCase().includes(query.toLowerCase())
 const orders=rows.filter(x=>x.kind==='order')
 const pending=orders.filter(x=>!['Completed','Cancelled','Awaiting payment'].includes(x.status))
 const stock=products.filter(x=>!x.archived&&x.stock!==null&&x.stock<=5)
 const records=(tab==='Overview'?pending:rows.filter(r=>r.kind===tab.toLowerCase().slice(0,-1))).filter(matches)
 const completed=orders.filter(x=>x.status==='Completed').reduce((sum,x)=>sum+x.data.total,0)
 return <div className="office">
 <div className="top"><b>CHURN<sup>®</sup></b><span>Café admin</span><div>{data?.name}</div><button data-a="logout" onClick={()=>run('logout')}>Sign out ↗</button></div>
 <div className="tabs">{tabs.map(t=><button key={t} aria-pressed={t===tab} onClick={()=>go(t)}>{t}</button>)}</div>
 <section>
 <div className="line"><h1>{tab}</h1><div><button onClick={()=>run()} disabled={busy}>↻ Refresh</button>{tab==='Products'&&!editing&&<button className="solid" onClick={()=>edit({})}>+ Add product</button>}</div></div>
 {error&&<p role="alert">{error}</p>}
 {!data&&!error&&<p>Loading café…</p>}
 {data&&tab==='Overview'&&<>
 <div className="metrics">{[['Open orders',pending.length,'Orders'],['Completed sales',money(completed),'Orders'],['Low stock',stock.length,'Products'],['Customers',users.filter(u=>u.role==='user').length,'Users']].map(([k,v,t])=><button key={k} onClick={()=>go(t)}>{k}<strong>{v}</strong></button>)}</div>
 <p>Sales and order counts cover the most recent 200 activity records.</p>
 {stock.length>0&&<p>Five or fewer left · {stock.map(p=>p.name+' ('+p.stock+')').join(', ')}</p>}
 <h2>Open orders</h2></>}
 {editing&&<Editor product={editing} onClose={()=>edit(null)} onSave={run} busy={busy}/>}
 {data&&!editing&&tab!=='Overview'&&<input type="search" aria-label="Search" placeholder={'Search '+tab.toLowerCase()} value={query} onChange={e=>search(e.target.value)}/>}
 {tab==='Products'&&!editing&&<div className="tablebox"><table><thead><tr><th>Product</th><th>Price</th><th>Stock</th><th>Status</th><th>Actions</th></tr></thead>
 <tbody>{products.filter(matches).map(p=><tr key={p.id}><td><div className="identity"><span style={{background:flavors[p.artwork][2]}}><Art id={p.artwork}/></span><div><b>{p.name}</b><small>{p.category}</small></div></div></td><td>{money(p.price)}</td><td>{p.stock??'Unlimited'}</td><td>{p.archived?'Deleted':!p.active?'Hidden':p.stock===0?'Sold out':'Listed'}</td>
 <td>{p.archived?<button onClick={()=>run('restore',p)}>Restore as hidden</button>:<><button onClick={()=>edit(p)}>Edit</button><button className="danger" onClick={()=>{if(confirm('Remove '+p.name+' from the store? Existing orders will be preserved.'))run('archive',p)}}>Delete</button></>}</td></tr>)}</tbody></table></div>}
 {tab==='Users'&&<div className="tablebox"><table><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Verified</th><th>Joined</th></tr></thead><tbody>{users.filter(matches).map(u=><tr key={u.id}><td>{u.name||'—'}</td><td>{u.email}</td><td><b>{u.role}</b></td><td>{u.verified?'Yes':'Pending'}</td><td>{u.created_at.slice(0,10)}</td></tr>)}</tbody></table></div>}
 {data&&!['Products','Users'].includes(tab)&&<div className="records" onClick={e=>{
  const action=e.target.closest('[data-a]')?.dataset.a
  if(!action)return
  const [key,id,...status]=action.split(' ')
  run(key,{id:key==='verify'?id:+id,status:status.join(' ')})
 }}>{records.length===0&&<p>No matching records.</p>}{records.map(row=><Record key={row.id} row={row} admin/>)}</div>}
 </section></div>
}
