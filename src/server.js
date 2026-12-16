import Hapi from '@hapi/hapi'
import { secureContext } from '@defra/hapi-secure-context'
import { config } from '#/config.js'
import { router } from '#/plugins/router.js'
import { s3Client } from '#/plugins/s3-client.js'
import { reportSecurityHeaders } from '#/plugins/report-security-headers.js'
import { reportAuthCookie } from '#/plugins/report-auth-cookie.js'
import { requestLogger } from '#/plugins/request-logger.js'
import { failAction } from '#/common/helpers/fail-action.js'
import { pulse } from '#/plugins/pulse.js'
import { requestTracing } from '#/plugins/request-tracing.js'
import { metrics } from '@defra/cdp-metrics'

export async function createServer() {
  const server = Hapi.server({
    host: config.get('host'),
    port: config.get('port'),
    routes: {
      validate: {
        options: {
          abortEarly: false
        },
        failAction
      },
      security: {
        hsts: {
          maxAge: 31536000,
          includeSubDomains: true,
          preload: false
        },
        xss: 'enabled',
        noSniff: true,
        xframe: false // reports are framed by the Portal; CSP frame-ancestors restricts who
      }
    },
    router: {
      stripTrailingSlash: true
    }
  })

  // Hapi Plugins:
  // requestLogger  - automatically logs incoming requests
  // requestTracing - trace header logging and propagation
  // secureContext  - loads CA certificates from environment config
  // pulse          - provides shutdown handlers
  // s3Client       - S3 client on request.s3Client, for reading test reports
  // reportSecurityHeaders - sandboxing CSP on every response
  // reportAuthCookie - reads the cdpReportAuth cookie set by the Portal
  // router         - routes used in the app
  await server.register([
    requestLogger,
    requestTracing,
    metrics,
    secureContext,
    pulse,
    s3Client,
    reportSecurityHeaders,
    reportAuthCookie,
    router
  ])

  return server
}
