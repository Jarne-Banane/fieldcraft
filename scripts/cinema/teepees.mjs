// Render both site-plan models using the same stage as the collection.
// Run from the repo root. See README.md for the renderer dependencies.
import fs from 'node:fs'
import {model} from '../../public/atelier/model.mjs'
for(const slug of ['teepee-hangout','teepee-sleeper']){
 const m=model(slug)
 const lights=slug.endsWith('hangout')?[[0,-.2,2.18,.78],[2.1,2.6,5.78,.41],[-2.1,2.6,5.78,.41]]:[[0,1.95,.9,.48],[-.22,-1.6,2,.34]]
 m.lights=lights.map(([x,y,z,power])=>({x,y,z,power}))
 const dir=process.argv[2]||'../film/models'
 fs.mkdirSync(dir,{recursive:true})
 fs.writeFileSync(dir+'/'+slug+'.json',JSON.stringify(m))
}
