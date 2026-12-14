export const runtime='nodejs'
export async function POST(request,{params}){
  const {handle}=await import('../../../lib/service.mjs')
  return handle(request,(await params).action)
}
