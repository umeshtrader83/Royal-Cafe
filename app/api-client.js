export async function api(action,body={}){
 const response=await fetch('/api/'+action,{method:'POST',headers:{'x-cafe':'1','Content-Type':'application/json'},body:JSON.stringify(body)})
 const data=await response.json()
 if(!response.ok)throw Error(data.error||'Request failed')
 return data
}
