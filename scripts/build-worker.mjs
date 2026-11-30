import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'
import { readdir, readFile, writeFile } from 'node:fs/promises'

const dist = new URL('../dist/', import.meta.url)
const files = (await readdir(dist, { recursive: true, withFileTypes: true }))
  .filter((entry) => entry.isFile())
  .map((entry) => relative(fileURLToPath(dist), join(entry.parentPath, entry.name)).split(/[/\\]/).join('/'))
  .filter((path) => path !== 'sw.js')
  .sort()
const hash = createHash('sha256').update(JSON.stringify(files))
for (const file of files) hash.update(await readFile(new URL(file, dist)))

const source = await readFile(new URL('./service-worker.js', import.meta.url), 'utf8')
const version = hash.update(source).digest('hex').slice(0, 16)
await writeFile(new URL('sw.js', dist),
  'const cacheVersion = ' + JSON.stringify(version) + '\n' +
  'const files = ' + JSON.stringify(files) + '\n' + source)
