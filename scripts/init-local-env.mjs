import { randomBytes } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'

const example = new URL('../.env.example', import.meta.url)
const local = new URL('../.env.local', import.meta.url)
const secrets = {
  DATABASE_PASSWORD: randomBytes(24).toString('hex'),
  REDIS_PASSWORD: randomBytes(32).toString('hex'),
  JWT_SECRET: randomBytes(32).toString('base64'),
  GRAFANA_ADMIN_PASSWORD: randomBytes(24).toString('hex'),
}

let configuration = readFileSync(example, 'utf8')
for (const [name, secret] of Object.entries(secrets)) {
  configuration = configuration.replace(new RegExp('^' + name + '=.*$', 'm'), name + '=' + secret)
}

try {
  writeFileSync(local, configuration, { flag: 'wx', mode: 0o600 })
  console.log('Created .env.local')
} catch (error) {
  if (error.code !== 'EEXIST') throw error
  console.log('Using existing .env.local')
}
