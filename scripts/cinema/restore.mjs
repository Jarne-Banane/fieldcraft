// Keep the long film below the repository transport's per-file upload limit.
import { appendFileSync, existsSync, readFileSync, readdirSync, renameSync, rmSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
const src = fileURLToPath(new URL('./reel-parts/', import.meta.url))
const film = fileURLToPath(new URL('../../public/cinema-media/terlingua.mp4', import.meta.url))
const digest = 'fcced18e867c7bfa56260666b18f49d089f67731e62d461ada09cdf8f32846b8'
const temp = film + '.' + process.pid + '.tmp'
const valid = f => existsSync(f) && createHash('sha256').update(readFileSync(f)).digest('hex') === digest
if (!valid(film)) {
  if (existsSync(film)) throw Error('Preserving local Terlingua edit. Move it aside or update the film parts and digest before rebuilding.')
  try {
    for (const part of readdirSync(src).filter(f => /^part-\d+$/.test(f)).sort()) {
      appendFileSync(temp, readFileSync(join(src, part)))
    }
    if (!valid(temp)) throw Error('Incomplete Terlingua reel. Check the parts in scripts/cinema/reel-parts.')
    renameSync(temp, film)
  } finally {
    rmSync(temp, { force: true })
  }
}
