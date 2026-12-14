import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { parseEnv } from 'node:util'

let config
try {
  config = parseEnv(readFileSync(new URL('../.env', import.meta.url), 'utf8'))
} catch (error) {
  if (error.code !== 'ENOENT') throw error
  console.error('Missing .env. Run: node scripts/init-local-env.mjs --supabase')
  process.exit(1)
}

const { DATABASE_URL, DATABASE_USERNAME, DATABASE_PASSWORD } = config
if (!DATABASE_URL?.startsWith('jdbc:postgresql://') || DATABASE_URL.includes('POOLER-HOST') ||
    !DATABASE_USERNAME || DATABASE_USERNAME === 'postgres.PROJECT-REF' || !DATABASE_PASSWORD) {
  console.error('Set DATABASE_URL, DATABASE_USERNAME and DATABASE_PASSWORD in .env.')
  process.exit(1)
}

const windows = process.platform === 'win32'
const result = spawnSync(
  windows ? 'cmd.exe' : 'bash',
  windows ? ['/d', '/c', 'mvnw.cmd', 'spring-boot:run'] : ['mvnw', 'spring-boot:run'],
  { cwd: new URL('../apps/backend/', import.meta.url), stdio: 'inherit', env: { ...process.env, ...config, REDIS_HOST: '127.0.0.1' } },
)
if (result.error) throw result.error
process.exitCode = result.status ?? 1