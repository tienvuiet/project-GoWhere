import { randomBytes } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'

const example = new URL('../.env.example', import.meta.url)
const supabase = process.argv.includes('--supabase')
const envName = '.env'
const destination = new URL(`../${envName}`, import.meta.url)
const secrets = {
  DATABASE_PASSWORD: supabase ? '' : randomBytes(24).toString('hex'),
  REDIS_PASSWORD: randomBytes(32).toString('hex'),
  JWT_SECRET: randomBytes(32).toString('base64'),
  GRAFANA_ADMIN_PASSWORD: randomBytes(24).toString('hex'),
}

let configuration = readFileSync(example, 'utf8')
if (supabase) {
  configuration = 'COMPOSE_PATH_SEPARATOR=;\nCOMPOSE_FILE=docker-compose.yml;infrastructure/compose/docker-compose.supabase.yml\n' + configuration
  configuration = configuration.replace(
    /^DATABASE_NAME=.*\r?\nDATABASE_URL=.*\r?\n#[^\r\n]*\r?\nDATABASE_USERNAME=.*/m,
    [
      '# Supabase Dashboard > Connect > Session pooler (5432). Fill in host and username.',
      'DATABASE_NAME=postgres',
      'DATABASE_URL=jdbc:postgresql://POOLER-HOST:5432/postgres?sslmode=require',
      'DATABASE_USERNAME=postgres.PROJECT-REF',
    ].join('\n'),
  ).replace(/^REDIS_HOST=.*$/m, 'REDIS_HOST=127.0.0.1')
    .replace(/^DATABASE_POOL_SIZE=.*$/m, 'DATABASE_POOL_SIZE=3')
}
for (const [name, secret] of Object.entries(secrets)) {
  configuration = configuration.replace(new RegExp('^' + name + '=.*$', 'm'), name + '=' + secret)
}

try {
  writeFileSync(destination, configuration, { flag: 'wx', mode: 0o600 })
  console.log(`Created ${envName}`)
} catch (error) {
  if (error.code !== 'EEXIST') throw error
  console.log(`Using existing ${envName}`)
}
