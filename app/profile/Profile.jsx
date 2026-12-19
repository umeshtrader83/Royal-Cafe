'use client'
import {useState,useTransition} from 'react'
import {useRouter} from 'next/navigation'
import {useOrderUpdates} from './useOrderUpdates'
import {Record} from '../Dialogs'
import {api} from '../api-client'

export default function Profile({name,email,rows,topic}){
 const router=useRouter()
 const [refreshing,transition]=useTransition()
 const [saving,setSaving]=useState(false)
 const [message,setMessage]=useState('')
 const [error,setError]=useState('')
 const busy=saving||refreshing
 function refresh(){transition(()=>router.refresh())}

 async function changePassword(event){
  event.preventDefault()
  const form=event.currentTarget
  const {current,password,confirm}=Object.fromEntries(new FormData(form))
  if(password!==confirm)return setMessage('New passwords do not match.')
  setSaving(true)
  setMessage('')
  try{
   await api('password',{current,password})
   form.reset()
   setMessage('Password updated.')
  }catch(e){setMessage(e.message)}
  finally{setSaving(false)}
 }

 async function action(event){
  const value=event.target.closest('[data-a]')?.dataset.a
  if(!value||busy)return
  const [op,id,status]=value.split(' ')
  setSaving(true)
  setError('')
  try{
   if(op==='logout'){
    await api('logout')
    location.replace('/')
    return
   }
   if(op==='verify')await api('verify',{id})
   if(op==='update')await api('update',{id:Number(id),status})
   refresh()
  }catch(e){setError(e.message)}
  finally{setSaving(false)}
 }

 const orders=rows.filter(r=>r.kind==='order')
 const active=orders.some(row=>!['Completed','Cancelled'].includes(row.status))
 const live=useOrderUpdates(topic,active)
 const activity=rows.filter(r=>r.kind!=='order')
 return <div className="profile" onClick={action}>
  <div className="profile-top"><a className="logo" href="/">CHURN<sup>®</sup></a>
   <a href="/#menu">Back to menu</a><button disabled={busy} data-a="logout">Sign out</button></div>
  <h1>My profile</h1>
  <div className="profile-grid">
   <section><h2>Account details</h2>
    <dl><dt>Name</dt><dd>{name}</dd><dt>Email</dt><dd>{email}</dd><dt>Password</dt><dd>••••••••</dd></dl>
    <details><summary>Change password</summary>
     <form onSubmit={changePassword}>
      <label>Current password<input type="password" autoComplete="current-password" required name="current" maxLength={256}/></label>
      <label>New password<input type="password" autoComplete="new-password" required name="password" minLength={8} maxLength={256} placeholder="At least 8 characters"/></label>
      <label>Confirm new password<input type="password" autoComplete="new-password" required name="confirm" minLength={8} maxLength={256}/></label>
      <button disabled={busy}>Update password</button>
      <div role="status">{message}</div>
     </form>
    </details>
   </section>
   <section aria-busy={busy}>
    <div className="orders-heading"><h2>My orders</h2><button data-a="refresh" disabled={busy}>{refreshing?'Refreshing…':'Refresh'}</button></div>
    {active&&<p className="order-sync">{live?'Live updates on':'Checking for updates automatically'}</p>}
    <div role="alert">{error}</div>
    {orders.length===0&&<p>No orders yet. <a href="/#menu">Explore the menu</a></p>}
    <div aria-live="polite" aria-relevant="additions text">{orders.map(row=><Record key={row.id} row={row}/>)}</div>
    {activity.length>0&&<details className="other-activity"><summary>Bookings and reviews</summary>
     {activity.map(row=><Record key={row.id} row={row}/>)}</details>}
   </section>
  </div>
 </div>
}
