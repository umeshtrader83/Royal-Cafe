export const runtime='nodejs'
export async function POST(request){
  const {handle}=await import('../../lib/service.mjs')
  return handle(request,null)
}
