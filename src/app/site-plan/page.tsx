import {pair,campLines} from '@/components/studio/teepees'
import fs from 'node:fs'
import {shellLines} from '@/components/land/materials'
import {loadProjectCardSummaries} from '@/lib/projects'
import {loadUtilityPods} from '@/lib/platformData'
import {rows} from '@/components/studio/designs'
import {bounds} from '../../../public/atelier/land.mjs'
import {Planner} from '@/components/land/Planner'
export const metadata={title:'Site planner',description:'Arrange cabins, gathering spaces and utilities together at scale. Share an interactive three-dimensional site study and its material allowances.'}
export default function SitePlan(){
 const projects=loadProjectCardSummaries()
 const catalog=rows.map(({slug,name,type})=>{
   const p=projects.find(v=>v.slug===slug)!
   return {slug,name,type,price:p.shellCostUsd,hours:p.buildTimeHours,pod:false,lines:shellLines(fs.readFileSync('public/projects/'+slug+'/bom.csv','utf8'),slug,p.shellCostUsd),...bounds(slug)}
 })
 for(const tent of pair){
  const {slug,name,price,supplies}=tent
  catalog.push({slug,name,price,type:'Tipis',hours:0,pod:false,lines:campLines(slug,supplies),...bounds(slug)})
 }
 for(const item of loadUtilityPods()){
   const slug=item.pod_id
   catalog.push({slug,type:'Utility',name:slug.startsWith('rain')?'Rainwater Cistern':slug.startsWith('solar')?'Battery Shed':'Plumbing Wall',price:item.bom_summary.total_usd,hours:0,pod:true,lines:shellLines(fs.readFileSync('public/pods/'+slug+'/bom_mccoys_west_tx.csv','utf8'),slug,item.bom_summary.total_usd),...bounds(slug)})
 }
 return <Planner catalog={catalog}/>
}
