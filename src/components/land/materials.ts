import {parseCsvRows} from '../../lib/csv'
export function shellLines(csv:string,slug:string,price:number){
 const [header,...items]=parseCsvRows(csv)
 const names=header.map(s=>s.toLowerCase())
 const rows=items.filter(r=>!/^total/i.test(r[0])).filter(r=>{
  if(slug==='ocotillo-24-hyperboloid')return /^OCT-0[1-8]$/.test(r[0])
  if(['tier','group'].includes(names[0]))return ['A','A_Shell','Tier 1: Shell'].includes(r[0])
  return true
 }).map(r=>{
  const read=(...fields:string[])=>r[names.findIndex(n=>fields.includes(n))]||''
  return [read('layer','category'),read('sku','part_id','line_id'),read('name','item','item_name','product_name'),read('qty'),read('unit','nominal_size'),read('unit_price_usd','unit_cost_usd'),read('total_price_usd','extended_usd','total_cost_usd','ext_price_usd')]
 })
 if(!rows.length||Math.round(rows.reduce((s,r)=>s+Number(r[6])*100,0))!==Math.round(price*100))throw new Error('Material list differs from the catalog for '+slug)
 return rows
}
