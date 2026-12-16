import { createHmac } from 'node:crypto'

import { verifyReportAuthCookie } from './verify-report-auth-cookie.js'

// Same vector as cdp-portal-frontend src/server/test-suites/helpers/sign-report-auth-cookie.test.js
const contractToken =
  'eyJvaWQiOiJ1c2VyLTEiLCJlbnYiOiJpbmZyYS1kZXYiLCJzdWl0ZSI6ImNkcC1lbnYtdGVzdC1zdWl0ZSIsInJ1bklkIjoicnVuLTEiLCJleHAiOjE3MDAwMDM2MDB9.' +
  'LCZmintAt_-D-3346VJhVYsK4dvS8Guig-5JdWk-TyQ'

const run = {
  environment: 'infra-dev',
  suite: 'cdp-env-test-suite',
  runId: 'run-1'
}
const secret = 'test-secret'
const beforeExpiry = 1700000000

const signRaw = (text) => {
  const payload = Buffer.from(text).toString('base64url')
  const signature = createHmac('sha256', secret)
    .update(payload)
    .digest('base64url')
  return `${payload}.${signature}`
}

const sign = (claims) => signRaw(JSON.stringify(claims))

const verify = (value, overrides = {}) =>
  verifyReportAuthCookie({
    value,
    ...run,
    secret,
    nowEpochSeconds: beforeExpiry,
    ...overrides
  })

describe('#verifyReportAuthCookie', () => {
  test('Should accept a token signed by the Portal for this run', () => {
    expect(verify(contractToken)).toEqual({
      oid: 'user-1',
      env: 'infra-dev',
      suite: 'cdp-env-test-suite',
      runId: 'run-1',
      exp: 1700003600
    })
  })

  test('Should reject an expired token', () => {
    expect(verify(contractToken, { nowEpochSeconds: 1700003600 })).toBeNull()
  })

  test('Should reject a token signed with another secret', () => {
    expect(verify(contractToken, { secret: 'other-secret' })).toBeNull()
  })

  test.each([
    ['environment', { environment: 'prod' }],
    ['suite', { suite: 'other-suite' }],
    ['run', { runId: 'run-2' }]
  ])('Should reject a token for another %s', (_field, overrides) => {
    expect(verify(contractToken, overrides)).toBeNull()
  })

  test('Should reject a token with edited claims', () => {
    const [, signature] = contractToken.split('.')
    const otherRun = Buffer.from(
      JSON.stringify({
        oid: 'user-1',
        env: 'infra-dev',
        suite: 'cdp-env-test-suite',
        runId: 'run-2',
        exp: 1700003600
      })
    ).toString('base64url')

    expect(verify(`${otherRun}.${signature}`, { runId: 'run-2' })).toBeNull()
  })

  test.each([
    ['no signature', 'abc'],
    ['empty', ''],
    ['extra part', `${contractToken}.x`],
    ['signed payload that is not JSON', signRaw('not-json')]
  ])('Should reject a malformed token: %s', (_case, value) => {
    expect(verify(value)).toBeNull()
  })

  test('Should reject a signed token without a user', () => {
    expect(
      verify(
        sign({
          env: 'infra-dev',
          suite: 'cdp-env-test-suite',
          runId: 'run-1',
          exp: 1700003600
        })
      )
    ).toBeNull()
  })
})
