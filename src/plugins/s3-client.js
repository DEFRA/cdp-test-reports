import { S3Client } from '@aws-sdk/client-s3'

import { config } from '#/config.js'

export const s3Client = {
  plugin: {
    name: 's3Client',
    register(server, options) {
      const client = new S3Client({
        region: options.region,
        endpoint: options.endpoint ?? undefined,
        forcePathStyle: options.forcePathStyle
      })

      server.decorate('request', 's3Client', client)
      server.decorate('server', 's3Client', client)

      server.events.on('stop', () => {
        server.logger.info('Closing S3 client')
        client.destroy()
      })
    }
  },
  options: {
    region: config.get('aws.region'),
    endpoint: config.get('aws.s3.endpoint'),
    forcePathStyle: config.get('aws.s3.forcePathStyle')
  }
}
