import {useEffect,useRef} from 'react'
import {extras,options,flavors,price,stages} from '../lib/menu.mjs'
import {Button,money} from './ui'

function Description({item}){
 const choices=item.picks.map((p,i)=>options[i][1][p])
 return <><b>{item.qty} × {item.name||flavors[item.id]?.[0]}</b> · {money(item.lineTotal??price(item))}<p>{choices.concat(extras.filter((_,i)=>item.adds[i])).join(' / ')}</p></>
}
export function Record({row,admin}){
 const {id,kind,status,data:d,email,charge}=row
 const flow=stages.filter(x=>d.mode!=='Pickup'||x!=='Out for delivery')
 const next=kind==='booking'?(status==='Pending'?'Confirmed':null):kind==='review'?(status==='Published'?'Hidden':'Published'):flow.includes(status)?flow[flow.indexOf(status)+1]:null
 return <article><b>#{id} · {kind} · {status}</b><p>{admin&&email} {d.phone}</p>
 {kind==='booking'?d.slot.replace('T',' ')+' · '+d.people+' guests':kind==='review'?d.text:<>{d.items.map((it,j)=><Description key={j} item={it}/>)}{d.mode} {d.address}<p>{money(d.total)} · {d.payment}</p></>}
 {next&&admin&&<Button action={'update '+id+' '+next} className="dark">→ {next}</Button>}
 {!charge&&['Received','Confirmed','Pending'].includes(status)&&<Button action={'update '+id+' Cancelled'}>Cancel</Button>}
 {charge&&status==='Awaiting payment'&&<Button action={'verify '+charge}>Check payment</Button>}</article>
}
function Phone(){return <label>Phone (+965)<input required name="phone" type="tel" pattern="[2569][0-9]{7}"/></label>}
function Form({id,label,children}){
 return <form id={id}>{children}<button className="dark wide">{label}</button></form>
}
export default function Dialogs({view,close,state,cart,total,mode,error,busy}){
 const ref=useRef(null)
 useEffect(()=>{
  const dialog=ref.current
  if(view){dialog.showModal();dialog.scrollTop=0}
  else dialog.close()
 },[view])
 const reg=view==='register'
 const titles={register:'Create account',signin:'Sign in',bag:'Your bag',account:'My account',checkout:'Checkout',book:'Book a table',reviews:'Customer reviews',review:'Review Churn',subscribe:'You’re on the list',error:'Something went wrong'}
 return <dialog ref={ref} onCancel={close} aria-labelledby="title">
 <Button className="close" action="close" aria-label="Close">×</Button>
 <div id="content" key={view} aria-busy={busy}><h2 id="title">{titles[view]}</h2>
 {(reg||view==='signin')&&<>
 <Form id={reg?'register':'login'} label={reg?'Register':'Sign in'}>
 {reg&&<label>Name<input name="name" required/></label>}
 <label>Email<input type="email" name="email" required/></label>
 <label>Password<input type="password" name="password" minLength={8} required/></label></Form>
 <Button action={reg?'signin':'register'}>{reg?'Sign in':'Create account'}</Button>
 </>}
 {view==='bag'&&(cart.length?<>{cart.map((it,i)=><article key={i}><Description item={it}/>{!state.products?.some(p=>p.id===it.id&&(p.stock===null||p.stock>=it.qty))&&<strong>Unavailable · </strong>}<Button action={'remove '+i}>Remove</Button></article>)}
 <div className="group">{['Delivery','Pickup'].map(m=><Button key={m} action={m} className={mode===m?'dark':''}>{m}</Button>)}</div>
 <p>{mode==='Delivery'?'Delivery fee · 0.750 KD':'Pickup at Churn · Kuwait City'}</p><Button action="checkout" className="dark wide">Checkout · {money(total)}</Button><Button action="close" className="wide">Continue shopping</Button></>:<><p>Your bag is empty.</p><Button action="menu" className="dark wide">Explore shakes</Button></>)}
 {view==='account'&&<><p>{state.name}</p><Button action="account">Refresh</Button><Button action="logout">Sign out</Button>
 {!state.rows.length&&<p>No activity yet.</p>}{state.rows.map(r=><Record key={r.id} row={r} admin={state.admin}/>)}</>}
 {view==='checkout'&&<>
 <article>{cart.map((it,i)=><div key={i}><Description item={it}/></div>)}
 <p>{mode==='Delivery'?'Delivery fee · 0.750 KD':'Pickup at Churn · Kuwait City'}</p>
 <strong>Total · {money(total)}</strong></article>
 <Button action="bag">Edit bag</Button>
 <Form id="order" label={'Place order · '+money(total)}><Phone/>
 {mode==='Delivery'&&<label>Area, block, street and building<input required name="address"/></label>}
 <label>Payment<select name="payment"><option>Cash</option><option value="tap" disabled={!state.online}>Tap · KNET / Card {state.online?'':'(unavailable)'}</option></select></label></Form></>}
 {view==='book'&&<><p>Kuwait City · One hour per booking</p><Form id="booking" label="Request table">
 <label>Date<input type="date" name="date" required/></label>
 <label>Time in Kuwait<select name="time">{Array.from({length:14},(_,i)=><option key={i}>{String(i+8).padStart(2,'0')+':00'}</option>)}</select></label>
 <label>Guests<input required name="people" type="number" min="1" max="8" defaultValue="2"/></label><Phone/></Form></>}
 {view==='reviews'&&<><Button action="review" className="dark wide">Write a review</Button>
 {state.reviews.map((r,i)=><article key={i}>{r.name} · {'★'.repeat(r.rating)}<p>{r.text}</p></article>)}
 {!state.reviews.length&&<p>No reviews yet.</p>}</>}
 {view==='review'&&<><p>One review per customer after a completed order.</p><Form id="review" label="Publish review">
 <select name="rating">{[5,4,3,2,1].map(i=><option key={i} value={i}>{'★'.repeat(i)}</option>)}</select>
 <textarea name="text" required maxLength={500} placeholder="How was your shake?"/></Form></>}
 {view==='subscribe'&&<p>Your email has been saved for new flavour announcements.</p>}
 </div><p id="error" role="alert">{error}</p></dialog>
}
