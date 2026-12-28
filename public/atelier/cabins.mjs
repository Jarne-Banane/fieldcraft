// Fieldcraft. Interior and exterior studies in feet, with finished floor as local datum.
export function build(slug, kit) {
  const {box:B,beam:E,rod:R,face:F,sphere:S}=kit
  const out=slug.startsWith('chihuahuan'), vista=slug.startsWith('cielo-'), pod=slug.startsWith('desert-micro'), shop=slug.startsWith('mccoys-'), tower=slug.startsWith('two-story-'), solar=slug.startsWith('desert-solar-'), camp=slug.startsWith('terlingua-12')
  const pi=Math.PI, tau=2*pi, s=Math.sin, c=Math.cos
  const base='base', roof='roof', frame='frame', shell='shell', inside='inside', detail='detail', upper='upper'
  const shade='#252728', steel='steel', pale='pine', brass='brass', sky='#809aa4', red='#964937', bone='#e8dec7'
  function run(a,b,count,act) {for(let i=0;i<count;++i)act(a+(b-a)*(count===1?.5:i/(count-1)),i)}
  const both=f=>{f(-1);f(1)}
  const choices=(a,i)=>a[Math.abs(Math.floor(i))%a.length]
  const w=out?24:vista?32:pod?8:solar?24:16,d=pod?8:vista||solar?16:12
  const X=w/2,Y=d/2,z=vista?2.25:out?1.83:pod?1.67:tower?1.45:shop?1.75:1.58
  // Rotated workspace with its front on the -v axis. A positive offset goes into the room.
  function local(x,y,Z=0,angle=0,l=detail) {
    const A=c(angle),D=s(angle)
    function p(u,v,h){return [x+A*u-D*v,y+D*u+A*v,Z+h]}
    return {p,
      b:(m,u,v,h,dx,dy,dz,rz=0,ry=0,rx=0)=>B(m,...p(u,v,h),dx,dy,dz,l,angle+rz,ry,rx),
      e:(m,q1,q2,t,h=t)=>E(m,p(...q1),p(...q2),t,h,l),
      r:(m,q1,q2,a,n=10,a1=a)=>R(m,p(...q1),p(...q2),a,l,n,a1),
      f:(m,pts)=>F(m,pts.map(v=>p(...v)),l),
      ball:(m,u,v,h,dx,dy,dz)=>S(m,...p(u,v,h),dx,dy,dz,l)}
  }
  function plant(x,y,h,height=1,l=detail,mat='clay') {
    const {r,f}=local(x,y,h,0,l),a=.46*height
    r(mat,[0,0,0],[0,0,height],a*.63,20,a)
    r(mat,[0,0,height*.85],[0,0,height*1.03],a*1.08,20)
    r('#49342a',[0,0,height*1.03],[0,0,height*1.038],a*.91,16)
    for(let i=0;i<14;i++){
      const ang=i*2.4,dx=c(ang),dy=s(ang),len=a*(1.9-i*.095)
      const tip=[len*dx,len*dy,height*(1.47+i*.064)],v=a*.26,stem=[dx*a*.08,dy*a*.08,height*1.02]
      const edge=k=>[dx*len*.39-k*dy*v,dy*len*.39+k*dx*v,height*(1.33+i*.024)]
      f(choices(['#607661','#517066','#879878'],i),[stem,edge(1),tip])
      f(choices(['#84927a','#6a875e','#9ba47d'],i),[stem,tip,edge(-1)])
    }
  }
  function table(x,y,h,radius=1.1,H=1.45,l=detail) {
    const {r,b}=local(x,y,h,0,l)
    r('oak',[0,0,H-.13],[0,0,H],radius,24)
    run(.25,tau+.25,4,(a,i)=>{if(i<3)r(steel,[c(a)*radius*.76,s(a)*radius*.76,0],[c(a)*radius*.52,s(a)*radius*.52,H-.12],.063)})
    r('plaster',[0,0,H],[0,0,H+.34],.145,16)
    r('#3b2418',[0,0,H+.34],[0,0,H+.346],.123,16)
    b('plaster',.175,0,H+.17,.105,.07,.18)
  }
  // Low rake chair. The seat, back, arms and A-frames are separate pieces.
  function chair(x,y,h,a=0,mat='linen',l=detail) {
    const {e,b,r}=local(x,y,h,a,l)
    both(i=>{
      const u=i*.99
      e('oak',[u,-1.1,.04],[u,.57,1.88],.135,.19)
      e('oak',[u,1.14,.04],[u,-.59,1.85],.135,.19)
      b('cedar',u,-.07,1.88,.24,1.94,.12)
      e('oak',[u,.47,.93],[u,1.21,2.95],.135,.15)
      r(brass,[u,0,1.16],[u*1.084,0,1.16],.053)
    })
    b('walnut',0,-.09,1.06,1.98,1.76,.13,0,0,-.12)
    b(mat,0,-.15,1.27,1.82,1.82,.3,0,0,-.12)
    b(mat,0,.8,2,1.82,.29,1.6,0,0,-.35)
    run(1.32,2.81,6,H=>b('cedar',0,.65+(H-1.32)*.36,H,1.92,.08,.19,0,0,-.35))
  }
  function bed(x,y,h,a=0,width=4.9,mat='sage',l=inside) {
    const {b}=local(x,y,h,a,l)
    both(i=>{both(j=>b('walnut',i*(width/2-.2),j*2.99,.38,.22,.22,.76));b('oak',i*(width/2-.085),0,.77,.17,6.74,.5)})
    b('walnut',0,0,.69,width,6.67,.22)
    b('cedar',0,3.32,1.82,width,.16,2.95)
    run(-width/2+.19,width/2-.19,Math.floor(width*2.6),u=>b('oak',u,3.214,1.86,.31,.063,2.66))
    b('linen',0,0,1.22,width-.16,6.51,.69)
    b(mat,0,-.8,1.62,width-.06,4.94,.145)
    b(mat,0,1.41,1.76,width-.075,.62,.15)
    b('clay',0,-2.07,1.727,width+.1,1.32,.08)
    run(-2.63,-1.54,5,(v,i)=>b(i%2?'linen':'leather',0,v,1.778,width+.11,i===2?.19:.055,.023))
    both(i=>b('linen',i*width*.234,2.5,1.77,width*.43,1.2,.38,i*.04,0,.15))
  }
  function worktop(x,y,h,a,length,wet=true,l=inside) {
    const {b,r}=local(x,y,h,a,l)
    b('walnut',0,.06,.18,length-.3,1.67,.35)
    b('oak',0,0,1.59,length-.09,1.88,2.55)
    b(wet?'stone':'pine',0,0,2.95,length,2.05,.18)
    const n=Math.ceil(length/1.65),span=(length-.1)/n
    run(-length/2+.05+span/2,length/2-.05-span/2,n,(u,i)=>{
      const drawers=i===n-1?3:1
      for(let j=0;j<drawers;j++){
        b(wet?'sage':'cedar',u,-.966,.32+2.51*(j+.5)/drawers,span-.044,.095,2.51/drawers-.045)
        b('brass',u,-1.04,.15+2.51*(j+1)/drawers,.38,.08,.05)
      }
    })
    if(wet){
      const k=length*.19
      b('zinc',k,0,3.054,1.87,1.42,.05)
      b('#39505a',k,0,3.085,1.61,1.16,.029)
      r(steel,[k,.8,3.04],[k,.8,4.11],.051)
      r(steel,[k,.8,4.08],[k,.19,4.08],.05)
      r(steel,[k,.19,4.12],[k,.19,3.87],.049)
      if(length>5){b(steel,-k-.2,0,3.085,1.92,1.6,.065);both(i=>r('#5e6564',[-k-.2+i*.47,0,3.1],[-k-.2+i*.47,0,3.13],.36,16))}
    }else{
      b('linen',0,-.24,3.07,1.6,1.12,.035,.14)
      run(-length*.41,-length*.35,3,(u,i)=>b(choices(['clay','sage','linen'],i),u,.36,3.56,.14,.76,1.05+i*.03,0,i*.04))
      r('brass',[length*.31,.38,3.04],[length*.31,.38,4.65],.028)
      r('steel',[length*.31,.38,4.62],[length*.31,.38,4.98],.44,20,.16)
    }
  }
  function rug(x,y,h,a,width,length,l=inside) {
    const {b}=local(x,y,h,a,l)
    b('#c99670',0,0,.025,width,length,.046)
    both(t=>{
      for(let i=0;i<5;i++)b(choices(['linen',red,'linen',steel,'linen'],i),0,t*(length*.5-.19-i*.17),.055,width,.065+i*.016,.018)
      b('#bb6e4f',t*(width/2-.18),0,.054,.13,length,.013)
    })
  }
  function steps(x,y,h,width,mat='cedar'){
    const n=Math.ceil(h/.59),dz=h/n
    for(let i=0;i<n;i++) {
      const v=y-.54-i, H=h-i*dz
      B('walnut',x,v,H*.5-.08,width-.34,.97,H-.16,base)
      both(t=>B(mat,x,v+t*.254,H-.083,width,.49,.166,base))
      B(steel,x,v-.485,H-.26,width-.34,.05,.17,base)
    }
  }
  function deck(x,y,h,width,depth,mat='oak') {
    const k=Math.ceil(depth/.49)
    B('walnut',x,y,h-.4,width-.05,depth-.05,.46,base)
    run(y-depth/2+depth/k/2,y+depth/2-depth/k/2,k,(v,i)=>B(i%5===0?'cedar':mat,x,v,h-.082,width+.035,depth/k-.018,.164,base))
    B(mat,x,y-depth*.5,h-.435,width,.12,.48,base)
    both(t=>{B(mat,x+t*width*.5,y,h-.43,.11,depth,.49,base)
      both(j=>{if(out&&j>0)return;const u=x+t*(width/2-.36),v=y+j*(depth/2-.32)
        R('concrete',[u,v,0],[u,v,h-.62],.34,base);B(steel,u,v,h-.65,.6,.6,.11,base)})})
  }
  function stack(x,y,h,width,depth,height,angle=0,mat='cedar',l=detail) {
    const {b}=local(x,y,h,angle,l)
    both(i=>{both(j=>b(steel,i*(width/2-.11),j*(depth/2-.11),height/2,.135,.135,height));b(steel,i*(width/2-.11),0,height-.26,.135,depth,.14)})
    run(-depth/2+.095,depth/2-.095,Math.round(depth/.245),v=>b(mat,0,v,height-.073,width,.18,.146))
    b(steel,0,0,height-.29,width,.16,.17)
  }
  function grate(x,y,h,width,H,a,mat='oak',l=detail,rot=.38){
    const {b}=local(x,y,h,a,l)
    both(t=>b('walnut',0,.075,H/2+t*(H/2-.14),width,.14,.22))
    run(-width*.5+.084,width*.5-.084,Math.ceil(width/.36),u=>b(mat,u,-.075,H/2,.115,.32,H,rot))
  }
  const pitch=out?.125:vista?4.5/16:pod?.2493:shop?.21256:tower?.499:1/6
  const front=out?9.5:vista?12.5:shop?10.4:pod?9.86:tower?17.4:9.5
  const mid=8.9
  const H=y=>front-(tower?-pitch*(Y-Math.abs(y)):pitch*(y+Y))
  const skin=out?'#383b3b':vista?'#515961':pod?'#2b464d':tower?'#853f31':shop?'#9b6747':'#a95736'
  const rib=out?'steel':vista?'#454950':pod?'#1c3235':tower?'#76372a':shop?'walnut':'#95482c'
  const cap=shop||vista?'zinc':pod?'#405655':'roof'
  const trim=tower?'char':shop?'walnut':'steel'
  const wood=out?'cedar':vista?'oak':shop?'pine':camp?'#d4a776':pod?'#cb693a':'cedar'
  // A framed void may be glazed, divided, or fitted with a solid plank door.
  function opening(G,u,start,width,tall,kind='pane',count=1) {
    const {b,r}=G,center=start+tall*.5,door=['door','french','entry'].includes(kind)
    const deep=kind==='box'?.45:.135
    both(t=>{
      b(trim,u+t*(width*.5+.058),.06,center,.14,.39,tall+.24)
      b(trim,u,.06,center+t*(tall/2+.058),width+.27,.39,.14)
      b('oak',u+t*(width*.5-.044),.236,center,.087,.324,tall)
      b(steel,u+t*(width*.5-.064),.065,center,.135,.17,tall)
      b(steel,u,.065,center+t*(tall/2-.06),width,.17,.12)
      if(kind==='box')b('cedar',u+t*(width*.5+.098),-deep/2,center,.118,deep,tall+.18)
    })
    b(door?'zinc':trim,u,-deep*.45,start-.007,width+.39,deep+.41,.105)
    b(steel,u,-deep*.45,start+tall+.116,width+.4,deep+.29,.063)
    const cw=(width-.18)/count
    for(let i=0;i<count;i++){
      const a=u+(i-(count-1)/2)*cw
      if(i)b(trim,a-cw/2,.063,center,door?.19:.083,.16,tall)
      if(kind==='door'){
        b('walnut',a,.11,center,cw-.03,.172,tall-.16)
        run(a-cw/2+.14,a+cw/2-.14,Math.round(cw/.275),q=>b(wood,q,.006,center,cw/Math.round(cw/.275)-.014,.063,tall-.22))
        b('zinc',a,-.031,start+.245,cw-.14,.052,.24)
      }else{
        b('glass',a,.095,center,cw-.035,.031,tall-.165)
        if(kind==='entry'||kind==='french'){
          b(trim,a,.045,start+.32,cw,.11,.44)
          b(trim,a,.045,start+tall-.2,cw,.11,.23)
          both(j=>b(trim,a+j*(cw*.5-.052),.04,center,.135,.12,tall-.1))
        }
        if(kind==='sash')b(trim,a,.042,start+tall*.445,cw,.122,.08)
        if(kind==='awning')b(trim,a,.05,start+.96,cw,.135,.074)
      }
      if(door){
        const v=kind==='french'&&i===0?1:-1,loc=a+v*(cw/2-.216)
        b(trim,loc,-.061,start+3,.159,.09,1.53)
        both(j=>r('brass',[loc,-.033,start+3+j*.61],[loc,-.258,start+3+j*.61],.042))
        r('brass',[loc,-.258,start+2.365],[loc,-.258,start+3.635],.047)
        for(let k=0;k<3;k++)b(steel,a-v*cw/2,-.034,start+.76+k*(tall-1.52)/2,.076,.134,.36)
      }
    }
  }
  function lamp(G,u,h) {
    const {b,r}=G
    b(steel,u,-.05,h,.34,.25,.63)
    r('steel',[u,-.237,h-.29],[u,-.237,h+.52],.176,12)
    r('light',[u,-.237,h-.327],[u,-.237,h-.289],.152,12)
  }
  // Slope-clipped skins. Each face and lining stops at the same coordinates as its opening.
  function wall(side,win,accent=[],sconces=[],L=shell,Z=0,flat=false){
    const angle=side*pi/2,W=side%2?Y:X,x=side%2?(side===1?X:-X):0,y=side%2?0:(side===0?-Y:Y)
    const G=local(x,y,z+Z,angle,L),{b,p,e,f}=G
    const T=u=>flat?mid:H(p(u,0,0)[1])-Z
    const cladding=u=>accent.some(([a,v])=>u>=a&&u<=v)
    const breaks=[...new Set([-W,W,0,...win.flatMap(([q,h,k])=>[q-k/2,q+k/2]),...accent.flat()])].sort((a,v)=>a-v)
    const strips=u=>{
      const lines=win.filter(([q,h,k])=>Math.abs(q-u)<k*.5).sort((a,b)=>a[1]-b[1])
      const arr=[]
      let j=0
      for(const [,h,,v] of lines) {if(h-j>.002)arr.push([j,h]);j=h+v}
      arr.push([j,null]);return arr
    }
    for(let i=1;i<breaks.length;i++){
      const a=breaks[i-1],v=breaks[i],u=(a+v)/2,mat=cladding(u)?wood:skin
      for(const [j,k] of strips(u)) {
        const m=k??T(a),n=k??T(v),lim=Math.min(m,n)
        const low=j===0?-.135:j
        if(lim-low>.01) {
          b(mat,u,.043,(lim+low)/2,v-a,.086,lim-low)
          b('plaster',u,.343,(lim+j)/2,v-a,.068,lim-j)
        }
        if(Math.abs(m-n)>.001){
          for(const [dist,mtrl] of [[0,mat],[.377,'plaster']])
            f(mtrl,[[a,dist,lim],[v,dist,lim],[m>n?a:v,dist,Math.max(m,n)]])
        }
      }
    }
    const tallStud=local(x,y,z+Z,angle,L===upper?upper:frame)
    run(-W+.14,W-.14,Math.ceil(W*1.5)+1,u=>{
      for(const [j,k] of strips(u)){
        const end=(k??T(u))-.07
        if(end>j)tallStud.b('pine',u,.2,(j+end)/2,.126,.27,end-j)
      }
    })
    if(shop){
      // Horizontal laps on the value cabin.
      for(let j=.457;j<Math.max(T(0),T(-W),T(W));j+=.457){
        for(let i=1;i<breaks.length;i++) {
          let a=breaks[i-1],v=breaks[i],u=(a+v)/2
          if(cladding(u)||!strips(u).some(([lo,hi])=>lo<=j&&(!hi||hi>=j))||Math.max(T(a),T(v))<j)continue
          const cut=a+(j-T(a))*(v-a)/(T(v)-T(a))
          if(T(a)<j)a=cut
          if(T(v)<j)v=cut
          if(v-a>.01)b('#70462f',(a+v)/2,-.021,j,v-a,.056,.046)
        }
      }
    }
    run(-W+.23,W-.23,Math.ceil(W*2/(tower?.7:.54)),u=>{
      const timber=cladding(u)
      if(timber||shop)return
      for(const [j,k] of strips(u)){
        const n=k??T(u)
        if(n-j>.03)b(rib,u,-.028,(n+j)/2,tower?.102:.052,.091,n-j)
      }
    })
    for(const [a,v] of accent){
      run(a+.074,v-.074,Math.ceil((v-a)/.205),u=>{
        for(const [j,k] of strips(u)){
          const n=k??T(u)
          if(n-j>.03)b(u<0?'walnut':'#714633',u,-.031,(n+j)/2,.038,.068,n-j)
        }
      })
    }
    for(const [u,j,k,n,kind,count] of win) {
      opening(G,u,j,k,n,kind,count)
      tallStud.b('oak',u,.2,j+n+.19,k+.27,.267,.38)
      if(j>.12)tallStud.b('oak',u,.2,j-.068,k+.24,.267,.136)
    }
    both(t=>b(trim,t*(W-.034),-.004,T(t*W)*.5,.155,.155,T(t*W)+.12))
    b(trim,0,-.027,-.07,W*2,.16,.14)
    for(const t of [-1,1]) {
      const j=W*t
      e(trim,[0,0,T(0)-.044],[j,0,T(j)-.044],.2,.135)
    }
    for(const u of sconces)lamp(G,u,5.95)
  }
  function slab(){
    const rows=out||pod||camp?2:3,n=out||vista?5:pod?2:4
    const beamH=z>.0?Math.min(.715,z*.34):.44
    run(-Y+.48,Y-.48,rows,v=>{
      run(-X+.54,X-.54,n,u=>{
        R('concrete',[u,v,0],[u,v,z-.62-beamH],tower?.665:.5,base,14)
        B(steel,u,v,z-.64-beamH,.57,.65,.18,base)
      })
      B('walnut',0,v,z-.62-beamH/2,w-.15,.395,beamH,base)
    })
    run(-X+.125,X-.125,Math.ceil(w*.75)+1,u=>B('oak',u,0,z-.39,.125,d-.11,.46,base))
    both(t=>{
      B(trim,0,t*Y,z-.35,w,.12,.647,base)
      B(trim,t*X,0,z-.35,.12,d,.65,base)
    })
    B('walnut',0,0,z-.112,w,d,.183,base)
    const k=Math.round(d/.51)
    run(-Y+d/k/2,Y-d/k/2,k,(v,i)=>B(shop?'pine':'oak',0,v,z-.023,w-.085,d/k-.012,.046,base))
  }
  function canopy(){
    const A=tower?[-Y-1.08,0,Y+1.08]:[-Y-(out?7.43:pod?1.66:vista?2.04:1.33),Y+(out?.48:1.05)]
    const span=W=>X+(out?.95:tower?1.36:pod?.75:.94)
    const U=span(),beams=out?13:pod?5:vista?25:shop?13:9
    for(let i=1;i<A.length;i++){
      const a=A[i-1],v=A[i],angle=Math.atan((H(v)-H(a))/(v-a)),long=(v-a)/c(angle),high=(H(a)+H(v))/2+z
      const t=vista?.68:pod?.47:.545
      B('cedar',0,(a+v)*.5,high+t+.036,2*U,long,.102,roof,0,0,angle)
      B(cap,0,(a+v)*.5,high+t+.135,2*U+.08,long+.08,.113,roof,0,0,angle)
      run(-U+.32,U-.32,Math.ceil(U*1.7),u=>B(cap,u,(a+v)*.5,high+t+.213,.049,long+.072,.121,roof,0,0,angle))
      run(-X,X,beams,u=>E('cedar',[u,a,z+H(a)+t*.47],[u,v,z+H(v)+t*.47],.149,t,roof))
      both(j=>{
        E('oak',[j*(U-.065),a,z+H(a)+t*.49],[j*(U-.065),v,z+H(v)+t*.49],.14,t,roof)
        E(cap,[j*U,a,z+H(a)+t*.815],[j*U,v,z+H(v)+t*.815],.105,.41,roof)
      })
      for(const j of [a,v]){
        if(tower&&j===0)continue
        B('walnut',0,j,z+H(j)+t*.4,U*2,.12,t*.87,roof)
        B(cap,0,j,z+H(j)+t*.88,U*2+.12,.18,.34,roof)
      }
      // Cedar ceiling over the room. The projecting rafter tails stay visible.
      const q=Math.max(a,-Y),r=Math.min(v,Y)
      B(pod?'cedar':'pine',0,(q+r)/2,z+H((q+r)/2)+.032,w,(r-q)/c(angle),.115,roof,0,0,angle)
    }
    if(tower)B('roof',0,0,z+H(0)+.76,2*U+.17,.36,.18,roof)
    const y=A[A.length-1],u=X-.65,h=z+H(y)+.185
    B(trim,0,y+.137,h,U*2,.3,.28,roof)
    B('#262523',0,y+.137,h+.123,U*2-.12,.17,.07,roof)
    R(trim,[u,y+.17,h-.12],[u,Y+.21,h-.86],.124,roof)
    R(trim,[u,Y+.21,h-.86],[u,Y+.21,.45],.124,roof)
    R(trim,[u,Y+.21,.45],[u,Y+.81,.24],.124,roof)
    run(z+.62,h-1.4,3,t=>B('zinc',u,Y+.138,t,.33,.39,.064,roof))
  }
  // A compact wet room, with the opening at the near right of the front partition.
  function bath(x,y,W,D,v=false) {
    const {b,r,ball}=local(v?x+W:x,v?y+D:y,z,v?pi:0,inside),hh=7.12
    b('plaster',W/2,.11,hh/2,W,.22,hh)
    b('oak',W/2,.11,hh+.037,W+.07,.26,.083)
    const a=v?4.04:2.92
    b('plaster',W-.126,a/2,hh/2,.25,a,hh)
    b('oak',W-.126,a/2,hh+.04,.282,a,.083)
    if(D-a>2.8){
      const delta=D-a-2.7
      b('plaster',W-.126,D-delta/2,hh/2,.25,delta,hh)
      b('oak',W-.126,D-delta/2,hh+.04,.282,delta,.083)
    }
    b('oak',W-.126,a+1.35,6.862,.26,2.7,.51)
    b('cedar',W-.31,a-1.28,3.28,.105,2.68,6.55)
    b('steel',W-.335,a-.08,6.679,.125,5.64,.08)
    b('stone',W/2,D/2,.024,W-.06,D-.06,.043)
    const tw=v?W:2.51,td=v?2.48:2.76
    b('linen',tw/2,D-td/2,v?.76:.145,tw,td,v?1.45:.225)
    b('stone',tw/2,D-td/2,v?1.48:.266,tw-.27,td-.26,.076)
    b('glass',tw/2,D-td+.07,3.4,tw-.05,.055,6.38)
    r('zinc',[.09,D-td/2,2.6],[.09,D-td/2,6.52],.042)
    r('zinc',[.09,D-td/2,6.49],[.75,D-td/2,6.49],.044)
    r('steel',[.76,D-td/2,6.4],[.76,D-td/2,6.52],.278,16)
    b('oak',W-1.22,1.12,1.45,1.93,1.71,2.8)
    b('plaster',W-1.22,1.12,2.901,2,1.73,.23)
    ball('stone',W-1.22,1.11,2.997,.656,.48,.109)
    r('brass',[W-1.22,.466,2.97],[W-1.22,.466,3.72],.048)
    b('zinc',W-1.22,.266,4.891,1.86,.096,2.495)
    const p=v?3.36:1.56
    b('plaster',.32,p,1.32,.53,1.36,2.42)
    ball('plaster',1.23,p,.865,1.02,.683,.617)
    b('plaster',1.23,p,.43,1.19,.94,.86)
  }
  function post(x,y,h,H,width=.39,mat='oak',l=frame) {
    B(mat,x,y,h+H/2,width,width,H,l)
    for(const v of [h+.21,h+H-.21]){
      B('steel',x,y,v,width+.046,width+.05,.428,l)
      R('zinc',[x,y-width/2-.07,v],[x,y+width/2+.07,v],.053,l,8)
    }
  }
  function outpost(){
    wall(0,[[-7.78,3.02,5,3,'pane',2],[-.97,.031,6,6.96,'french',2],[6.92,3.02,5,3,'pane',2]],[[-4.89,3.13]],[-4.51,2.69])
    wall(1,[[-.42,3.02,5,3,'pane',2]])
    wall(2,[[8.54,5.48,2.36,1.57],[-.33,3.66,4.35,2.21,'pane',2]])
    wall(3,[[-3.11,3.22,3.01,2.8,'box']])
    const y=-12.7,high=H(y)
    deck(0,-9.5,z,24,7)
    // The two extra center piers carry the long outer deck edge.
    both(i=>R('concrete',[((i<0)?-4.6:3.89),y,0],[((i<0)?-4.6:3.89),y,z-.62],.49,base))
    B('cedar',0,y,z+high-.372,24.88,.391,.756,frame)
    for(const x of [-11.66,-4.6,3.89,11.66])post(x,y,z,high-.729,.458)
    B('cedar',-11.66,-9.38,z+9.13,.36,6.64,.47,frame)
    grate(-11.66,-9.41,z,6.16,8.94,-pi/2,'oak')
    stack(-9.76,-9.39,z,5.73,2.63,1.1,pi/2)
    B('linen',-9.76,-9.39,z+1.31,2.59,5.69,.48,detail)
    B('clay',-9.76,-10.55,z+1.597,2.675,1.85,.086,detail)
    run(-11.29,-9.826,7,(v,i)=>B(i%2?'linen':red,-9.76,v,z+1.647,2.68,.055,.02,detail))
    B('sage',-9.8,-7.49,z+1.829,2.061,1.07,.546,detail,.05)
    steps(-.97,-13,z,6.966)
    plant(-5.81,-11.61,z,1.43)
    plant(3.14,-11.69,z,1.15,detail,'stone')
    chair(5.24,-8.78,z,.486)
    chair(9.41,-8.78,z,-.516)
    table(7.34,-9.57,z,.91)
    bath(-11.6,-.12,5.16,5.72)
    worktop(-2.22,4.55,z,0,8.02)
    bed(8.1,2.08,z,0,5.03,'sage')
    rug(2.89,-.61,z,0,4.28,7.02)
    table(4.65,4.27,z,.81,1.88,inside)
    table(-7.69,-2.99,z,1.515,2.49,inside)
    chair(-10.42,-3.03,z,pi/2,'leather',inside)
    chair(-4.88,-3.03,z,-pi/2,'linen',inside)
    plant(10.71,-4.63,z,1.051,inside)
    return {az:30,el:17}
  }
  function cielo(){
    // East on the porch elevation, north at the bedroom end on the right.
    wall(0,[[-10.12,2.42,2.5,5,'sash'],[-4.88,.049,3.08,6.85,'entry'],[2.34,2.42,2.5,5,'sash']],[[-7.81,-1.81]],[-7.11,-2.64])
    wall(1,[[-4.36,2.42,2.5,5,'sash']])
    wall(2,[[1.916,3.655,2.5,2.5,'sash']])
    wall(3,[[.36,2.39,2.5,5,'sash']])
    deck(-4.96,-10.31,z,11.76,4.62)
    steps(-4.88,-12.62,z,5.38)
    stack(-9.035,-10.26,z,3.85,1.58,1.59,pi/2)
    plant(-.02,-11.46,z,1.21)
    const A=-12.28
    both(t=>{
      const u=-4.96+t*5.33
      post(u,A,z,8.59)
      E('cedar',[u,-8.04,z+9.28],[u,A-.48,z+8.62],.23,.48,roof)
    })
    B('cedar',-4.96,A,z+8.27,11.71,.31,.64,roof)
    run(-10.83,.91,18,u=>E('oak',[u,-8.04,z+9.62],[u,A-.48,z+8.96],.179,.355,roof))
    grate(-10.29,-10.27,z+.36,3.855,8.495,-pi/2)
    // The north bedroom contains a queen bed against the long back wall.
    B('plaster',5.956,2.47,z+4.01,.238,10.475,8.02,inside)
    B('oak',5.956,2.47,z+8.06,.265,10.475,.08,inside)
    B('plaster',5.956,-7.006,z+4.01,.238,1.25,8.02,inside)
    B('cedar',7.324,-6.31,z+3.38,2.72,.143,6.76,inside)
    bath(.678,-1.88,5.12,9.49,true)
    bed(12.978,4.10,z,0,5.01,'#7e8b87')
    table(9.366,6.438,z,.894,1.756,inside)
    rug(11.16,-2.47,z,pi/2,4.391,7.5)
    worktop(-1.941,6.55,z,0,5.126)
    worktop(-.489,3.02,z,-pi/2,4.84)
    table(2.007,-5.325,z,1.56,2.45,inside)
    both(i=>chair(2.007+2.458*i,-5.325,z,-pi/2*i,'leather',inside))
    rug(-9.082,.275,z,0,7.352,8.71)
    chair(-6.804,2.758,z,-.63,'sage',inside)
    table(-10.103,.02,z,1.23,1.47,inside)
    const {b}=local(-13.776,.251,z,pi/2,inside)
    b('walnut',0,0,.467,6.76,2.74,.589)
    b('linen',0,.967,1.889,6.72,.569,2.136)
    both(i=>{b('linen',i*3.132,0,1.47,.488,2.64,1.565);b('clay',i*2.27,.495,1.882,1.08,.526,1.078,i*.15)})
    run(-1.88,1.88,3,u=>b('linen',u,-.246,1.049,1.829,2.05,.567))
    plant(-14.141,-5.88,z,1.24,inside)
    return {az:34,el:19}
  }
  if(!solar) {slab();canopy()}
  if(out)return outpost()
  if(vista)return cielo()
  // Steel angle and rod brackets hold the awning clear of the entrance.
  function awning(x,h,width,depth,slope=.185,wooden=false) {
    const G=local(x,-Y,z+h,0,roof),{b,e,r}=G
    const span=depth/Math.cos(slope),drop=depth*Math.tan(slope)
    if(!wooden)b(cap,0,-depth/2,-drop/2,width,span,.108,0,0,slope)
    run(-width/2+.15,width/2-.15,Math.ceil(width/(wooden?.329:1)),u=>
      b(wooden?'oak':cap,u,-depth/2,-drop/2+(wooden?0:.084),wooden?.174:.05,span,wooden?.223:.072,0,0,slope))
    both(i=>{
      const u=i*(width/2-.48)
      e(steel,[u,0,-.167],[u,-depth-.06,-drop-.167],.116,.226)
      b(steel,u,-.1,.25,.185,.183,1.166)
      r(steel,[u,-.069,.817],[u,-depth+.12,-drop-.098],.044)
      b('zinc',u,-.207,.782,.217,.088,.147)
    })
    b(steel,0,-depth,-drop-.095,width,.115,.238)
    b(steel,0,-.121,-.18,width,.157,.22)
  }
  function mojave(){
    wall(0,[[-1.64,.055,3.07,6.91,'door'],[-1.64,7.247,3.07,1.415],[1.921,1.49,2.62,5.505,'box']],[[-3.802,.392]],[.277])
    wall(1,[[.522,3.064,4.792,3.52,'box',2]])
    wall(2,[[-1.947,5.42,2.416,1.45,'pane']])
    wall(3,[[.409,5.267,4.24,1.571,'pane',2]])
    deck(-.046,-5.35,z,7.845,2.7,'cedar')
    steps(-1.64,-6.7,z,3.77)
    plant(2.786,-5.477,z,.967)
    // Propped-open sun shutter doubles as a breakfast bar over the view.
    const {b,e,r}=local(X,.522,z,pi/2,detail)
    b('cedar',0,-1.411,6.185,5.131,2.788,.105,0,0,.258)
    run(-2.45,2.45,15,u=>b('oak',u,-1.411,6.103,.266,2.788,.065,0,0,.258))
    both(t=>{
      e(steel,[2.34*t,-.23,4.069],[2.34*t,-2.58,5.748],.095,.095)
      r(steel,[t*2.515,-.159,3.041],[t*2.515,-.159,6.602],.081)
      b('brass',t*2.515,-.164,4.088,.127,.24,.2)
      e('walnut',[t*1.933,-.134,1.715],[t*1.933,-1.46,2.818],.134)
    })
    b('oak',0,-.943,2.888,5.496,1.629,.15)
    b(steel,0,-1.725,2.84,5.58,.088,.13)
    deck(5.92,.505,.794,3.84,5.655,'cedar')
    run(-.86,1.876,2,y=>{stack(6.406,y,.794,1.356,1.34,2.451,pi/2,'cedar')})
    plant(4.66,2.59,z+2.971,.406)
    // Single daybed and a compact drafting ledge.
    bed(.017,2.023,z,pi/2,2.963,'#8b9b92')
    worktop(2.558,-1.559,z,-pi/2,3.649,false)
    stack(.568,-1.59,z,1.485,1.283,1.623,0,'cedar',inside)
    rug(-1.534,-1.391,z,0,2.817,3.416)
    return {az:43,el:18}
  }
  function campfire(){
    wall(0,[[-3.101,.044,3.045,6.859,'entry'],[2.34,3.601,2.052,2.052,'box'],[4.908,3.601,2.052,2.052,'box']],[[-5.181,-1.02]],[-5.687,-.565])
    wall(1,[[.447,3.216,3.089,2.055,'box']])
    wall(2,[[3.832,4.88,4.29,1.583,'pane',2]])
    wall(3,[[.011,3.145,2.671,2.31,'box']])
    awning(-2.917,8.247,6.018,3.198,.188)
    deck(-3.267,-7.353,z,6.916,2.706)
    steps(-3.095,-8.706,z,3.985)
    plant(-5.889,-7.524,z,1.01,detail,'stone')
    // Cantilevered timber cook shelf and adjustable slatted shades.
    const {b,r,e}=local(3.615,-6,z,0,detail)
    b('cedar',0,-1.059,3.019,6.503,1.976,.144)
    run(-2.895,2.895,3,u=>{
      e(steel,[u,-.154,1.611],[u,-1.786,2.913],.113)
      b(steel,u,-.923,2.86,.163,1.816,.153)
    })
    both(i=>{
      const u=i*1.285
      b('walnut',u,-1.053,5.832,2.325,2.15,.114,0,0,.319)
      run(-.994,.994,8,t=>b('oak',u+t,-1.029,5.905,.184,2.149,.055,0,0,.319))
      both(t=>r('steel',[u+t*1.042,-.186,4.32],[u+t*1.042,-1.911,5.469],.048))
    })
    b('sage',-1.238,-1.164,3.257,2.365,1.359,.31)
    b('sage',-1.238,-.524,3.973,2.376,.102,1.417,0,0,-.164)
    both(t=>{r('steel',[-1.238+.551*t,-1.149,3.422],[-1.238+.551*t,-1.149,3.482],.366,16)
      r('steel',[-1.238+.568*t,-1.924,3.26],[-1.238+.568*t,-1.815,3.26],.086,12)})
    r('zinc',[-.694,-1.149,3.48],[-.694,-1.149,4.02],.349,16)
    r('steel',[-.694,-1.149,4.02],[-.694,-1.149,4.054],.392,16)
    r('steel',[-.694,-1.149,4.05],[-.694,-1.149,4.17],.07,10)
    plant(6.019,-7.11,z+3.094,.606)
    // An exterior storage seat with a timber screen wraps the hot end.
    deck(9.397,.546,.716,2.794,8.328)
    stack(9.334,.357,.716,6.929,1.848,1.478,-pi/2)
    grate(9.399,4.462,.71,2.576,5.431,pi,'oak')
    both(i=>post(9.399+i*1.183,4.47,.716,5.476,.184,'oak'))
    bed(4.864,2.06,z,0,4.722,'#56666c')
    worktop(-3.418,4.541,z,0,7.703,false)
    rug(.07,.02,z,0,3.348,7.234)
    chair(-5.464,.407,z,1.535,'sage',inside)
    table(-3.161,.817,z,.771,1.629,inside)
    stack(4.735,-3.859,z,5.534,1.651,1.68,0,'oak',inside)
    return {az:28,el:20}
  }
  function dryShop(){
    wall(0,[[-3.473,2.718,5.493,3.972,'pane',3],[3.735,.034,3.37,6.956,'door']],[[1.36,6.144]],[.805,6.478])
    wall(1,[[-1.052,3.169,4.246,3.531,'awning',2]])
    wall(2,[[.934,4.587,5.32,1.946,'pane',2]])
    wall(3,[[3.561,2.798,2.353,3.544,'sash']])
    awning(3.754,8.173,5.666,3.422,.158)
    awning(-3.469,7.26,6.946,2.011,.201,true)
    deck(3.95,-7.346,z,6.971,2.698)
    steps(3.799,-8.701,z,4.402)
    plant(6.601,-7.521,z,1.124)
    // Lumber rack with offcuts and stout brackets. A pivoting batten shutter shades the bench.
    const G=local(8,3.538,z,pi/2,detail)
    G.b('cedar',0,-.209,3.827,3.924,.112,5.966)
    run(-1.851,1.851,15,u=>G.b('oak',u,-.302,3.824,.163,.101,5.968))
    ;[.565,2.378].forEach((h,j)=>{
      both(t=>{G.b(steel,t*1.468,-.844,h,.127,1.46,.134)
        G.e(steel,[t*1.468,-.184,h-.531],[t*1.468,-1.524,h-.025],.091)
        G.b(steel,t*1.468,-1.549,h+.316,.129,.131,.709)})
      for(let i=0;i<5-j;i++)G.b(choices(['pine','cedar','oak'],i),0,-.867,h+.144+i*.142,4.347-i*.172,1.071,.124)
    })
    both(i=>B('steel',8.21,.954,z+5.015+i*2.297,.138,9.179,.089,detail))
    stack(-3.664,-7.199,.001,6.94,1.774,2.922,0)
    plant(-6.294,-7.289,2.924,.677,detail,'stone')
    run(-4.944,-4.059,3,(u,i)=>B(i%2?'oak':'pine',u,-7.16,2.998,.34,1.29,.142,detail,.096*i))
    // Bunks at one end with ladder and rails. Shared worktop looks out the front.
    bed(-5.801,2.044,z,0,3.071,'sage')
    bed(-5.801,2.044,z+3.553,0,3.071,'linen')
    both(i=>both(j=>B('oak',-5.801+i*1.47,2.044+j*3.212,z+3.137,.154,.154,6.274,inside)))
    B('oak',-4.316,2.994,z+6.08,.167,4.997,.279,inside)
    both(i=>E('pine',[-3.669,-.298+i*.634,z],[-4.277,-.298+i*.634,z+5.778],.128,.133,inside))
    run(.685,5.248,7,h=>B('oak',-3.665-.106*h,-.298,z+h,.177,1.27,.118,inside))
    worktop(-3.219,-4.54,z,pi,7.455,false)
    stack(-2.721,-2.65,z,1.403,1.25,1.631,0,'oak',inside)
    rug(2.867,.363,z,pi/2,4.486,6.506)
    chair(5.467,2.741,z,-.652,'leather',inside)
    table(3.339,.775,z,1.085,1.567,inside)
    worktop(1.216,4.57,z,0,5.627,false)
    return {az:27,el:18}
  }
  if(pod)return mojave()
  if(camp)return campfire()
  if(shop)return dryShop()
  function highHouse(){
    wall(0,[[-4.374,2.236,3.896,4.09,'sash',2],[2.541,.033,3.32,6.972,'entry']],[[.21,5.4]],[-.309,5.876],shell,0,true)
    wall(1,[[-1.58,1.865,4.113,4.589,'box',2]],[],[],shell,0,true)
    wall(2,[[4.227,4.853,3.673,2.219,'pane',2]],[],[],shell,0,true)
    wall(3,[[.614,3.357,4.144,2.933,'pane',2]],[],[],shell,0,true)
    wall(0,[[-4.375,2.318,3.894,4.091,'sash',2],[2.586,.05,4.356,6.936,'french',2]],[[.21,5.4]],[],upper,mid)
    wall(1,[[-.451,2.068,4.238,4.823,'box',2],[.01,8.652,1.962,1.092]],[],[],upper,mid)
    wall(2,[[-3.964,1.918,3.707,4.664,'pane',2]],[],[],upper,mid)
    wall(3,[[.567,2.253,3.876,4.631,'pane',2]],[],[],upper,mid)
    const u=2.568,W=6.61,D=3.385,h=z+mid
    deck(u,-Y-D/2,z,W,D)
    steps(u,-Y-D,z,4.419)
    both(i=>{
      const a=u+i*(W/2-.258)
      post(a,-Y-D+.188,z,mid-.584,.346)
      E('oak',[a,-Y-D+.188,z+mid-2.166],[a,-Y-1.629,z+mid-.593],.251,.246,frame)
      B('steel',a,-Y-D+.188,z+mid-1.001,.371,.371,.372,frame)
    })
    B('cedar',u,-Y-D+.188,h-.473,W+.304,.33,.525,frame)
    // A short gallery shelters the front step and serves the upstairs bedroom.
    run(u-W/2,u+W/2,8,a=>B('oak',a,-Y-D/2,h-.265,.15,D+.098,.275,upper))
    run(-Y-D+.168,-Y-.211,9,v=>B('cedar',u,v,h-.06,W+.232,.335,.119,upper))
    run(u-W/2,u+W/2,20,a=>B('steel',a,-Y-D+.083,h+1.599,.065,.065,3.198,upper))
    B('oak',u,-Y-D+.083,h+3.198,W+.175,.173,.143,upper)
    B('steel',u,-Y-D+.083,h+.248,W+.095,.103,.105,upper)
    both(i=>{
      run(-Y-D+.198,-Y-.158,10,v=>B('steel',u+i*W/2,v,h+1.599,.08,.08,3.198,upper))
      B('oak',u+i*W/2,-Y-D/2,h+3.198,.173,D,.143,upper)
      B('steel',u+i*W/2,-Y-D/2,h+.248,.093,D,.115,upper)
    })
    plant(4.912,-8.493,h,.899,upper,'stone')
    plant(-.016,-8.395,z,1.109)
    stack(-4.448,-7.106,.004,4.916,1.779,1.587,0,'cedar')
    // Upper floor is trimmed around the full stair aperture, leaving an open landing.
    const exit=4.367
    B('oak',0,-1.717,h-.236,15.398,7.967,.472,upper)
    B('oak',(exit+7.705)/2,3.965,h-.236,7.705-exit,3.404,.472,upper)
    run(-7.012,7.113,12,a=>B('pine',a,-1.717,h-.543,.136,7.967,.344,upper))
    B('walnut',-1.613,2.266,h-.363,11.993,.173,.729,upper)
    B('walnut',exit,3.949,h-.363,.157,3.388,.729,upper)
    const N=14,start=-6.66,g=(exit-start)/N,dz=mid/N
    for(let i=0;i<N;i++){
      const x=start+(i+.5)*g,top=z+(i+1)*dz,L=i>6?upper:inside
      B('pine',x,3.967,top-.088,g+.053,3.029,.176,L)
      B('steel',x,2.516,top+1.374,.053,.053,2.764,L)
    }
    for(let i=0;i<2;i++){
      const a=start+(exit-start)*i*.5,l=z+i*mid*.5,L=i?upper:inside
      both(t=>E('walnut',[a,3.967+t*1.286,l+.019],[a+(exit-start)/2,3.967+t*1.286,l+mid/2+.02],.167,.298,L))
      E('oak',[a,2.516,l+3.072],[a+(exit-start)/2,2.516,l+mid/2+3.072],.12,.116,L)
    }
    run(-7.522,exit,32,a=>B('steel',a,2.267,h+1.638,.058,.058,3.276,upper))
    B('oak',(-7.522+exit)/2,2.267,h+3.271,exit+7.522,.162,.139,upper)
    bed(-4.028,-2.016,h,-pi/2,4.88,'#778e89',upper)
    table(-6.496,.833,h,.766,1.693,upper)
    rug(.502,-1.578,h,0,2.783,5.752,upper)
    chair(5.736,-.086,h,-.683,'linen',upper)
    worktop(-6.529,-1.457,z,pi/2,7.21,false)
    stack(-4.457,-2.619,z,1.46,1.314,1.675,0,'oak',inside)
    rug(2.169,-1.779,z,pi/2,4.433,6.68)
    table(2.331,-.867,z,1.294,1.54,inside)
    chair(5.714,-.147,z,-1.257,'linen',inside)
    chair(-.928,-.601,z,1.295,'leather',inside)
    return {az:34,el:19}
  }
  function bicycle(x,y,h,a=0){
    const {r,b}=local(x,y,h,a,detail)
    both(i=>{
      const u=1.624*i,k=22
      for(let j=0;j<k;j++){
        const pt=(j,t=1.026)=>[u+t*c(tau*j/k),0,1.101+t*s(tau*j/k)]
        r('#292b2b',pt(j),pt(j+1),.077,7)
        if(j%2===0)r('zinc',[u,0,1.09],pt(j),.014,5)
      }
      r(steel,[u,-.205,1.101],[u,.205,1.101],.065)
    })
    const f=[-1.624,0,1.101],g=[-.413,0,.992],seat=[-.79,0,2.358],stem=[1.197,0,2.486],v=[1.624,0,1.101]
    for(const [start,end] of [[f,g],[f,seat],[g,seat],[seat,stem],[stem,g],[stem,v]])r('#cd6235',start,end,.055,7)
    r('steel',seat,[-.936,0,2.924],.047)
    r('steel',stem,[1.074,0,2.916],.044)
    r('steel',[1.074,-.759,2.916],[1.074,.759,2.916],.042)
    b('leather',-.892,0,2.93,.646,.266,.113)
    r('#3d4243',[-.413,-.119,.992],[-.413,.119,.992],.218,12)
    r('#3d4243',[-.46,-.326,.992],[-.46,-.56,0],.021)
  }
  function ramada(){
    const ang=pi/12,tilt=Math.tan(ang),len=17.416,half=len*c(ang)/2,dx=25.66
    const plane=y=>11.771+y*tilt
    const a=Math.atan(tilt)
    // Independent wheel strips leave the middle of each bay unpaved.
    both(i=>both(j=>B('concrete',i*5.98+j*2.484,-.362,.051,1.806,17.825,.112,base)))
    for(const u of [-11.789,0,11.789]){
      for(const t of [-1,1]){
        const v=t*7.687,H=plane(v)-.913
        R('concrete',[u,v,0],[u,v,.415],.668,base,18)
        B('steel',u,v,.498,.908,.938,.166,base)
        both(i=>both(j=>R('zinc',[u+i*.349,v+j*.357,.566],[u+i*.349,v+j*.357,.686],.063,base,6)))
        B('#854331',u,v,(H+.575)/2,.435,.435,H-.575,frame)
        B('#77382b',u,v,H-.35,.534,.529,.81,frame)
        B('steel',u,v,H+.011,.626,.732,.087,frame)
        for(const h of [H-.617,H-.229])R('zinc',[u-.301,v,h],[u+.301,v,h],.062,frame,8)
        E('rust',[u,v,H-2.133],[u,v-t*2.159,plane(v-t*2.159)-.886],.233,.218,frame)
        for(const k of [-1,1])if(Math.abs(u+k*2.44)<12)
          E('rust',[u,v,H-2.19],[u+k*2.44,v,H-.239],.195,.207,frame)
      }
      // Paired flanges and recessed web show on the exposed ends of each rafter.
      for(const offset of [-.886,-.272])B('rust',u,0,plane(0)+offset,.492,len,.078,frame,0,0,a)
      B('#763622',u,0,plane(0)-.579,.092,len,.62,frame,0,0,a)
    }
    both(t=>{
      const v=7.689*t
      B('rust',0,v,plane(v)-1.131,24.882,.249,.429,frame)
      B('#723322',0,v-.096,plane(v)-1.387,24.882,.269,.065,frame)
    })
    run(-half+.362,half-.362,11,v=>B('steel',0,v,plane(v)-.095,dx-.148,.151,.216,roof,0,0,a))
    const pw=dx/4,pd=len/5
    // Twenty framed modules, each with a silver bus grid over dark blue cells.
    for(let i=0;i<4;i++)for(let j=0;j<5;j++) {
      const u=(i-1.5)*pw,V=(j-2)*pd
      const piece=(m,x,v,h,w,d,t)=>B(m,u+x,(V+v)*c(a)-h*s(a),plane(0)+(V+v)*s(a)+h*c(a),w,d,t,roof,0,0,a)
      piece('solar',0,0,.086,pw-.066,pd-.079,.143)
      both(t=>{piece('zinc',t*(pw/2-.051),0,.088,.049,pd-.053,.187)
        piece('zinc',0,t*(pd/2-.048),.088,pw-.059,.047,.186)})
      for(let n=1;n<12;n++)piece(n===6?'#94a1ad':'#627887',pw*(n/12-.5),0,.164,n===6?.035:.012,pd-.139,.009)
      for(let n=1;n<6;n++)piece('#647c8c',0,pd*(n/6-.5),.164,pw-.156,.014,.007)
    }
    // Screened utility strip with one service cabinet, shaded workbench and bicycle.
    grate(-6.004,7.694,.573,11.206,7.289,0,'oak',shell)
    B('steel',-8.184,7.314,4.155,2.566,.71,3.49,shell)
    B('#c7ccc5',-8.184,6.906,4.155,2.494,.18,3.41,shell)
    B('#273332',-8.184,6.797,4.74,1.391,.076,.495,shell)
    B('sage',-8.184,6.751,4.74,1.056,.048,.258,shell)
    run(-8.906,-7.455,4,u=>{R('steel',[u,7.159,2.725],[u,7.159,.12],.057,shell)
      R('steel',[u,7.159,5.602],[u,7.159,plane(7.16)-.16],.057,shell)})
    stack(-4.101,6.012,.001,4.93,1.792,3.067,0,'oak')
    bicycle(-4.573,4.371,.126,.1)
    // The right bay opens as a dining porch with a long trestle table.
    const {b,e}=local(5.857,.014,.112,pi/2,detail)
    run(-1.268,1.268,6,v=>b('cedar',0,v,2.715,8.225,.474,.164))
    both(t=>{
      both(k=>e('steel',[t*2.995,k*1.809,.013],[t*2.995,k*.692,2.627],.164,.157))
      b('steel',t*2.995,0,2.553,.206,2.953,.185)
      b('steel',t*2.995,0,1.345,.159,6.141,.186)
      both(k=>b('oak',0,t*2.572+k*.267,1.53,8.207,.504,.183))
    })
    plant(5.876,-.018,2.909,.627)
    return {az:35,el:31}
  }
  if(tower)return highHouse()
  if(solar)return ramada()
}
