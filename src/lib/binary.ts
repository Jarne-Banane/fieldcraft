export async function modelBytes(path:string){
 const embedded=(globalThis as typeof globalThis & {__fieldcraftFiles?:Record<string,string>}).__fieldcraftFiles;
 const response=await fetch(embedded?.[path]||path);
 if(!response.ok)throw new Error("Unable to open model");
 if(response.headers.get("Content-Type")==="application/gzip"&&response.body)
   return new Response(response.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
 return response.arrayBuffer();
}
