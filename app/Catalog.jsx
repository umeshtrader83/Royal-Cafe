import {useState} from 'react'
import {flavors,lineup} from '../lib/menu.mjs'
import {Art,Button,money} from './ui'
import {tags,categories,sources,notes} from './data'
const story='A shake is a slow thing. Thick enough to stand a straw in, and worth the long way to the bottom of the glass.'
const tones=id=>({'--tone':flavors[id][2],'--text':flavors[id][3]})
export default function Catalog({products}){
 const [filter,setFilter]=useState('All')
 return <>
 <section id="menu" className="paper">
 <div className="drips" aria-hidden="true">{Array.from({length:58},(_,i)=><i key={i} style={{height:Math.round(20+75*Math.sin(i*i*19.37+i*4.1)**2)+'%',flex:1+i%4}}/>)}</div>
 <div className="label">The menu · Signature thickshakes</div>
 <h2 className="poster">On the<br/>counter</h2>
 <div id="filters">{['All',...new Set(products.map(p=>p.category))].map(x=><Button key={x} action={'filter '+x} onClick={()=>setFilter(x)} aria-pressed={filter===x}>{x}</Button>)}</div>
 <div id="products" className="grid">{products.map(({id,artwork,name,price:p,description:desc,category,stock})=>{
 const word=flavors[artwork][5]
 return <div key={id} className="card" style={tones(artwork)} hidden={filter!=='All'&&filter!==category}>
 <div className="display"><b aria-hidden="true">{word}</b><Art id={artwork} fruit/><Art id={artwork} fruit/><Art id={artwork}/></div>
 <div className="line"><small>{category} · {stock===null?'Thickshake':stock+' left'}</small><b>{money(p)}</b></div>
 <h3>{name}</h3><p>{desc}</p><div className="controls"><Button action={'explore '+id}>Explore flavour</Button><Button disabled={stock===0} action={'quick '+id}>{stock===0?'Sold out':'Add +'}</Button></div></div>
 })}</div>
 <p>Regular prices in KD · Contains dairy. Our kitchen handles nuts and gluten.</p>
 </section>
 <section id="ingredients" className="night">
 <div className="label">Inside the glass</div><h2 className="poster">What<br/>goes in.</h2>
 <div className="grid" id="sources">{lineup.map((id,i)=><div key={id} className="source" style={tones(id)}><b aria-hidden="true">0{i+1}</b><Art id={id} fruit/><h3>{sources[i]}</h3><p>{notes[i]}</p></div>)}</div>
 <div className="ticker" aria-hidden="true">{[0,1].map(k=><div key={k}>{lineup.map(id=><span key={id} style={{color:flavors[id][2]}}>{flavors[id][5]} ✦ </span>)}</div>)}</div>
 <div className="story"><div className="label">✦ The Churn</div><blockquote>{story.split(' ').map((w,i)=><span key={i}>{w} </span>)}</blockquote><p>Every base is churned in small batches. Real fruit, roasted nuts and cocoa cookies go into the blender. Six flavours, one heavy glass.</p></div>
 </section></>
}
