// Run once after linking the intended Vercel project. Values travel via stdin.
import { readFileSync } from 'node:fs'
import { parseEnv } from 'node:util'
import { spawnSync } from 'node:child_process'

const link = JSON.parse(readFileSync('.vercel/project.json', 'utf8'))
if (!link.projectId || !link.orgId || link.projectId !== process.argv[2]) {
  throw new Error('Pass the linked Royal Cafe project ID to confirm the target.')
}
const settings = {
  ...parseEnv(readFileSync('.env', 'utf8')),
  ...parseEnv(readFileSync('.env.local', 'utf8'))
}
const keys = ['NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY',
  'CAFE_STORE_SECRET', 'ADMIN_PASSWORD']
for (const key of keys) {
  if (!settings[key]?.trim()) throw new Error('Missing ' + key)
}
for (const key of keys) {
  const sensitive = key.startsWith('NEXT_PUBLIC_') ? '' : ' --sensitive'
  const command = 'pnpm dlx vercel@latest env add ' + key + ' production --yes' + sensitive
  const result = spawnSync(command, {
    shell: true, input: settings[key], encoding: 'utf8', windowsHide: true
  })
  if (result.status !== 0) {
    throw new Error('Could not add ' + key + '. Check the Vercel project and existing variables.')
  }
  console.log('Configured ' + key)
}
