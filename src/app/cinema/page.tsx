import {rows,link} from '@/components/studio/designs'
import {homes,url} from '@/components/studies/homes'
import {loadUtilityPods} from '@/lib/platformData'
import {filmPoster,reel,vistaSlug} from '@/components/studio/films'
import {pair} from '@/components/studio/teepees'
import {Cinema} from './Cinema'

const title='Terlingua · Fieldcraft Cinema'
const description='Watch the West Texas collection with its original score, or explore the individual films and open the designs behind them.'
export const metadata={
 title:'Terlingua · Architecture films',description,
 openGraph:{title,description,type:'website',url:'/cinema/',images:[{url:filmPoster(reel),alt:'Ocotillo Pavilion in the West Texas desert'}]},
 twitter:{title,description,card:'summary_large_image',images:[filmPoster(reel)]}
}

// Each entry corresponds to a four-second shot in the collection print.
// Short labels also act as a visual description on the individual films.
const shots=[
 ['ocotillo-24','Crossed timbers narrow at the waist of the pavilion.'],
 ['chihuahuan','A cedar screen shelters a daybed at the end of the porch.'],
 ['terlingua-20','A wedge of glass cuts through the timber cone.'],
 ['bigbend-24x32-pueblo','A low parapet hides the slope of the metal roof.'],
 ['two-story','Two small rooms stack beneath a single gable.'],
 ['desert-micro','A timber shutter opens over a breakfast counter.'],
 ['mccoys','The lumber rack runs along the outside of the bunk room.'],
 ['terlingua-12','A pair of shaded windows looks out over the cook shelf.'],
 ['cielo-vista','A single roof plane rises above a long, narrow cabin.'],
 ['desert-solar','Solar panels cast a rectangular patch of shade.'],
 ['solar-battery','Two doors open to a rack of batteries.'],
 ['wet-vent','Water lines pass through the exposed frame behind the bath.'],
 ['rainwater','A low enclosure shelters the pump beside a round cistern.'],
 ['bigbend-24x32-hacienda','A broad metal roof extends over the porch.'],
 ['terlingua-courtyard','A stair climbs from a shaded courtyard to the roof.'],
 ['mesa-house-v2','A deep porch runs the full width of the house.'],
 ['ocotillo-court-v2','A small lookout rises above the walled garden.'],
 ['two-tier','A band of glass brings light into a square sleeping loft.'],
 ['fibonacci','Overlapping rafters spiral around an opening to the sky.'],
 ['rimshot','The glass end of the room reaches beyond the last supports.']
]
export default function Films(){
 const records=[
  ...rows.map(({slug,name})=>({slug,name,design:link(slug),details:link(slug)+(slug===vistaSlug?'#inside':'#plans'),detailsLabel:slug===vistaSlug?'360° tour':'Plans & costs'})),
  ...homes.map(h=>({slug:h.slug,name:h.title,design:url(h),details:url(h)+'#plans',detailsLabel:'Plans & costs'})),
  ...loadUtilityPods().map(p=>({
   slug:p.pod_id,name:p.pod_id.startsWith('rain')?'Rainwater Cistern':p.pod_id.startsWith('solar')?'Battery Shed':'Plumbing Wall',
   design:'/pods/#'+p.pod_id,details:p.bomUrl,detailsLabel:'Materials'
  }))
 ]
 const films=shots.map(([prefix,caption])=>{
  const record=records.find(r=>r.slug.startsWith(prefix))
  if(!record)throw new Error('Unknown film '+prefix)
  return {...record,caption}
 })
 const extras=pair.map(({slug,name,story})=>({slug,name,caption:story,design:link(slug),details:'/teepees/#costs',detailsLabel:'Kit costs'}))
 return <Cinema films={[...films,...extras]} collectionSize={films.length}/>
}
