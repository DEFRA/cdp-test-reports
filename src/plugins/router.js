import { health } from '#/routes/health.js'
import { reportsRoute } from '#/routes/reports.js'

export const router = {
  plugin: {
    name: 'router',
    register: (server, _options) => {
      server.route([health, reportsRoute])
    }
  }
}
