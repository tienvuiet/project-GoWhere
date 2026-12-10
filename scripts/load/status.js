import http from 'k6/http'
import { check, sleep } from 'k6'

const baseUrl = __ENV.BASE_URL || 'http://localhost:8088'

export const options = {
  vus: 5,
  duration: '30s',
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<250'],
    checks: ['rate>0.99'],
  },
}

export default function () {
  const response = http.get(baseUrl + '/api/v1/status')
  check(response, {
    'status is 200': (result) => result.status === 200,
    'API is up': (result) => result.status === 200 && result.json('data.status') === 'UP',
  })
  sleep(1)
}
