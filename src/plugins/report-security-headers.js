import { config } from '#/config.js'

export function reportContentSecurityPolicy(portalOrigins) {
  return [
    'sandbox allow-scripts allow-same-origin allow-downloads allow-popups',
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' data:",
    "style-src 'self' 'unsafe-inline' data:",
    "img-src 'self' data:",
    "font-src 'self' data:",
    "connect-src 'self' data:",
    "base-uri 'self'",
    "form-action 'none'",
    `frame-ancestors ${portalOrigins.join(' ')}`
  ].join('; ')
}

export const reportSecurityHeaders = {
  plugin: {
    name: 'reportSecurityHeaders',
    register(server, { portalOrigins }) {
      const policy = reportContentSecurityPolicy(portalOrigins)

      server.ext('onPreResponse', (request, h) => {
        const { response } = request

        const headers = {
          'Content-Security-Policy': policy,
          'Referrer-Policy': 'no-referrer'
        }

        if (response.isBoom) {
          Object.assign(response.output.headers, headers)
        } else {
          Object.entries(headers).forEach(([name, value]) =>
            response.header(name, value)
          )
        }

        return h.continue
      })
    }
  },
  options: {
    portalOrigins: config.get('portalOrigins')
  }
}
