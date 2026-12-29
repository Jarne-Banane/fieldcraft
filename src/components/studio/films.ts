export const reel='terlingua'
export const vistaSlug='cielo-vista-16x32-cabin'
export const vistaPoster='/land/cielo-vista.webp'
export const filmLink=(slug:string)=>slug===reel?'/cinema/':'/cinema/?film='+encodeURIComponent(slug)
export const filmPoster=(slug:string)=>slug===vistaSlug?vistaPoster:'/cinema-media/'+(slug===reel?'ocotillo-24-hyperboloid':slug)+'.webp'
export const filmSource=(slug:string)=>'/cinema-media/'+(slug===vistaSlug?'cielo-vista-tour':slug)+'.mp4'
