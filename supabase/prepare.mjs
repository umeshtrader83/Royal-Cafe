import {readFileSync,writeFileSync,appendFileSync} from 'node:fs'
import {createHash,randomBytes} from 'node:crypto'
const secret=process.env.CAFE_STORE_SECRET||randomBytes(32).toString('hex')
if(!process.env.CAFE_STORE_SECRET)appendFileSync('.env.local','\nCAFE_STORE_SECRET='+secret+'\n')
const sql=readFileSync('supabase/migrations/20261215_cafe.sql','utf8')
writeFileSync('supabase/setup.local.sql',sql.replace('__CAFE_HASH__',createHash('sha256').update(secret).digest('hex')))
