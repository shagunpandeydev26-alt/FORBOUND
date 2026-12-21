import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import { handleApiRequest } from './handlers/api.ts'
import { createStoreFromEnv } from './store/index.ts'

function loadDotEnv(): void {
  try {
    const text = readFileSync('.env', 'utf8')
    for (const line of text.split(/\r?\n/)) {
      const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)
      if (!match || process.env[match[1]] !== undefined) continue
      process.env[match[1]] = match[2].replace(/^["']|["']$/g, '')
    }
  } catch { /* no .env file */ }
}

loadDotEnv()
const store = await createStoreFromEnv()
const port = Number(process.env.PORT ?? 3001)

createServer((req, res) => {
  const url = new URL(req.url ?? '/', `http://localhost:${port}`)
  let raw = ''
  req.on('data', (chunk) => { raw += chunk })
  req.on('end', () => {
    let body: unknown
    if (raw) {
      try { body = JSON.parse(raw) } catch { body = raw }
    }
    const response = handleApiRequest({ method: req.method ?? 'GET', path: url.pathname, body }, store)
    Promise.resolve(response).then((result) => {
      res.writeHead(result.statusCode, result.headers)
      res.end(typeof result.body === 'string' ? result.body : JSON.stringify(result.body))
    })
  })
}).listen(port, () => console.log(`FOGBOUND backend listening on http://localhost:${port}`))
