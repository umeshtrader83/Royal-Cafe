import {cookies} from 'next/headers'
import {redirect} from 'next/navigation'
import {createClient} from '../../utils/supabase/server'
import Dashboard from './Dashboard'
import './admin.css'

export const metadata={title:'Royal Cafe · Café administration',robots:{index:false}}
export default async function Admin(){
 const auth=createClient(await cookies())
 const {data:{user}}=await auth.auth.getUser()
 if(!user)redirect('/?signin=1')
 const {data,error}=await auth.rpc('cafe_store',{op:'identity',p:{},proof:process.env.CAFE_STORE_SECRET})
 if(error||data?.role!=='admin')redirect('/')
 return <Dashboard/>
}
