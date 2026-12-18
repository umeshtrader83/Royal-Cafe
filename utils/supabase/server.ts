import {createServerClient} from '@supabase/ssr'
import {cookies} from 'next/headers'
export function createClient(store:Awaited<ReturnType<typeof cookies>>){
 return createServerClient(
  process.env.SUPABASE_SERVER_URL||process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  {cookies:{
   getAll:()=>store.getAll(),
   setAll(values){for(const {name,value,options} of values)store.set(name,value,options)}
  }})
}
