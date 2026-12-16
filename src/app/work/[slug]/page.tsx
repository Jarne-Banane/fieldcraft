import {notFound} from "next/navigation";
import {collection,worksBySlug} from "@/lib/exhibit";
import Piece from "@/components/exhibit/Piece";
export function generateStaticParams(){return collection.map(({slug})=>({slug}))}
type Params={params:Promise<{slug:string}>};
export async function generateMetadata({params}:Params){
 const w=worksBySlug.get((await params).slug);
 if(!w)return {};
 const description=w.hook||w.n,images=[{url:w.views[0],alt:w.t}];
 return {title:w.t,description,openGraph:{title:w.t+" · Fieldcraft",description,images},twitter:{card:"summary_large_image",title:w.t,description,images}};
}
export default async function Work({params}:Params){
 const w=worksBySlug.get((await params).slug);
 if(!w)notFound();
 return <Piece work={w}/>;
}
