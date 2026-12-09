import { readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const scriptDir = dirname(fileURLToPath(import.meta.url))
const source = resolve(scriptDir, '../dist/index.html')
const target = resolve(scriptDir, '../../apps-script/index.html')

const html = await readFile(source, 'utf8')
await writeFile(target, html, 'utf8')

const sizeInKb = (Buffer.byteLength(html, 'utf8') / 1024).toFixed(1)
console.log(`Interface publicada em apps-script/index.html (${sizeInKb} kB).`)
