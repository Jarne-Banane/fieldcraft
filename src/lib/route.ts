export function isPortable(){
 return location.protocol==="file:"||typeof globalThis!=="undefined"&&"__fieldcraftFiles" in globalThis;
}
// The one-file edition keeps navigation and filters in the fragment, so it works from disk.
export function pageUrl() {
  return isPortable() ? new URL(location.hash.slice(1)||"/","https://fieldcraft.invalid/") : new URL(location.href);
}
export function replaceUrl(url:URL) {
  const next=isPortable()?"#"+url.pathname+url.search+url.hash:url.href;
  if(next!==(isPortable()?location.hash:location.href))
    history.replaceState(history.state,"",next);
}
