import type {NextRequest} from 'next/server'
import {updateSession} from './utils/supabase/middleware'
export function proxy(request:NextRequest){return updateSession(request)}
export const config={matcher:['/','/admin','/profile','/api/:path*']}
