import {createHmac} from 'node:crypto'

// A topic is an opaque wake-up signal. Only the authenticated profile reads orders.
export function orderTopic(ownerId){
 return 'orders-'+createHmac('sha256',process.env.CAFE_STORE_SECRET)
  .update('profile-orders:'+ownerId).digest('hex')
}

export async function notifyOrders(ownerId){
 try{
  const url=process.env.SUPABASE_SERVER_URL||process.env.NEXT_PUBLIC_SUPABASE_URL
  const response=await fetch(url+'/realtime/v1/api/broadcast',{
   method:'POST',
   headers:{apikey:process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,'Content-Type':'application/json'},
   body:JSON.stringify({messages:[{topic:orderTopic(ownerId),event:'changed',payload:{},private:false}]}),
   signal:AbortSignal.timeout(2000)
  })
  if(!response.ok)throw Error()
 }catch{
  // The order has already committed. Never report a failed mutation on a missed signal.
  console.warn('Order notification unavailable. Profile will reconcile automatically.')
 }
}
