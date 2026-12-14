import {useEffect,useRef,useState} from 'react'
import {flavors,lineup,options,extras,price} from '../lib/menu.mjs'
import {lines,tags} from './data'
import {Art,Button,money,fresh} from './ui'

export function Hero({item,setItem,paused,setPaused,open}){
 const {id,picks,adds,qty}=item
 const index=lineup.indexOf(id)
 const [name,,bg,,desc,word]=flavors[id]
 const old=useRef(id),start=useRef(0)
 const [leaving,setLeaving]=useState(null)
 const select=next=>setItem(prev=>({...prev,id:next}))
 const step=delta=>select(lineup[(index+delta+6)%6])
 useEffect(()=>{
  if(old.current===id)return
  const last=old.current
  old.current=id
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
  setLeaving(last)
  const timer=setTimeout(()=>setLeaving(null),1000)
  return ()=>clearTimeout(timer)
 },[id])
 useEffect(()=>{
  if(paused||open)return
  const timer=setInterval(()=>{
   if(document.hidden||scrollY>150||document.querySelector('#builder:hover,#builder:focus-within,#picker:hover,#picker:focus-within'))return
   setItem(prev=>({...prev,id:lineup[(lineup.indexOf(prev.id)+1)%6]}))
  },3500)
  return ()=>clearInterval(timer)
 },[id,paused,open,setItem])
 const dir=(index-lineup.indexOf(leaving)+6)%6===5?-1:1
 const title=paused?'Play carousel':'Pause carousel'
 return <main>
 <div className="word" aria-hidden="true">{word.toUpperCase()}</div>
 <section id="info" key={id}><div className="label">0{index+1} &nbsp; ━━━ &nbsp; SIGNATURE SHAKES
 <button className="rotation" title={title} aria-label={title} onClick={()=>setPaused(!paused)}>{paused?'▶':'Ⅱ'}</button></div>
 <h1>{name.split(' ')[0]}<br/><em>{name.split(' ')[1]}</em></h1>
 <strong>{lines[index]}</strong><p>{desc}</p>
 <div className="tags">{tags[index].split(',').map(t=><span key={t}>{t}</span>)}</div>
 <div className="cost">{(price({...item,qty:1})/1000).toFixed(3)} <small>KD</small></div></section>
 <section className="center"><div id="hero" style={{'--dir':dir}} onTouchStart={e=>start.current=e.touches[0].clientX} onTouchEnd={e=>{const dx=e.changedTouches[0].clientX-start.current;if(Math.abs(dx)>50)step(dx>0?-1:1)}}>
 <Art fruit id={id}/><Art fruit id={id}/>
 {leaving!==null&&<><Art key={'old'+leaving} id={leaving} leaving/><svg className="pour" key={id} viewBox="0 0 500 500" style={{scale:dir+' 1'}} aria-hidden="true">
 <path pathLength="1" d="M72 124 C125 252 192 -26 346 105 S474 122 485 152" fill="none" stroke={bg} strokeWidth="21" strokeLinecap="round"/>
 <path pathLength="1" d="M72 120 C125 248 192 -30 346 101 S474 118 485 148" fill="none" stroke="#fff9" strokeWidth="4" strokeLinecap="round"/></svg></>}
 <Art key={id} id={id}/></div>
 <div id="picker"><Button action="prev" className="arrow" onClick={()=>step(-1)}>←</Button>
 {lineup.map(j=><Button key={j} title={flavors[j][0]} aria-label={flavors[j][0]} className={'thumb '+(id===j?'active':'')} style={{backgroundColor:flavors[j][2]}} action={'select '+j} onClick={()=>select(j)}><Art id={j}/></Button>)}
 <Button action="next" className="arrow" onClick={()=>step(1)}>→</Button></div></section>
 <aside id="builder" onClick={()=>setPaused(true)}>
 <div className="line"><h2>Build yours</h2><Button className="reset" action="reset" onClick={()=>setItem(fresh(id))}>↺ &nbsp; Reset</Button></div>
 {options.map(([label,values,fees],i)=><div key={label}><h4>{label}</h4><div className="group">
 {values.map((v,j)=><Button key={v} action={'pick '+i+' '+j} className={picks[i]===j?'dark':''} onClick={()=>setItem({...item,picks:picks.with(i,j)})}>{v}{i===0?<small>{[12,16,20][j]} oz</small>:fees[j]?<small>+0.250</small>:null}</Button>)}</div></div>)}
 <h4>Extras</h4>{extras.map((x,i)=><label key={x} className="line"><input type="checkbox" checked={adds[i]} onChange={e=>setItem({...item,adds:adds.with(i,e.target.checked)})}/>{x}<span>+{money(i===2?500:150)}</span></label>)}
 <div className="buy"><div><Button action="less" onClick={()=>setItem({...item,qty:Math.max(1,qty-1)})}>−</Button>{qty}<Button action="more" onClick={()=>setItem({...item,qty:Math.min(20,qty+1)})}>+</Button></div>
 <Button action="add" className="dark">Add to bag &nbsp; · &nbsp; {money(price(item))}</Button></div></aside>
 </main>
}
