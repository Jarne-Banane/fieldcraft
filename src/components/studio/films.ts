export const reel='terlingua'
export const filmLink=(slug:string)=>slug===reel?'/cinema/':'/cinema/?film='+encodeURIComponent(slug)
export const filmPoster=(slug:string)=>'/cinema-media/'+(slug===reel?'ocotillo-24-hyperboloid':slug)+'.webp'
export const filmSource=(slug:string)=>'/cinema-media/'+slug+'.mp4'
