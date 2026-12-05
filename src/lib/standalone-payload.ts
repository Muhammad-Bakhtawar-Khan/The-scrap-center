import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { s3Storage } from '@payloadcms/storage-s3'
import { buildConfig, type Config } from 'payload'
import { siteURL } from './hosting'

export function configureStandalone(config: Omit<Config, 'db' | 'secret'>) {
  const database = process.env.DATABASE_URL
  const secret = process.env.PAYLOAD_SECRET
  if (!database || !secret || secret.length < 32) {
    throw new Error(
      'Standalone Payload requires DATABASE_URL and a PAYLOAD_SECRET of 32 or more characters.',
    )
  }

 

  return buildConfig({
    ...config,
    serverURL: siteURL(),
    secret,
    editor: lexicalEditor(), 
    db: postgresAdapter({
      pool: { connectionString: database, max: 5 },
      idType: 'uuid',
      allowIDOnCreate: true,
      disableCreateDatabase: true,
      push: process.env.PAYLOAD_SCHEMA_PUSH === 'true',
    }),
    admin: { ...config.admin, routes: { ...config.admin?.routes, logout: '/sign-out' } },
 
        config: {
          region: S3_REGION,
          endpoint: S3_ENDPOINT,
          forcePathStyle: Boolean(S3_ENDPOINT),
          credentials,
        },
      }),
    ],
  })
}
