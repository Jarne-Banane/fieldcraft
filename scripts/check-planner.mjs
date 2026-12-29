// Run with Node 24 from the repository root: node scripts/check-planner.mjs
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {bounds} from '../public/atelier/land.mjs'
import {camp,camps,maxCount,decode,encode,extent,overlaps,edge,suggest} from '../src/components/land/plot.ts'

const read=path=>JSON.parse(readFileSync('public/'+path,'utf8'))
const slugs=[...read('projects/catalog_index.json').map(p=>p.slug),...read('pods/catalog.json').pods.map(p=>p.pod_id)]
const catalog=slugs.map(slug=>({slug,...bounds(slug)}))
const part=item=>({...item,...bounds(item.slug)})
assert.equal(catalog.length,18)
assert.equal(maxCount,6)
assert.deepEqual(camps.map(p=>p.plan.items.length),[3,4,3,0])
for(const {name,plan} of camps){
  assert.deepEqual(decode(encode(plan),catalog),plan,name)
  const parts=plan.items.map(part)
  parts.forEach((p,i)=>{
    assert(edge(p,plan)>=0,name+' boundary '+p.slug)
    assert(!parts.slice(0,i).some(q=>overlaps(p,q)),name+' overlap '+p.slug)
  })
}

// A shared edge is allowed. A required gap or a small intrusion is not.
const a=part(camp.items[0]),b={...a,x:a.x+a.w}
assert(!overlaps(a,b))
assert(overlaps(a,b,.1))
assert(overlaps({...b,x:b.x-.01},a))
const turned={...a,angle:90,x:a.d/2}
assert(Math.abs(edge(turned,camp))<1e-8)
assert(edge({...turned,x:turned.x-.25},camp)<0)
const diagonal={...a,angle:45}
const [dx,dy]=extent(diagonal)
assert(Math.abs(dx-(a.w+a.d)/Math.sqrt(8))<1e-8)
assert(!overlaps(diagonal,{...diagonal,x:a.x+dx*1.6,y:a.y+dy*1.6}))
assert(overlaps(diagonal,{...a,angle:-15}))

const used=camp.items.map(part)
for(const design of catalog){
  const spot=suggest(camp,used,design)
  assert(spot&&spot.slug===design.slug,design.slug)
  const test=part(spot)
  assert(edge(test,camp)>=0&&!used.some(p=>overlaps(p,test)),design.slug)
}
assert.equal(suggest(camp,[{...a,w:camp.width,d:camp.depth,x:camp.width/2,y:camp.depth/2}],catalog[0]),null)

const prefix='92x72~'+a.slug+','
const invalid=['','47x72','92x241','92.5x72','92x72~unknown,4,4,4',
  encode({...camp,items:Array(maxCount+1).fill(camp.items[0])}),
  ...['0,0','-1,2,3','3,73,0','93,2,3','1.5,3,0','0,0,361','NaN,4,5',',20,0','1,1,'].map(v=>prefix+v)]
for(const code of invalid)assert.equal(decode(code,catalog),null,code)
console.log(camps.length+' preset round-trips, envelope tests, '+catalog.length+' placement suggestions, '+invalid.length+' rejected links')
