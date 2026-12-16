import { createHmac } from 'node:crypto'

import { config } from '#/config.js'

const oneHourFromNow = () => Math.floor(Date.now() / 1000) + 3600

export function signTestReportAuthCookie({
  environment = 'infra-dev',
  suite = 'cdp-env-test-suite',
  runId,
  oid = 'user-1',
  exp = oneHourFromNow(),
  secret = config.get('testReportsAuthCookie.secret')
}) {
  const payload = Buffer.from(
    JSON.stringify({ oid, env: environment, suite, runId, exp })
  ).toString('base64url')
  const signature = createHmac('sha256', secret)
    .update(payload)
    .digest('base64url')
  return `${payload}.${signature}`
}
