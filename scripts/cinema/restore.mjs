// Keep the long film below the repository transport's per-file upload limit.
import { appendFileSync, existsSync, readFileSync, readdirSync, renameSync, rmSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
function assemble(parts, file, digest){
const src = fileURLToPath(new URL('./'+parts+'/', import.meta.url))
const film = fileURLToPath(new URL('../../public/cinema-media/'+file+'.mp4', import.meta.url))
const temp = film + '.' + process.pid + '.tmp'
const valid = f => existsSync(f) && createHash('sha256').update(readFileSync(f)).digest('hex') === digest
if (!valid(film)) {
  if (existsSync(film)) throw Error('Preserving local film edit. Move it aside or update the film parts and digest before rebuilding.')
  try {
    for (const part of readdirSync(src).filter(f => /^part-\d+$/.test(f)).sort()) {
      appendFileSync(temp, readFileSync(join(src, part)))
    }
    if (!valid(temp)) throw Error('Incomplete reel. Check the parts in scripts/cinema/reel-parts.')
    renameSync(temp, film)
  } finally {
    rmSync(temp, { force: true })
  }
}
}
assemble('reel-parts','terlingua','fcced18e867c7bfa56260666b18f49d089f67731e62d461ada09cdf8f32846b8')
assemble('cabin-parts','cielo-vista-tour','8d6d61a2445ec3c99c4eaf7147a33b8aaf4f056ab095d78f32b053b494208017')
