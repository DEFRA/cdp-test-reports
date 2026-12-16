// Must match reportAuthCookieName in cdp-portal-frontend src/server/test-suites/helpers/report-auth-cookie.js
export const reportAuthCookieName = 'cdpReportAuth'

export const reportAuthCookie = {
  plugin: {
    name: 'reportAuthCookie',
    register(server) {
      server.state(reportAuthCookieName, {
        encoding: 'none',
        strictHeader: true,
        ignoreErrors: true
      })
    }
  }
}
