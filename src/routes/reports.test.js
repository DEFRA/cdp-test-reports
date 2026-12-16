import { Readable } from 'node:stream'
import {
  GetObjectCommand,
  ListObjectsV2Command,
  S3Client
} from '@aws-sdk/client-s3'

import { createServer } from '#/server.js'
import { signTestReportAuthCookie } from '#/test-helpers/sign-test-report-auth-cookie.js'

const runId = '3ec0b267-e513-4dd1-a525-8a3a798a9c4b'
const reportUrl = (assetPath) =>
  `/infra-dev/cdp-env-test-suite/${runId}/${assetPath}`
const authCookie = (claims = {}) =>
  `cdpReportAuth=${signTestReportAuthCookie({ runId, ...claims })}`

const s3Body = (content) =>
  Readable.from([Buffer.from(content)], { objectMode: false })

const s3NotFound = () =>
  Object.assign(new Error('NoSuchKey'), { $metadata: { httpStatusCode: 404 } })

describe('#reportsRoute', () => {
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

  const get = (url, cookie = authCookie()) =>
    server.inject({ method: 'GET', url, headers: cookie ? { cookie } : {} })

  test('Should stream the requested file from the environment bucket', async () => {
    s3Send.mockResolvedValue({
      Body: s3Body('<html>report</html>'),
      ContentType: 'text/html',
      ContentLength: 19
    })

    const { statusCode, payload, headers } = await get(reportUrl('index.html'))

    expect(statusCode).toBe(200)
    expect(payload).toBe('<html>report</html>')
    expect(headers['content-type']).toContain('text/html')

    const command = s3Send.mock.calls[0][0]
    expect(command).toBeInstanceOf(GetObjectCommand)
    expect(command.input).toEqual({
      Bucket: 'cdp-infra-dev-test-results',
      Key: `cdp-env-test-suite/${runId}/index.html`
    })
  })

  test('Should read nested files with their own content type', async () => {
    s3Send.mockResolvedValue({
      Body: s3Body('{"ok":true}'),
      ContentType: 'application/json'
    })

    const { statusCode, headers } = await get(
      reportUrl('data/test-cases/abc.json')
    )

    expect(statusCode).toBe(200)
    expect(headers['content-type']).toContain('application/json')
    expect(s3Send.mock.calls[0][0].input.Key).toBe(
      `cdp-env-test-suite/${runId}/data/test-cases/abc.json`
    )
  })

  test('Should show the missing report page with the folder contents', async () => {
    s3Send.mockImplementation((command) => {
      if (command instanceof GetObjectCommand) {
        return Promise.reject(s3NotFound())
      }
      return Promise.resolve({
        Contents: [
          { Key: `cdp-env-test-suite/${runId}/<b>log</b>.txt`, Size: 12 }
        ]
      })
    })

    const { statusCode, payload } = await get(reportUrl('index.html'))

    expect(statusCode).toBe(404)
    expect(payload).toContain('No report found')
    expect(payload).toContain('&lt;b&gt;log&lt;/b&gt;.txt - 12 bytes</a>')
    expect(s3Send.mock.calls[1][0]).toBeInstanceOf(ListObjectsV2Command)
    expect(s3Send.mock.calls[1][0].input).toEqual({
      Bucket: 'cdp-infra-dev-test-results',
      Prefix: `cdp-env-test-suite/${runId}/`
    })
  })

  test('Should still show the missing report page when listing fails', async () => {
    s3Send.mockRejectedValue(s3NotFound())

    const { statusCode, payload } = await get(reportUrl('index.html'))

    expect(statusCode).toBe(404)
    expect(payload).toContain('No report found')
    expect(payload).not.toContain('The report folder for this run contains')
  })

  test('Should pass other S3 errors through', async () => {
    s3Send.mockRejectedValue(
      Object.assign(new Error('AccessDenied'), {
        $metadata: { httpStatusCode: 403 }
      })
    )

    const { statusCode } = await get(reportUrl('index.html'))

    expect(statusCode).toBe(403)
  })

  test.each([
    ['unknown environment', `/local/cdp-env-test-suite/${runId}/index.html`],
    ['invalid suite name', `/infra-dev/Bad_Suite/${runId}/index.html`],
    [
      'run id that is not a uuid',
      '/infra-dev/cdp-env-test-suite/abc/index.html'
    ],
    ['missing asset path', `/infra-dev/cdp-env-test-suite/${runId}`],
    [
      'parent folder segment',
      reportUrl('data/..%2F..%2Fother-suite/index.html')
    ]
  ])('Should return 404 without reading S3 for %s', async (_case, url) => {
    const { statusCode } = await get(url)

    expect(statusCode).toBe(404)
    expect(s3Send).not.toHaveBeenCalled()
  })

  test('Should serve the report when one of two cookies with the same name is valid', async () => {
    s3Send.mockResolvedValue({
      Body: s3Body('<html>report</html>'),
      ContentType: 'text/html'
    })

    const { statusCode } = await get(
      reportUrl('index.html'),
      `cdpReportAuth=forged; ${authCookie()}`
    )

    expect(statusCode).toBe(200)
  })

  test('Should refuse, not crash, when two cookies with the same name are both invalid', async () => {
    const { statusCode } = await get(
      reportUrl('index.html'),
      'cdpReportAuth=forged; cdpReportAuth=also-forged'
    )

    expect(statusCode).toBe(403)
    expect(s3Send).not.toHaveBeenCalled()
  })

  test.each([
    ['no cookie', ''],
    ['a cookie that is not signed', 'cdpReportAuth=abc.def'],
    ['an expired cookie', authCookie({ exp: 1 })],
    [
      'a cookie for another run',
      authCookie({ runId: '00000000-0000-0000-0000-000000000000' })
    ],
    ['a cookie signed with another secret', authCookie({ secret: 'other' })]
  ])(
    'Should refuse the report without reading S3 for %s',
    async (_case, cookie) => {
      const { statusCode, payload } = await get(reportUrl('index.html'), cookie)

      expect(statusCode).toBe(403)
      expect(payload).toContain('Open this report from the Portal')
      expect(payload).toContain(
        'href="http://cdp.127.0.0.1.sslip.io:3000/test-suites/cdp-env-test-suite" target="_top"'
      )
      expect(s3Send).not.toHaveBeenCalled()
    }
  )
})
