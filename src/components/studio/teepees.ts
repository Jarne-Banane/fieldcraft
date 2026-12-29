export type Supply={id:string;label:string;quantity:number;cents:number;source?:string;store?:string}
export const day:Supply[]=[
 {id:'cloth',label:'12-foot triangle shade sail',quantity:2,cents:2799,store:'Home Depot',source:'https://www.homedepot.com/p/335621014'},
 {id:'edge',label:'Edge binding, ties and clips',quantity:1,cents:4000}
]
export const night:Supply[]=[
 {id:'fly',label:'12-foot center-pole tent',quantity:1,cents:12491,store:'Home Depot',source:'https://www.homedepot.com/p/313812282'},
 {id:'pads',label:'20 × 72-inch foam sleeping pad',quantity:2,cents:1546,store:'Walmart',source:'https://www.walmart.com/ip/634956813'},
 {id:'liner',label:'Twin quilt for the low liner',quantity:4,cents:1499,store:'IKEA',source:'https://www.ikea.com/us/en/p/sandgraesmal-duvet-insert-light-warm-60598789/'},
 {id:'support',label:'Liner supports, tape and sewing supplies',quantity:1,cents:3500}
]
export const newFrame:Supply[]=[
 {id:'timber',label:'20-foot pine stock for pricing',quantity:16,cents:2399,store:'McCoy’s',source:'https://www.mccoys.com/shop/p/010318/2-x-8-x-20-southern-pine-no-2-kiln-dried-surfaced-on-4-sides'},
 {id:'frame',label:'Bracing, crown and connections',quantity:1,cents:24000},
 {id:'anchors',label:'Base and anchorage',quantity:1,cents:25000},
 {id:'seats',label:'Bench stock and seating',quantity:1,cents:11000}
]
export const dollars=(cents:number)=>(cents/100).toLocaleString('en-US',{style:'currency',currency:'USD'})
export const sum=(list:Supply[])=>list.reduce((n,i)=>n+i.quantity*i.cents,0)
export const pair=[
 {slug:'teepee-hangout',name:'The Hangout',area:283,caption:'shade kit',supplies:day,photo:'day',width:20,
  story:'An open timber teepee for eight. Two benches, two camp chairs and a pair of removable sails leave the view wide open.'},
 {slug:'teepee-sleeper',name:'The Sleeper',area:108,caption:'sleep kit',supplies:night,photo:'sleep',width:12,
  story:'An insulated sleeping teepee for two. Low quilts wrap the beds, foam pads insulate from the ground and the peak stays open to the air.'}
].map(d=>({...d,price:sum(d.supplies)/100}))
export const campLink='/site-plan/?start=Two%20teepees'
export const campLines=(id:string,list:Supply[])=>list.map(({id:key,label,quantity,cents,store})=>[
 id==='teepee-hangout'?'Shade only, existing frame':'Sleeping kit',key,label,String(quantity),store?'each':'allowance',(cents/100).toFixed(2),(quantity*cents/100).toFixed(2)
])
