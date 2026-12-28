// Visual cutaways of the three utility modules. The equipment and exposed
// routes describe a concept only. They are not installation diagrams.
const {sin,cos,PI,hypot}=Math
const zip=(n,f)=>{for(let i=0;i<n;i++)f(i,2*PI*i/n)}
const mix=(a,b,t)=>a.map((v,j)=>v+(b[j]-v)*t)
const diff=(a,b)=>a.map((v,j)=>v-b[j])
const B='base', F='frame', H='shell', R='roof', I='inside', D='detail'
const black='#232927',al='#bec4c6',white='#e8e9e5',red='#b43720',blue='#216c91',bluegrey='#4a6972'
export function build(slug,{rod,box,beam,sphere,face}){
 const pole=(m,x,y,z,h,r,l=I,n=16,r2=r)=>rod(m,[x,y,z],[x,y,h],r,l,n,r2)
 const front=(m,x,y,z,r,d,l=I,n=16,r2=r)=>rod(m,[x,y,z],[x,y-d,z],r,l,n,r2)
 const axial=(m,x,y,z,r,d,l=I,n=16,r2=r)=>rod(m,[x,y,z],[x+d,y,z],r,l,n,r2)
 function elbow(m,r,points,l=I,bend=r*1.54){
   let last=points[0]
   for(let i=1;i<points.length-1;i++){
     const c=points[i],v=points[i+1],u=points[i-1]
     const a=hypot(...diff(c,u)),b=hypot(...diff(c,v))
     const start=mix(c,u,Math.min(.43,bend/a)),end=mix(c,v,Math.min(.43,bend/b))
     rod(m,last,start,r,l)
     let p=start
     for(let j=1;j<=5;j++){
       let t=j/5,q=mix(mix(start,c,t),mix(c,end,t),t)
       rod(m,p,q,r,l);p=q
     }
     last=end
   }
   rod(m,last,points.at(-1),r,l)
 }
 function machine(m,cx,cy,z,w,d,h,l=I){
   box(m,cx,cy,z,w,d,h,l)
   for(let s of [-1,1])for(let t of [-1,1])
     front('steel',cx+s*(w/2-.068),cy-d/2,z+t*(h/2-.066),.017,.016,l,6)
 }
 function gauge(x,y,z,r=.163,l=I){
   front('brass',x,y,z,r,.08,l,24)
   front('steel',x,y-.08,z,r*.966,.027,l,24)
   front('plaster',x,y-.107,z,r*.897,.009,l,24)
   zip(11,i=>{
      let a=(i-5)*.4
      beam(i>8?red:'steel',[x+r*.68*sin(a),y-.123,z+r*.68*cos(a)],[x+r*.846*sin(a),y-.123,z+r*.846*cos(a)],.009,.009,l)
   })
   beam(red,[x+r*.26,y-.128,z-r*.108],[x-r*.611,y-.128,z+r*.361],.017,.018,l)
   front('steel',x,y-.128,z,.022,.011,l)
 }
 function cistern(){
   const y=1.365,base=.48,olive='#485546',edge='#596652',shade='#35443b'
   box('#c7af8f',0,0,.2,9.75,11.78,.406,B)
   for(let s of [-1,1]){
     box('cedar',s*4.83,0,.223,.33,12,.446,B)
     box('cedar',0,s*5.833,.223,9.35,.333,.446,B)
     for(let t of [-1,1]){
       box('steel',s*4.96,t*5.87,.25,.109,.27,.451,B)
       axial('zinc',s*4.97,t*5.87,.277,.057,s*.079,B,6)
     }
     for(let x of [-3.36,0,3.36])pole('steel',x,s*5.83,.44,.477,.06,B,8)
   }
   pole('concrete',0,y,.399,base,3.939,B,64)
   // Rounded shoulder profile and moulded horizontal strengthening bands.
   const section=[[.48,3.49],[.52,3.59],[.62,3.68],[.77,3.712],[.95,3.702],[1.05,3.612],[1.27,3.607]]
   zip(7,i=>{
     let z=1.705+i*.959
     section.push([z-.196,3.613],[z-.114,3.69],[z-.072,3.747],[z+.08,3.747],[z+.126,3.71],[z+.196,3.615])
   })
   section.push([8.09,3.61],[8.186,3.731],[8.39,3.742],[8.51,3.681],[8.68,3.57],[8.87,3.31],[9.12,2.74],[9.35,1.83],[9.45,.86])
   for(let i=1;i<section.length;i++){
     const [z,a]=section[i-1],[q,b]=section[i]
     pole(b>a+.047?shade:b<a-.053?edge:olive,0,y,z,q,a,H,64,b)
   }
   pole(shade,0,y,9.44,9.675,.835,H,40)
   pole(black,0,y,9.634,9.831,.858,H,40)
   pole('steel',0,y,9.83,9.895,.704,H,40)
   pole(black,0,y,9.89,9.963,.202,H,20)
   zip(12,(i,a)=>{
      box(black,.787*cos(a),y+.787*sin(a),9.796,.18,.129,.16,H,a)
      pole(al,.669*cos(a),y+.669*sin(a),9.884,9.915,.038,H,6)
   })
   // Inspection stripe and moulded level ticks on the open side of the tank.
   let a=-.711
   for(let s of [-1,1])axial('brass',2.67,y-2.37,4.61+s*3.297,.118,.381,H,12)
   pole('#78a4a3',3.017,y-2.37,1.33,7.911,.062,H)
   for(let z of [1.31,4.64,7.911])pole('brass',3.017,y-2.37,z-.068,z+.066,.108,H)
   zip(18,i=>box('linen',3.115,y-2.253,1.406+i*.374,.047,i%4===0?.228:.118,.023,H,a))
   // Rain head, removable diverter, screened overflow.
   pole('steel',3.09,y,8.842,9.22,.306,H)
   elbow(white,.149,[[3.09,y,9.18],[3.09,y,9.53],[4.22,y,9.53],[4.22,y,.94]],H)
   pole(white,4.22,y,9.42,9.715,.212,H)
   pole('zinc',4.22,y,9.689,10.191,.257,H,16,.526)
   pole('steel',4.22,y,10.17,10.22,.551,H,20)
   zip(7,j=>box(al,4.22,y+(j-3)*.117,10.236,1.024-.04*(j-3)**2,.027,.03,H))
   for(let z of [1.19,5.14,8.524,9.31])pole('zinc',4.22,y,z-.067,z+.073,.184,H)
   pole('brass',4.22,y,.851,1.155,.116,H)
   box(red,4.22,y-.158,1.032,.448,.063,.074,H)
   for(let z of [3.87,7.552])axial('steel',3.6,y,z,.064,.611,H)
   axial(black,-3.415,y,8.78,.238,-.251,H)
   elbow(al,.109,[[-3.64,y,8.78],[-4.23,y,8.78],[-4.23,y,.802],[-4.23,y+3.23,.802]],H)
   for(let z of [1.18,4.17,8.45])pole('steel',-4.23,y,z-.063,z+.065,.13,H)
   // Open service enclosure with insulated hinged cover, rack and visible unions.
   const center=-4.298
   box('char',0,center,.582,6.49,2.318,.338,F)
   box('zinc',0,center,.783,6.498,2.316,.073,F)
   for(let s of [-1,1]){
     box('oak',s*3.146,center,1.921,.138,2.285,2.261,F)
     zip(8,j=>box('cedar',s*3.251,center+(j-3.5)*.281,1.931,.092,.267,2.299,H))
     box('steel',s*3.159,-5.41,1.945,.133,.107,2.322,F)
   }
   box('pine',0,-3.18,1.933,6.38,.127,2.348,H)
   box('steel',0,-3.211,3.043,6.603,.169,.142,H)
   let hinge=1.16
   box('zinc',0,-3.188-1.255*cos(hinge),3.103+1.255*sin(hinge),6.731,2.517,.103,R,0,0,-hinge)
   box('pine',0,-3.279-1.255*cos(hinge),3.046+1.255*sin(hinge),6.48,2.332,.106,R,0,0,-hinge)
   for(let s of [-1,1]){
     beam('steel',[s*2.93,-5.26,2.318],[s*2.93,-4.028,4.812],.069,.072,R)
     box('steel',s*2.47,-3.244,3.13,.539,.13,.178,H)
   }
   elbow('zinc',.099,[[-1.894,-1.582,1.186],[-1.894,-3.79,1.186],[-2.619,-3.79,1.186],[-2.619,-4.68,1.186],[-2.414,-4.68,1.186]],I)
   for(let v of [-1.714,-2.27,-2.66])front('brass',-1.894,v,1.186,.167,.154)
   box(red,-1.894,-2.587,1.435,.119,.62,.086,I)
   box('steel',-1.466,-4.68,.881,2.118,.684,.124,I)
   axial(bluegrey,-2.428,-4.68,1.326,.47,.451)
   axial(black,-1.978,-4.68,1.326,.272,.204)
   axial('zinc',-1.786,-4.68,1.326,.322,1.133)
   zip(16,(j,a)=>axial('steel',-1.698,-4.68+.32*sin(a),1.326+.32*cos(a),.022,.87,I,6))
   axial('steel',-.709,-4.68,1.326,.371,.243)
   machine(bluegrey,-1.118,-4.674,1.75,.53,.42,.232)
   elbow('brass',.076,[[-2.225,-4.68,1.748],[-2.225,-4.68,2.266],[-2.225,-3.724,2.266],[2.862,-3.724,2.266],[2.862,-4.805,2.266],[2.862,-4.805,1.439],[2.316,-4.805,1.439]])
   pole('brass',-2.217,-4.68,2.194,2.477,.065)
   gauge(-2.217,-4.676,2.586,.226)
   for(let x of [.252,1.276]){
    machine('steel',x,-3.59,2.372,.749,.722,.319)
    pole('#245272',x,-3.901,1.104,2.178,.298,I,18,.356)
    pole(bluegrey,x,-3.901,.993,1.127,.23,I,18,.299)
    pole(black,x,-3.901,2.123,2.351,.406,I,20)
    zip(12,(k,t)=>pole(blue,x+.303*cos(t),-3.901+.303*sin(t),1.137,1.826,.031,I,6))
   }
   axial(al,-.109,-4.805,1.439,.146,2.422,I,24)
   for(let x of [-.149,.349,1.792,2.291])axial(black,x,-4.805,1.439,.172,.083)
   for(let x of [.39,1.837])box('steel',x,-4.805,1.073,.089,.364,.535,I)
   elbow('brass',.069,[[-.149,-4.805,1.439],[-.22,-4.805,1.439],[-.22,-5.729,1.439],[-.22,-5.729,.382]])
   machine('#ccc9b8',-1.213,-3.455,2.365,.89,.349,.941)
   box(black,-1.213,-3.636,2.518,.542,.025,.231,I)
   for(let x of [-1.412,-1.215,-1.018])front(x===-1.412?'sage':'steel',x,-3.642,2.167,.058,.033)
   return {az:29,el:24}
 }
 function power(){
   // Long side opens to give a full elevation of the service bay.
   const bottom=.69, side=(y)=>8.041-y*.167
   for(let x of [-3.61,0,3.61])for(let y of [-1.534,1.534]){
     pole('concrete',x,y,-.11,.31,.375,B)
     box('steel',x,y,.35,.48,.48,.151,B)
   }
   for(let s of [-1,1])box('char',0,s*1.57,.479,7.92,.35,.328,B)
   zip(8,i=>box('oak',i*1.084-3.795,0,.537,.179,3.993,.237,B))
   box('zinc',0,0,.655,8,4,.089,B)
   box('steel',0,-1.965,.539,8.034,.143,.261,B)
   for(let s of [-1,1]){
     for(let y of [-1.79,0,1.79])box('oak',s*3.803,y,(side(y)+bottom)/2,.274,.253,side(y)-bottom,F)
     box('pine',s*3.636,0,4.155,.071,3.599,6.943,H)
     box('char',s*3.972,0,4.198,.125,3.97,6.979,H)
     zip(14,j=>{
       let y=(j-6.5)*.278
       box('cedar',s*4.061,y,(side(y)+bottom)/2,.069,.259,side(y)-bottom,H)
     })
     beam('steel',[s*4.028,-1.993,side(-1.99)-.074],[s*4.028,1.996,side(1.99)-.074],.175,.216,R)
     for(let y of [-1.891,1.891])box('steel',s*4.094,y,(side(y)+bottom)/2,.107,.164,side(y)-bottom,H)
     // Louver blades have separate lips so a side-on view reads clearly.
     for(let [y,z] of [[.88,6.58],[-.874,1.751]]){
       box('steel',s*4.147,y,z,.123,1.235,1.219,H)
       box(black,s*4.214,y,z,.011,1.091,1.111,H)
       zip(8,i=>box('zinc',s*4.237,y,z+(i-3.5)*.129,.159,1.087,.055,H,0,s*.527))
     }
     // Both door leaves stand open past the stops, clear of the rack.
     let a=s*1.025,dir=[s*cos(a),-s*sin(a)],norm=[-sin(a),-cos(a)]
     const point=(u,d,h)=>[s*3.48+dir[0]*u+norm[0]*d,-2.117+dir[1]*u+norm[1]*d,h]
     box('char',...point(1.714,0,4.065),3.425,.123,6.587,H,-a)
     box('pine',...point(1.714,.093,4.065),3.273,.073,6.431,H,-a)
     zip(10,j=>box(j%3===0?'oak':'cedar',...point(.173+.344*j,-.099,4.065),.323,.076,6.524,H,-a))
     for(let u of [.056,3.37])box('steel',...point(u,0,4.065),.117,.296,6.678,H,-a)
     for(let z of [.828,4.055,7.307])box('steel',...point(1.713,0,z),3.426,.281,.143,H,-a)
     beam('walnut',point(.121,.151,.951),point(3.277,.151,7.184),.098,.119,H)
     beam('steel',point(3.018,.27,3.24),point(3.018,.27,4.639),.093,.095,H)
     for(let z of [3.319,4.546])beam('steel',point(3.018,.1,z),point(3.018,.27,z),.094,.093,H)
     for(let z of [1.388,3.918,6.852]){
       pole('steel',s*3.48,-2.117,z-.196,z+.196,.084,H)
       box('steel',...point(.228,.149,z),.446,.071,.191,H,-a)
       front('zinc',s*3.64,-2.049,z,.036,.033,H,6)
     }
     box('steel',s*3.715,-1.968,4.076,.531,.226,6.811,F)
     box('oak',s*3.515,-1.847,4.076,.126,.314,6.811,F)
   }
   zip(7,i=>box('oak',-3.709+i*1.236,1.82,4.204,.151,.304,7.032,F))
   box('char',0,1.982,4.156,8,.113,6.938,H)
   zip(24,j=>box('steel',(j-11.5)*.326,2.053,4.163,.031,.083,6.933,H))
   box('stone',0,1.649,4.134,7.38,.12,6.906,H)
   box('oak',0,-1.815,7.797,7.984,.314,.782,F)
   box('steel',0,-1.99,7.813,8.107,.156,.809,H)
   box('light',0,-1.665,7.384,5.662,.109,.043,H)
   zip(8,i=>beam('oak',[(i-3.5)*1.084,-2.49,side(-2.49)-.169],[(i-3.5)*1.084,2.318,side(2.318)-.169],.14,.278,R))
   box('cedar',0,-.073,side(-.073),8.861,5.126,.106,R,0,0,-.1655)
   box('roof',0,-.073,side(-.073)+.093,8.924,5.168,.088,R,0,0,-.1655)
   zip(14,j=>beam('steel',[(j-6.5)*.677,-2.615,side(-2.615)+.159],[(j-6.5)*.677,2.468,side(2.468)+.159],.047,.101,R))
   for(let y of [-2.63,2.473])box('steel',0,y,side(y)-.034,8.959,.112,.35,R)
   // Six removable rack modules, side catches, harness loops and a status strip.
   const x=-1.946
   for(let d of [-1,1]){
     for(let cy of [-1.084,1.111])box(black,x+1.121*d,cy,3.11,.096,.107,4.791,I)
     pole(d===1?red:black,x+d*1.331,-.923,1.12,5.351,.053,I)
   }
   for(let h of [.825,5.494])box('steel',x,.005,h,2.37,2.369,.156,I)
   zip(6,j=>{
     const z=1.288+j*.69
     box('#363e43',x,.05,z,2.101,2.139,.614,I)
     machine('#293339',x,-1.083,z,2.109,.136,.612)
     box('solar',x-.124,-1.158,z,.598,.021,.283,I)
     box('#82bab8',x-.125,-1.171,z,.401,.012,.168,I)
     for(let s of [-1,1]){
       let m=s===1?red:black,px=x+s*.751
       front('zinc',px,-1.151,z,.108,.047,I,8)
       front(m,px,-1.192,z,.079,.139)
       elbow(m,.033,[[px,-1.299,z],[px,-1.491,z-.086],[x+s*1.33,-1.459,z-.124],[x+s*1.33,-.917,z-.124]],I,.12)
       elbow(al,.036,[[x+s*.967,-1.155,z-.19],[x+s*.967,-1.362,z-.19],[x+s*.967,-1.362,z+.19],[x+s*.967,-1.155,z+.19]])
     }
     zip(4,k=>front('#a1d1a3',x+.316+k*.062,-1.15,z+.105,.016,.034))
     box('zinc',x+.401,-1.173,z-.074,.24,.035,.084,I)
   })
   // Inverter equipment face and narrow breaker enclosure.
   machine('steel',.601,1.049,5.121,2.382,.908,3.851)
   machine(white,.601,.527,5.215,2.274,.163,3.52)
   box('solar',.601,.421,5.715,1.996,.072,.993,I)
   box(bluegrey,.601,.379,5.716,1.003,.033,.627,I)
   zip(11,k=>box('#81bdb4',.217+.077*k,.36,5.529+.083*sin(.74*k),.067,.01,.026,I))
   zip(5,k=>box('steel',.601,.429,4.055+.078*k,1.628,.04,.029,I))
   zip(3,k=>front(['#7bb27a','light','steel'][k],1.286,.38,5.932-k*.18,.053,.024))
   machine(al,2.693,1.302,4.759,1.243,.529,2.745)
   box(black,2.69,1.012,4.812,.738,.087,2.02,I)
   zip(9,j=>{for(let s of [-1,1]){
     box(white,2.69+s*.18,.968,3.946+j*.213,.329,.064,.192,I)
     box(black,2.69+s*.117,.891,3.946+j*.213,.147,.105,.109,I)
   }})
   for(let x of [2.51,2.906])pole(al,x,1.36,.71,3.52,.062)
   machine(black,.719,1.349,1.968,2.727,.439,.879)
   for(let x of [-.24,.184,.739,1.187,1.59])
    elbow(al,.064,[[x,.967,3.419],[x,.967,2.77],[x,1.291,2.77],[x,1.291,2.329]])
   for(let x of [.129,.903])front(red,x,1.097,1.98,.192,.199,I,12)
   elbow(red,.039,[[-.615,-.923,5.306],[-.615,-.923,5.828],[-.615,1.421,5.828],[-.615,1.421,2.21]],I,.164)
   elbow(black,.046,[[-3.283,-.923,5.347],[-3.283,-.923,5.762],[-3.283,1.325,5.762],[-.651,1.325,5.762],[-.651,1.325,1.834]],I,.171)
   return {az:17,el:17}
 }
 function bath(){
   const floor=1.526,vent=2.635,wall=2.688
   const porcelain='#f6f5ee',nickel='#9a9890'
   // Rounded profiles are stitched one ring at a time so the fixtures have
   // lips, concave interiors and real openings when viewed overhead.
   function basin(x,y,levels,color=porcelain,l=I){
     let last=null
     for(let [width,depth,z,r,mat] of levels){
       let points=[]
       if(r===0)zip(36,(j,a)=>points.push([x+width/2*cos(a),y+depth/2*sin(a),z]))
       else for(let j=0;j<4;j++)for(let n=0;n<9;n++){
         let a=(j+n/8)*PI/2
         points.push([x+(j===0||j===3?1:-1)*(width/2-r)+r*cos(a),y+(j<2?1:-1)*(depth/2-r)+r*sin(a),z])
       }
       if(last)zip(36,j=>{
         let k=(j+1)%36
         const a=last[j],b=last[k],c=points[k],d=points[j]
         if(Math.abs((a[0]-b[0])*(c[1]-d[1])-(a[1]-b[1])*(c[0]-d[0]))>1e-8){
           face(mat||color,[a,b,c],l)
           face(mat||color,[c,d,a],l)
         }else face(mat||color,[a,b,c,d],l)
       })
       last=points
     }
     face(color,last,l)
   }
   // Underfloor cutaway and exposed wet wall.
   for(let x of [-3.38,-1.387,1.332,3.384])for(let y of [-2.157,2.226]){
     pole('concrete',x,y,-.047,.604,.222,B)
     box('steel',x,y,.604,.284,.394,.106,B)
   }
   for(let x of [-3.396,-1.39,1.32,3.397])box('oak',x,.079,1.046,.171,5.198,.793,B)
   box('pine',0,.054,1.444,7,5.215,.083,B)
   zip(7,i=>zip(5,j=>box((i+j)%4?'stone':'#c8b8a1',i-3,j-2,1.503,.989,.991,.046,B)))
   const zt=floor+8
   for(let z of [floor+.063,zt-.064,zt-.194])box('oak',0,wall,z,7.021,.321,.128,F)
   for(let x of [-3.421,-2.94,-1.547,-.27,1.064,1.889,3.422]){
     box('pine',x,wall,floor+3.934,.132,.314,7.615,F)
     for(let z of [floor+.139,zt-.253])box('steel',x,wall-.148,z,.153,.036,.173,F)
   }
   for(let [x,w,h] of [[-2.235,1.247,2.814],[-2.235,1.247,6.497],[.395,1.191,1.413],[2.652,1.383,5.502]]){
     box('oak',x,wall+.101,floor+h,w,.142,.279,F)
   }
   // Service routes remain visible on the back of the section.
   elbow(white,.142,[[-.647,.676,.457],[1.579,.676,.424],[1.861,.352,.419],[3.992,.352,.345]])
   for(let x of [-.454,.948,2.239,3.654])axial('#d7d9d1',x,x<1?.676:.352,x<1?.44:.375,.166,.175)
   axial('steel',3.974,.352,.345,.124,.018)
   elbow(white,.096,[[vent,wall,.411],[vent,wall,9.821],[vent,wall,10.552]])
   pole(white,vent,wall,9.788,10.715,.145)
   pole(black,vent,wall,10.69,10.727,.116)
   pole('steel',vent,wall,9.762,10.041,.328,I,16,.178)
   box('zinc',vent,wall,9.742,.849,.818,.05,I)
   elbow(white,.094,[[vent,wall,.549],[vent,.946,.491],[2.992,.352,.397]])
   elbow(white,.096,[[.183,1.554,1.572],[.183,1.554,.486],[.183,.671,.448]])
   pole(white,.183,1.554,.666,.836,.128)
   elbow(white,.084,[[-2.254,1.866,1.683],[-2.254,1.866,.38],[-1.763,1.866,.38],[-1.763,1.866,.788],[-1.763,1.328,.788],[-1.763,.676,.691],[-.28,.676,.471]])
   elbow(white,.071,[[-2.254,2.497,2.634],[-2.254,2.497,1.146],[-2.254,1.866,1.146]])
   for(let x of [-1.096,-.648])axial(white,x,.676,.561-(x+.853)*.143,.109,.112)
   elbow(white,.074,[[-1.763,1.947,.761],[-1.763,wall,.771],[-1.763,wall,8.787],[vent,wall,8.787]])
   for(let z of [2.292,3.341,8.718,9.383])pole('#d7d9d1',vent,wall,z-.078,z+.077,.123)
   for(let s of [-1,1]){
     let color=s===1?blue:red,z=3.327+s*.147,y=wall-.083
     elbow(color,.041,[[1.496+.174*s,wall,.154],[1.496+.174*s,wall,z],[1.496+.174*s,y,z]])
     axial(color,-2.244+s*.362,y,z,.041,4.673-s*.235)
     for(let x of [-2.244+s*.362,2.432+s*.127]){
       pole(color,x,y,z,x<0?4.307:3.841,.041)
       pole('brass',x,y,z-.069,z+.068,.057)
     }
     axial('brass',-2.634,y,4.307,.064,.807)
   }
   // Recessed bath, right-hand waste end at the shower wall.
   const x=-2.25,z=floor
   basin(x,0,[[2.47,4.96,z,.093],[2.482,4.984,z+1.247,.084],[2.455,4.967,z+1.305,.107],[2.043,4.495,z+1.312,.294],[1.981,4.445,z+1.272,.306],[1.748,3.982,z+.327,.413],[1.66,3.887,z+.236,.417],[1.484,3.689,z+.178,.393]])
   pole('zinc',x,1.705,z+.176,z+.195,.104);pole('steel',x,1.705,z+.194,z+.201,.062)
   front(nickel,x,2.217,z+1.016,.099,.073)
   pole('copper',x,wall-.081,4.285,8.073,.041)
   pole('brass',x,wall-.081,3.195,4.398,.053)
   front('brass',x,wall-.083,4.307,.172,.194)
   front('zinc',x,2.452,4.307,.267,.05)
   front('steel',x,2.398,4.307,.221,.023)
   front(nickel,x,2.382,4.307,.084,.162)
   beam(nickel,[x,2.211,4.307],[x+.184,2.199,4.113],.062,.042,I)
   elbow(nickel,.076,[[x,wall-.081,3.213],[x,2.011,3.213],[x,2.011,3.094]])
   elbow(nickel,.046,[[x,wall-.081,8.05],[x,1.481,8.05],[x,1.481,7.818]])
   pole(nickel,x,1.481,7.724,7.876,.293,I,24,.087)
   pole('steel',x,1.481,7.691,7.728,.296,I,24)
   zip(14,(i,a)=>pole('zinc',x+.228*sin(a),1.481+.228*cos(a),7.681,7.693,.013,I,6))
   // A partial tiled return and narrow fixed shower screen leave the valve visible.
   box('#c2b8a5',-3.464,1.157,4.701,.084,2.693,6.36,H)
   zip(7,i=>zip(9,j=>box(['#849487','#839487','#899c8f','#768c80'][(3*j+i)%4],-3.398,.009+j*.288,3.195+i*.737,.067,.276,.718,H)))
   box('glass',-1.096,1.691,5.369,.031,1.604,5.061,H)
   for(let y of [.879,2.492])box('brass',-1.096,y,5.369,.044,.051,5.083,H)
   box('oak',-3.167,1.17,5.432,.379,1.74,.074,H)
   for(let j of [0,1,2]){
     pole(['sage','clay','plaster'][j],-3.168,.64+j*.469,5.469,5.883+j*.068,.113,D)
     pole(black,-3.168,.64+j*.469,5.88+j*.068,5.96+j*.068,.058,D)
   }
   // Glazed bowl, cistern, seat and water line.
   const wc=.23
   basin(wc,1.219,[[.861,1.59,z,.0],[.822,1.509,z+.079,0],[.587,1.02,z+.529,0],[1.089,1.465,z+.805,0],[1.207,1.68,z+1.106,0],[1.212,1.701,z+1.18,0],[.951,1.344,z+1.182,0],[.753,1.149,z+.944,0],[.454,.694,z+.742,0]])
   basin(wc,1.219,[[1.214,1.718,z+1.211,0],[1.203,1.705,z+1.308,0],[.867,1.322,z+1.315,0],[.861,1.286,z+1.219,0],[.413,.665,z+.755,0]],'#f1f0e9')
   sphere('water',wc,1.219,z+.778,.218,.348,.014,I)
   basin(wc,2.179,[[1.137,.578,z+.76,.078],[1.36,.611,z+2.194,.102],[1.357,.618,z+2.249,.083]])
   basin(wc,2.179,[[1.394,.646,z+2.238,.089],[1.399,.655,z+2.315,.096],[1.342,.603,z+2.337,.089]])
   pole('zinc',wc,2.176,z+2.334,z+2.366,.092)
   // Floating oak vanity, round mirror and ribbed drawer fronts.
   const vx=2.409
   box('walnut',vx,1.623,z+1.584,1.883,1.612,2.102,I)
   for(let h of [.996,2.028]){
     zip(16,i=>box(i%3?'oak':'cedar',vx+(i-7.5)*.115,.791,z+h,.106,.092,.978,I))
     box('brass',vx,.704,z+h+.23,.772,.088,.055,I)
   }
   box('stone',vx,1.623,z+2.674,1.985,1.731,.145,I)
   basin(vx,1.444,[[1.449,.924,z+2.736,.242],[1.702,1.154,z+3.07,.25],[1.709,1.158,z+3.102,.261],[1.567,1.041,z+3.106,.239],[1.315,.811,z+2.8,.251]])
   pole(nickel,vx,1.452,z+2.797,z+2.821,.076)
   elbow('brass',.041,[[vx,2.234,z+2.737],[vx,2.234,z+3.493],[vx,1.775,z+3.493],[vx,1.775,z+3.388]])
   for(let s of [-1,1])pole('brass',vx+s*.273,2.23,z+2.739,z+2.896,.068)
   front('brass',vx,2.51,z+4.783,.919,.095,H,40)
   front('#8b9f9e',vx,2.413,z+4.783,.873,.031,H,40)
   box('brass',vx,2.465,z+5.991,1.413,.173,.082,H)
   box('light',vx,2.433,z+5.941,1.293,.106,.051,H)
   return {az:25,el:23}
 }
 if(slug.startsWith('rainwater'))return cistern()
 if(slug.startsWith('solar-'))return power()
 if(slug.startsWith('wet-'))return bath()
}
