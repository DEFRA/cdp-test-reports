import Boom from '@hapi/boom'
import Joi from 'joi'
import { GetObjectCommand } from '@aws-sdk/client-s3'

import { listReportFolder } from '#/common/helpers/s3/list-report-folder.js'
import { missingReportPage } from '#/common/helpers/pages/missing-report-page.js'
import { linkExpiredPage } from '#/common/helpers/pages/link-expired-page.js'
import { verifyReportAuthCookie } from '#/common/helpers/auth/verify-report-auth-cookie.js'
import { reportAuthCookieName } from '#/plugins/report-auth-cookie.js'
import { config } from '#/config.js'

export const reportEnvironments = [
  'infra-dev',
  'management',
  'dev',
  'test',
  'perf-test',
  'ext-test',
  'prod'
]

const hasDotSegment = (path) =>
  path.split('/').some((segment) => segment === '.' || segment === '..')

const assetPathValidation = Joi.string()
  .required()
  .custom((value, helpers) =>
    hasDotSegment(value) ? helpers.error('any.invalid') : value
  )

export const reportsRoute = {
  method: 'GET',
  path: '/{environment}/{suite}/{runId}/{assetPath*}',
  options: {
    validate: {
      params: Joi.object({
        environment: Joi.string()
          .valid(...reportEnvironments)
          .required(),
        suite: Joi.string()
          .pattern(/^[a-z0-9-]+$/)
          .max(32)
          .required(),
        runId: Joi.string().guid().required(),
        assetPath: assetPathValidation
      }),
      failAction: () => Boom.notFound()
    }
  },
  handler: async (request, h) => {
    const { environment, suite, runId, assetPath } = request.params
    const cookieValues = [request.state[reportAuthCookieName] ?? []].flat()
    const claims = cookieValues
      .map((value) =>
        verifyReportAuthCookie({
          value,
          environment,
          suite,
          runId,
          secret: config.get('testReportsAuthCookie.secret')
        })
      )
      .find(Boolean)

    if (!claims) {
      return h
        .response(linkExpiredPage(config.get('portalOrigins')[0], suite))
        .type('text/html')
        .code(403)
    }

    const bucket = `cdp-${environment}-test-results`
    const folder = `${suite}/${runId}/`

    try {
      const object = await request.s3Client.send(
        new GetObjectCommand({ Bucket: bucket, Key: folder + assetPath })
      )

      const response = h.response(object.Body).type(object.ContentType)
      if (object.ContentLength !== undefined) {
        response.bytes(object.ContentLength)
      }
      return response
    } catch (error) {
      const statusCode = error.$metadata?.httpStatusCode

      if (statusCode === 404) {
        const files = await listReportFolder(request, bucket, folder)
        return h.response(missingReportPage(files)).type('text/html').code(404)
      }

      request.logger.error(
        error,
        `Failed to read ${bucket}/${folder}${assetPath}`
      )
      throw Boom.boomify(error, { statusCode: statusCode ?? 500 })
    }
  }
}
