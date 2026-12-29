import {Teepees} from './Teepees'
const title='Two Teepees · Terlingua, Texas'
const description='A 20-foot open hangout and a quilt-lined 12-foot sleeper. Walk through both designs, arrange the camp and price the materials.'
const images=[{url:'/land/two-teepees.webp',alt:'Timber and canvas teepees under the mountains at sunset'}]
export const metadata={title,description,openGraph:{title,description,images,url:'/teepees/'},twitter:{card:'summary_large_image',title,description,images}}
export default function TeepeesPage(){return <Teepees/>}
