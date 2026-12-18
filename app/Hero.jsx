import {useEffect,useRef,useState} from 'react'
import {flavors,lineup as artIds,options,extras,price} from '../lib/menu.mjs'
import {lines,tags} from './data'
import {Art,Button,money,fresh} from './ui'

export function Hero({products,item,setItem,paused,setPaused,open}){
 const {id,picks,adds,qty}=item
 const lineup=products.map(p=>p.id)
 const product=products.find(p=>p.id===id)
 const index=artIds.indexOf(product.artwork)
 const {name,description:desc,stock,artwork}=product
 const [,,bg,,,word]=flavors[artwork]
 const old=useRef(artwork),start=useRef(0)
 const [leaving,setLeaving]=useState(null)
 const select=next=>setItem(prev=>({...prev,id:next}))
 const step=delta=>select(lineup[(lineup.indexOf(id)+delta+lineup.length)%lineup.length])
 useEffect(()=>{
  if(old.current===artwork)return
  const last=old.current
  old.current=artwork
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
  setLeaving(last)
  const timer=setTimeout(()=>setLeaving(null),1000)
  return ()=>clearTimeout(timer)
 },[artwork])
 useEffect(()=>{
  if(paused||open)return
  const timer=setInterval(()=>{
   if(document.hidden||scrollY>150||document.querySelector('#builder:hover,#builder:focus-within,#picker:hover,#picker:focus-within'))return
   setItem(prev=>({...prev,id:lineup[(lineup.indexOf(prev.id)+1)%lineup.length]}))
  },3500)
  return ()=>clearInterval(timer)
 },[id,paused,open,setItem,products])
 const dir=(index-artIds.indexOf(leaving)+6)%6===5?-1:1
 const title=paused?'Play carousel':'Pause carousel'
 return <main>
 <div className="word" aria-hidden="true">{word.toUpperCase()}</div>
 <section id="info" key={id}><div className="label">{String(lineup.indexOf(id)+1).padStart(2,'0')} &nbsp; ━━━ &nbsp; SIGNATURE SHAKES
 <button className="rotation" title={title} aria-label={title} onClick={()=>setPaused(!paused)}>{paused?'▶':'Ⅱ'}</button></div>
 <h1 style={name.length>15?{whiteSpace:'normal',overflowWrap:'anywhere',fontSize:'clamp(32px,4vw,65px)'}:{}}>{name.split(' ')[0]}<br/><em>{name.split(' ').slice(1).join(' ')}</em></h1>
 <strong>{lines[index]}</strong><p>{desc}</p>
 <div className="tags">{tags[index].split(',').map(t=><span key={t}>{t}</span>)}</div>
 <div className="cost">{(price({...item,qty:1})/1000).toFixed(3)} <small>KD</small></div></section>
 <section className="center"><div id="hero" style={{'--dir':dir}} onTouchStart={e=>start.current=e.touches[0].clientX} onTouchEnd={e=>{const dx=e.changedTouches[0].clientX-start.current;if(Math.abs(dx)>50)step(dx>0?-1:1)}}>
 <Art fruit id={artwork}/><Art fruit id={artwork}/>
 {leaving!==null&&<><Art key={'old'+leaving} id={leaving} leaving/><svg className="pour" key={id} viewBox="0 0 500 500" style={{scale:dir+' 1'}} aria-hidden="true">
 <path pathLength="1" d="M72 124 C125 252 192 -26 346 105 S474 122 485 152" fill="none" stroke={bg} strokeWidth="21" strokeLinecap="round"/>
 <path pathLength="1" d="M72 120 C125 248 192 -30 346 101 S474 118 485 148" fill="none" stroke="#fff9" strokeWidth="4" strokeLinecap="round"/></svg></>}
 <Art key={id} id={artwork}/></div>
 <div id="picker"><Button action="prev" className="arrow" onClick={()=>step(-1)}>←</Button>
 {lineup.map(j=><Button key={j} title={products.find(p=>p.id===j).name} aria-label={products.find(p=>p.id===j).name} className={'thumb '+(id===j?'active':'')} style={{backgroundColor:flavors[products.find(p=>p.id===j).artwork][2]}} action={'select '+j} onClick={()=>select(j)}><Art id={products.find(p=>p.id===j).artwork}/></Button>)}
 <Button action="next" className="arrow" onClick={()=>step(1)}>→</Button></div></section>
 <aside id="builder" onClick={()=>setPaused(true)}>
 <div className="line"><h2>Build yours</h2><Button className="reset" action="reset" onClick={()=>setItem(fresh(id))}>↺ &nbsp; Reset</Button></div>
 {options.map(([label,values,fees],i)=><div key={label}><h4>{label}</h4><div className="group">
 {values.map((v,j)=><Button key={v} action={'pick '+i+' '+j} className={picks[i]===j?'dark':''} onClick={()=>setItem({...item,picks:picks.with(i,j)})}>{v}{i===0?<small>{[12,16,20][j]} oz</small>:fees[j]?<small>+0.250</small>:null}</Button>)}</div></div>)}
 <h4>Extras</h4>{extras.map((x,i)=><label key={x} className="line"><input type="checkbox" checked={adds[i]} onChange={e=>setItem({...item,adds:adds.with(i,e.target.checked)})}/>{x}<span>+{money(i===2?500:150)}</span></label>)}
 <div className="buy"><div><Button action="less" onClick={()=>setItem({...item,qty:Math.max(1,qty-1)})}>−</Button>{qty}<Button action="more" onClick={()=>setItem({...item,qty:Math.min(20,qty+1)})}>+</Button></div>
 <Button action="add" disabled={stock===0} className="dark">{stock===0?'Sold out':'Add to bag'} &nbsp; · &nbsp; {money(price(item))}</Button></div></aside>
 </main>
}
