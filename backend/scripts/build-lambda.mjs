import { build } from 'esbuild'
import { mkdirSync } from 'node:fs'

mkdirSync('dist', { recursive: true })
await build({
  entryPoints: ['src/lambda.ts'],
  bundle: true,
  platform: 'node',
  target: 'node24',
  format: 'esm',
  outfile: 'dist/lambda.mjs',
  // AWS SDK v3 is available in the Lambda Node.js runtime; keep external.
  external: ['@aws-sdk/*'],
})
console.log('built dist/lambda.mjs')
