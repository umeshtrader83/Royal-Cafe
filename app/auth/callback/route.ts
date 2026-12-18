import {cookies} from 'next/headers'
import {NextResponse} from 'next/server'
import {createClient} from '../../../utils/supabase/server'
export async function GET(request:Request){
 const code=new URL(request.url).searchParams.get('code')
 const client=createClient(await cookies())
 const ok=code&&!(await client.auth.exchangeCodeForSession(code)).error
 const domain=process.env.VERCEL_PROJECT_PRODUCTION_URL
 const origin=process.env.SITE_URL||(domain?'https://'+domain:request.url)
 return NextResponse.redirect(new URL(ok?'/':'/?confirm=retry',origin))
}
