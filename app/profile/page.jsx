import {cookies} from 'next/headers'
import {redirect} from 'next/navigation'
import {createClient} from '../../utils/supabase/server'
import {orderTopic} from '../../lib/order-events.mjs'
import Profile from './Profile'
import './profile.css'

export const metadata={title:'My profile · Royal Cafe',robots:{index:false}}

export default async function ProfilePage(){
 const client=createClient(await cookies())
 const {data:{user}}=await client.auth.getUser()
 if(!user?.email)redirect('/?signin=1')
 const {data,error}=await client.rpc('cafe_store',{op:'state',p:{},proof:process.env.CAFE_STORE_SECRET})
 if(error||!data)throw new Error('Could not load your profile')
 if(data.admin)redirect('/admin')
 return <Profile topic={orderTopic(user.id)} name={String(user.user_metadata?.name||'Customer').slice(0,40)} email={user.email} rows={data.rows}/>
}
