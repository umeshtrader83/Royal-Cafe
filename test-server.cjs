const http = require('node:http')
module.exports = async function testServer(){
  Object.assign(process.env, {
    NODE_ENV:'production', PORT:'3148',
    ADMIN_PASSWORD:'temporary-demo-123', TAP_SECRET:'', SITE_URL:''
  })
  const cleanup=await require('./supabase/test-api.cjs')()
  const app = require('next')({dev:false,hostname:'127.0.0.1',port:3148})
  await app.prepare()
  const server = http.createServer(app.getRequestHandler())
  await new Promise((resolve,reject)=>server.once('error',reject).listen(3148,'127.0.0.1',resolve))
  return async ()=>{
    server.closeAllConnections()
    server.close()
    await app.close();await cleanup()
  }
}

