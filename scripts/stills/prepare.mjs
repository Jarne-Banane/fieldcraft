import {existsSync} from 'node:fs'
const {model}=await import(existsSync('../public/atelier/model.mjs') ? '../public/atelier/model.mjs' : '../../public/atelier/model.mjs')
import {writeFileSync} from 'node:fs'
for(const slug of ['chihuahuan-12x24-outpost','ocotillo-24-hyperboloid','two-tier-central-cube-tipi','fibonacci-spiral-dome']) {
  const data=model(slug); console.log(data.slug,data.min,data.max,data.surfaces.length)
  writeFileSync(slug+'.json',JSON.stringify(data));
}
