import {useEffect,useState} from 'react'
import {useRouter} from 'next/navigation'
import {createClient} from '../../utils/supabase/client'

export function useOrderUpdates(topic,active){
 const router=useRouter()
 const [live,setLive]=useState(false)
 useEffect(()=>{
  const client=createClient()
  let closed=false,connected=false,timer,poll
  function sync(){
   if(closed||document.hidden)return
   clearTimeout(timer)
   timer=setTimeout(()=>router.refresh(),100)
  }
  const channel=client.channel(topic).on('broadcast',{event:'changed'},sync)
   .subscribe(status=>{
    if(closed)return
    connected=status==='SUBSCRIBED'
    setLive(connected)
    if(active)schedule()
    if(connected)sync()
   })
  // Recover missed events after suspension or network loss.
  function schedule(){
   clearTimeout(poll)
   poll=setTimeout(()=>{
    sync()
    schedule()
   },connected?60000:5000)
  }
  if(active)schedule()
  document.addEventListener('visibilitychange',sync)
  window.addEventListener('online',sync)
  return ()=>{
   closed=true
   clearTimeout(timer)
   clearTimeout(poll)
   document.removeEventListener('visibilitychange',sync)
   window.removeEventListener('online',sync)
   void client.removeChannel(channel)
  }
 },[topic,active,router])
 return live
}
