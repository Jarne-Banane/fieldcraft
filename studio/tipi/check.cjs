// Execute the exported Three.js bundle and exercise controls through a small DOM adapter.
// No WebGL context is supplied. Verify the software projection and export path.
const {parse,HTMLElement}=require("next/dist/compiled/node-html-parser")
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm')
const html=fs.readFileSync('public/tipi/Terlingua.html','utf8')
const script=html.split('<script>')[1].split('</script>')[0]
const doc=parse(html.replace(script,'')),by=id=>doc.querySelector('#'+id),callbacks={}
let points=[],paths=[],frame,downloaded
const ctx={beginPath(){points=[]},moveTo(x,y){points.push([x,y])},lineTo(x,y){points.push([x,y])},closePath(){},clearRect(){paths=[]},stroke(){},fill(){paths.push('<polygon points="'+points.map(([x,y])=>x.toFixed(1)+','+y.toFixed(1)).join(' ')+'" fill="'+this.fillStyle+'" stroke="'+this.strokeStyle+'"/>')}}
const proto=HTMLElement.prototype
Object.defineProperty(proto,'dataset',{get(){return Object.fromEntries(Object.entries(this.attributes).filter(([k])=>k.startsWith('data-')).map(([k,v])=>[k.slice(5),v]))}})
proto.addEventListener=function(k,fn){if(this===doc)callbacks[k]=fn}
proto.getRootNode=()=>doc;proto.getContext=type=>type==='2d'?ctx:null
proto.scrollIntoView=()=>{};proto.append=proto.appendChild
proto.click=function(){if(this.download)downloaded=this.download;else{this.onclick?.();callbacks.click({target:this})}}
doc.getElementById=by
doc.createElement=tag=>{const el=parse('<'+tag+'></'+tag+'>').firstChild;el.style={};return el}
for(const el of doc.querySelectorAll('input')){el.value=el.getAttribute('value');el.checked=el.hasAttribute('checked')}
const host=by('mount');host.clientWidth=850;host.clientHeight=590
const win={};win.parent=win
const vars={window:win,document:doc,requestAnimationFrame:f=>{frame=f},devicePixelRatio:1,ResizeObserver:class{observe(){}},performance,URL,TextDecoder,TextEncoder,Blob,console,setTimeout:()=>{},FileReader:class{readAsArrayBuffer(blob){blob.arrayBuffer().then(b=>{this.result=b;this.onloadend?.()})}}}
vm.runInNewContext(script,vars)
function snap(name){
 frame(50)
 assert.ok(paths.length>5)
 if(process.env.PREVIEW_DIR)fs.writeFileSync(process.env.PREVIEW_DIR+'/'+name+'.svg','<svg width="850" height="590" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#eee7d8"/>'+paths.join('')+'</svg>')
}
snap('cutaway')
for(const [n,k] of [[4,6],[16,9],[8,7]]){
 doc.querySelector('#forms [data-n="'+n+'"]').click()
 assert.equal(by('steps').querySelectorAll('button').length,k)
 for(const part of by('steps').querySelectorAll('button')){doc.querySelector('[data-layer="'+part.dataset.layer+'"]').click();frame(75);assert.ok(paths.length>0)}
 for(const m of doc.querySelectorAll('[data-mode]'))m.click()
 for(const view of doc.querySelectorAll('[data-view]'))view.click()
 by('bolt').value=48;by('bolt').oninput()
 assert.ok(by('inches').textContent.includes('48'))
 assert.equal(by('net').querySelectorAll('polygon').length,n+1)
 doc.querySelector('[data-layout="wrap"]').click()
 assert.ok(by('net').querySelectorAll('rect').length>2)
 doc.querySelector('[data-layout="bay"]').click()
}
by('reset').click();by('inspect').click();snap('peak-check')
doc.querySelector('[data-layer="1.5"]').click();snap('mockup')
by('reset').click();host.clientWidth=365;host.clientHeight=420
by('save').onclick().then(()=>{assert.equal(downloaded,"Terlingua-8-open.glb");console.log('Viewer OK · 3 forms, 22 layers, 4 skins, 4 cameras, flat nets, model download')})
