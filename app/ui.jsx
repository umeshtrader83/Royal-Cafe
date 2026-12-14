import {lineup} from '../lib/menu.mjs'
export const money=n=>(n/1000).toFixed(3)+' KD'
export const fresh=id=>({id,picks:[1,0,1,1],adds:[false,false,false],qty:1})
export function Art({id,fruit=false,leaving=false}){
 const i=lineup.indexOf(id)
 return <div aria-hidden="true" className={fruit?'fruit':leaving?'art leaving':'art'} style={{backgroundPosition:i%3*50+'% '+(i>2?100:0)+'%'}}/>
}
export function Button({action,children,...props}){
 return <button type="button" data-a={action} {...props}>{children}</button>
}
