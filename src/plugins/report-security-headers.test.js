import { Readable } from 'node:stream'
import { S3Client } from '@aws-sdk/client-s3'

import { createServer } from '#/server.js'
import { reportContentSecurityPolicy } from './report-security-headers.js'
import { signTestReportAuthCookie } from '#/test-helpers/sign-test-report-auth-cookie.js'
import { config } from '#/config.js'

const runId = '3ec0b267-e513-4dd1-a525-8a3a798a9c4b'
const reportRequest = {
  url: `/infra-dev/cdp-env-test-suite/${runId}/index.html`,
  headers: { cookie: `cdpReportAuth=${signTestReportAuthCookie({ runId })}` }
}

describe('#reportSecurityHeaders', () => {
  let server
  let s3Send

  beforeAll(async () => {
    server = await createServer()
    await server.initialize()
  })

  afterAll(async () => {
    await server.stop({ timeout: 0 })
  })

  beforeEach(() => {
    s3Send = vi.spyOn(S3Client.prototype, 'send')
  })

  afterEach(() => {
    s3Send.mockRestore()
  })

  const expectReportHeaders = (headers) => {
    expect(headers['content-security-policy']).toBe(
      reportContentSecurityPolicy(config.get('portalOrigins'))
    )
    expect(headers['referrer-policy']).toBe('no-referrer')
    expect(headers['x-frame-options']).toBeUndefined()
    expect(headers['set-cookie']).toBeUndefined()
  }

  test('Should send report headers with a report file', async () => {
    s3Send.mockResolvedValue({
      Body: Readable.from([Buffer.from('<html></html>')], {
        objectMode: false
      }),
      ContentType: 'text/html'
    })

    const { statusCode, headers } = await server.inject(reportRequest)

    expect(statusCode).toBe(200)
    expectReportHeaders(headers)
  })

  test('Should send report headers with the missing report page', async () => {
    s3Send.mockRejectedValue(
      Object.assign(new Error('NoSuchKey'), {
        $metadata: { httpStatusCode: 404 }
      })
    )

    const { statusCode, headers } = await server.inject(reportRequest)

    expect(statusCode).toBe(404)
    expectReportHeaders(headers)
  })

  test('Should send report headers with error responses', async () => {
    const { statusCode, headers } = await server.inject('/not/a/report')

    expect(statusCode).toBe(404)
    expectReportHeaders(headers)
  })
})
