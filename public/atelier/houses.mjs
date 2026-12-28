// Four furnished studies. Layout axes run along the 32-ft or 44-ft wall.
// All sections are in feet. The bill of materials describes the base shell.
// Loose furniture, screening, landscaping and finish options are illustrative.
export function build(slug,kit) {
  const {box:B,beam:E,rod:R,sphere:S,face:P}=kit
  const F='frame',D='detail',U='upper',I='inside',A='base',H='shell',T='roof'
  const pi=Math.PI, q=pi/2, {sin,cos}=Math
  const bronze='#40332d',bronze2='#71513e',black='steel',rust='rust',white='plaster'
  const dark='#3b4743',buff='#d5a67b',red='#9b4434', blue='#2e6365', green='#5a6a45'
  const wood=['oak','cedar','#a47048','oak','#be8a58','oak']
  const plank=i=>wood[Math.abs(i)%6]
  const run=(a,b,n,cb)=>{for(let i=0;i<=n;i++)cb(a+(b-a)*i/n,i)}
  const up=(m,x,y,z,h,r,l=D,r2=r,s=16)=>R(m,[x,y,z],[x,y,z+h],r,l,s,r2)
  const slat=(m,x,y,z,a,b,c,l,ang=0)=>B(m,x,y,z,a,b,c,l,ang)
  function at(x,y,z,t,l=I){
    const pt=(a,b,c)=>[x+a*cos(t)-b*sin(t),y+b*cos(t)+a*sin(t),z+c]
    const box=(m,a,b,c,w,d,h,ry=0,rx=0,rz=0)=>B(m,...pt(a,b,c),w,d,h,l,t+rz,ry,rx)
    const rod=(m,a,b,r,n=12,r2=r)=>R(m,pt(...a),pt(...b),r,l,n,r2)
    const beam=(m,a,b,w,h)=>E(m,pt(...a),pt(...b),w,h,l)
    const oval=(m,a,b,c,w,d,h)=>S(m,...pt(a,b,c),w,d,h,l)
    return {pt,box,rod,beam,oval}
  }
  // A wall is referenced to its outside face, with real voids and inset frames.
  // Opening = [center, width, sill, head, type, number of leaves].
  function wall(x,y,z,t,w,h,m,holes=[],l=H,rib=false,th=.52) {
    const {box,rod}=at(x,y,z,t,l)
    const inner=l===I||m===white
    const frame=inner?'walnut':m==='adobe'?bronze:black
    const skin=(a,b,c,d)=>{
      if(b-a<.005||d-c<.005)return
      box(m,(a+b)/2,th/2,(c+d)/2,b-a,th,d-c)
      if(!inner)box(white,(a+b)/2,th+.014,(c+d)/2,b-a,.029,d-c)
      if(rib)for(let i=Math.ceil((a+w/2)/.68)*.68-w/2+.24;i<b-.06;i+=.68){
        if(i>a+.06)box(m,i,-.026,(c+d)/2,.079,.065,d-c)
      }
    }
    let a=-w/2
    for(const [u,b,v,k,kind='window',n=kind==='pair'?2:1] of holes.sort((a,b)=>a[0]-b[0])) {
      const left=u-b/2,right=u+b/2
      skin(a,left,0,h); skin(left,right,0,v); skin(left,right,k,h)
      a=right
      if(kind==='gap')continue
      for(const side of [-1,1]){
        box(frame,u+side*(b/2-.055),th*.6,(k+v)/2,.11,th*.84,k-v)
      }
      box(frame,u,th*.6,k-.055,b,th*.84,.11)
      box(frame,u,th*.44,v+.047,b,th*1.14,.095)
      if(!inner){
        box(frame,u,-.082,k+.038,b+.23,.26,.075)
        if(v>0)box(frame,u,-.085,v-.038,b+.19,.26,.075)
      }
      if(kind==='open')continue
      if(kind==='solid'){
        const height=k-v-.18
        box('walnut',u,th*.5,(k+v)/2,b-.2,.12,height)
        run(-b/2+.22,b/2-.22,8,(delta,i)=>box(i%3?'cedar':'oak',u+delta,th*.5-.079,(k+v)/2,(b-.25)/9,.045,height))
        box('brass',u+b/2-.38,th*.5-.19,v+3,.075,.095,1.58)
        continue
      }
      const step=(b-.19)/n
      for(let j=0;j<n;j++){
        const xx=u+(j+.5-n/2)*step
        box('glass',xx,th*.52,(k+v)/2,step-.045,.047,k-v-.18)
        if(j<n-1)box(frame,xx+step/2,th*.53,(k+v)/2,.118,.25,k-v-.15)
        if(kind==='pair'){
          const handle=xx+(j%2?-1:1)*(step/2-.2)
          box(frame,xx,th*.5,v+.235,step,.19,.3)
          box('brass',handle,th*.51-.195,v+3,.06,.076,1.27)
          for(const dz of [-.55,.55])rod('brass',[handle,th*.5-.18,v+3+dz],[handle,th*.5,v+3+dz],.034)
        }
        if(kind==='window'&&k-v>3)box(frame,xx,th*.53,v+(k-v)*.61,step,.17,.085)
      }
    }
    skin(a,w/2,0,h)
  }
  function shaft(x,y,z,w,d,n,m,layer=A){
    // The smaller tower and wing each sit on two beams. Both haciendas have three.
    run(y-d/2+.77,y+d/2-.77,m-1,(yy)=>{
      B('walnut',x,yy,z-.76,w-.42,.41,.5,F)
      run(x-w/2+.77,x+w/2-.77,n-1,(xx)=>{
        up('concrete',xx,yy,-.08,.52,.66,layer,.66,20)
        B(black,xx,yy,.467,.58,.58,.09,F)
        B('walnut',xx,yy,(.51+z-1)/2,.45,.45,z-1.51,F)
      })
    })
    B('char',x,y,z-.36,w,d,.54,layer)
    B('#cab091',x,y,z-.046,w-.03,d-.03,.092,layer)
  }
  function boards(x,y,z,w,d,l=A,n=Math.ceil(d/.5)){
    B('walnut',x,y,z-.29,w-.12,d-.1,.3,l)
    for(let j=0;j<n;j++)B(plank(j),x,y-d/2+(j+.5)*d/n,z-.08,w,d/n-.017,.16,l)
  }
  function steps(x,y,z,w,d=3,n=Math.ceil(z/.56)){
    // y is the front wall. Slatted landing with two continuous stair carriages.
    boards(x,y-d/2,z,w,d)
    for(const a of [-1,1]){
      B('char',x+a*(w/2-.46),y-d+.34,(z-.3)/2,.29,.39,z-.3,A)
      E('char',[x+a*(w/2-.46),y-d,z-.27],[x+a*(w/2-.46),y-d-(n-1)*.97,.18],.19,.38,A)
    }
    for(let j=1;j<n;j++)B('oak',x,y-d-(j-.5)*.97,z-j*z/n-.092,w,.953,.183,A)
  }
  function fence(x,y,z,t,w,h=3.5,l=T){
    const {box}=at(x,y,z,t,l)
    box(black,0,0,h-.07,w+.09,.14,.14)
    run(-w/2,w/2,Math.ceil(w/5),a=>box(black,a,0,h/2,.125,.125,h))
    for(let i=1;i<=9;i++)box('#55554e',0,0,(h-.05)*i/10,w,.031,.031)
  }
  function lantern(x,y,z,t,l=H){
    const {box}=at(x,y,z,t,l)
    box(black,0,0,0,.33,.08,.79)
    box(black,0,-.17,.08,.35,.37,.6)
    box('light',0,-.18,-.245,.287,.257,.072)
  }
  function planter(x,y,z,r=.73,l=D,c='clay'){
    up(c,x,y,z,r*1.17,r*.69,l,r,18)
    up(c,x,y,z+r*1.05,r*.17,r*1.056,l,r*1.056,18)
    up('walnut',x,y,z+r*1.21,r*.026,r*.9,l)
    for(let i=0;i<13;i++){
      const theta=i*2.399, spread=r*(.35+i*.07),ht=r*(2.05-i*.084)
      R(['sage',green,'#788858'][i%3],[x,y,z+r*1.21],[x+spread*cos(theta),y+spread*sin(theta),z+r*1.21+ht],.165*r,l,6,.012)
    }
  }
  function rug(x,y,z,w,d,c,l=I){
    B(c,x,y,z+.02,w,d,.04,l)
    for(const s of [-1,1])for(const [i,offset] of [.18,.28,.53,.88].entries()){
      B(i===3?'walnut':'linen',x+s*(w/2-offset),y,z+.047,i===2?.15:.047,d-.05,.014,l)
    }
  }
  function sofa(x,y,z,t,w=6.55,c='linen',l=I){
    const {box}=at(x,y,z,t,l)
    box('walnut',0,0,.505,w,2.56,.47)
    for(let i of [-1,1]){
      for(let j of [-1,1])box('walnut',i*(w/2-.28),j, .17,.165,.165,.34)
      box('oak',i*(w/2-.11),0,1.01,.22,2.63,1.06)
      box('walnut',i*(w/2-.11),0,1.607,.27,2.75,.12)
      box(c,i*(w-.5)/4,-.18,.983,(w-.55)/2,2.27,.48)
      box(c,i*(w-.5)/4,.938,1.748,(w-.55)/2,.44,1.61,0,-.134)
    }
    box(red,-w/2+.886,.51,1.74,1.12,.37,1.16,-.15,-.245)
    if(w>4.5)box('sage',w/2-.993,.485,1.71,1.34,.39,1.05,.185,-.22)
  }
  function roundTable(x,y,z,r=1.42,h=1.28,l=I){
    up('walnut',x,y,z,.12,r*.46,l)
    up('walnut',x,y,z+.12,h-.26,r*.28,l,r*.17)
    up('oak',x,y,z+h-.14,.14,r,l,r,28)
    B(red,x-.22*r,y,z+h+.049,r*.75,r*.58,.09,l,.147)
    up('plaster',x+.38*r,y-.18*r,z+h,.28,.127,l)
  }
  function chair(x,y,z,t,l=I){
    const {box,beam}=at(x,y,z,t,l)
    for(const a of [-1,1]){
      beam('walnut',[a*.73,-.736,0],[a*.623,-.575,1.49],.107,.1)
      beam('walnut',[a*.73,.742,0],[a*.696,.82,2.85],.115,.107)
    }
    box('leather',0,0,1.449,1.58,1.46,.164)
    box('oak',0,.773,2.54,1.59,.159,.547,0,-.08)
  }
  function dining(x,y,z,w=5.6,l=I){
    B('oak',x,y,z+2.463,w,2.77,.2,l)
    for(const s of [-1,1]){
      B('walnut',x+s*(w/2-.66),y,z+1.175,.2,2.05,2.35,l)
      for(const a of [-1,1]){
        chair(x+a*w*.242,y+s*1.86,z,s===1?0:pi,l)
        up('linen',x+a*w*.242,y+s*.776,z+2.575,.05,.397,l)
      }
    }
    up('clay',x,y,z+2.56,.66,.23,l,.147)
  }
  function pendant(x,y,z,top,l=T,r=.72){
    up(black,x,y,z+.48,top-z-.48,.022,l)
    up('copper',x,y,z,.53,r,l,r*.27,20)
    up('light',x,y,z-.047,.05,r*.78,l)
  }
  function bed(x,y,z,t=0,l=I,width=5.21){
    const {box}=at(x,y,z,t,l)
    box('walnut',0,0,.52,width+.23,6.93,.69)
    box('oak',0,3.441,1.53,width+.31,.21,3.06)
    box('linen',0,-.01,1.138,width,6.61,.62)
    box('#e3d8c5',0,-.789,1.568,width+.05,5.2,.24)
    box('sage',0,-2.31,1.744,width+.11,1.51,.118)
    for(const s of [-1,1]){
      box(white,s*width*.244,2.497,1.656,width*.438,1.28,.431,0,.135)
      box('walnut',s*(width/2+.873),2.581,.925,1.37,1.39,1.85)
      box('brass',s*(width/2+.873),2.23,2.33,.047,.047,.99)
      box('linen',s*(width/2+.873),2.23,2.82,.536,.54,.54)
    }
  }
  function galley(x,y,z,t,w=10,l=I){
    const {box,rod}=at(x,y,z,t,l)
    const n=Math.floor(w/1.76)
    box('char',0,-1,1.481,w,1.989,2.936)
    for(let i=0;i<n;i++){
      const a=(i+.5)*w/n-w/2
      box('oak',a,-2.033,1.57,w/n-.043,.092,2.57)
      box('brass',a,-2.12,2.483,.53,.064,.056)
    }
    box('stone',0,-1.092,2.961,w+.055,2.21,.183)
    box('#718079',-w*.222,-1.159,3.066,1.96,1.358,.052)
    box(black,-w*.222,-1.159,3.1,1.73,1.16,.028)
    rod('brass',[-w*.222,-.277,3.051],[-w*.222,-.277,4.19],.05)
    rod('brass',[-w*.222,-.277,4.19],[-w*.222,-.954,4.19],.05)
    box(black,w*.211,-1.19,3.09,2.02,1.55,.075)
    for(const a of [-1,1])for(const b of [-1,1])rod('#405056',[w*.211+a*.485,-1.19+b*.394,3.128],[w*.211+a*.485,-1.19+b*.394,3.142],.298)
  }
  function bath(x,y,z,t,l=I){
    // 5 x 5 recessed wet-room. Local front at y=0.
    const {box,rod}=at(x,y,z,t,l)
    box('stone',0,2.54,.045,4.8,4.93,.09)
    box(dark,-1.12,3.822,.116,2.41,2.31,.065)
    box('glass',.144,3.875,3.36,.069,2.26,6.58)
    rod('brass',[-1.17,4.869,3.5],[-1.17,4.869,6.59],.047)
    box('brass',-1.17,4.54,6.55,.47,.86,.07)
    box(white,1.316,4.669,1.354,1.44,.455,2.53)
    box(white,1.316,3.686,.804,1.397,1.678,1.46)
    box('oak',1.579,1.244,1.626,1.55,1.987,2.56)
    box('stone',1.579,1.244,2.967,1.655,2.074,.18)
    rod(white,[1.453,1.244,3.053],[1.453,1.244,3.28],.49,18,.619)
    box('zinc',2.354,1.244,4.956,.061,1.997,2.65)
  }
  const isPueblo=slug==='bigbend-24x32-pueblo-hacienda'
  if(isPueblo||slug==='bigbend-24x32-hacienda'){
    const p=isPueblo,z=1.58,h=p?8.89:8.44,m=p?'adobe':'zinc',th=p?.77:.52
    shaft(0,0,z,32,24,7,3)
    const sides=24-2*th
    const w5=c=>[c,3,1.84,6.84],w2=c=>[c,2,4.48,6.48,'full',2],f6=c=>[c,6,0,6.8,'pair']
    wall(0,-12,z,0,32,h,m,p?[f6(-7.85),f6(7.85)]:[w5(-10.7),f6(-1.7),w5(9.25)],H,!p,th)
    wall(0,12,z,pi,32,h,m,[w5(8.27),w2(1.64),...(p?[]:[[-3.58,2.78,0,6.8,'solid']])],H,!p,th)
    wall(-16,0,z,-q,sides,h,m,[w2(2.14),...(p?[w5(7.9)]:[])],H,!p,th)
    wall(16,0,z,q,sides,h,m,[w5(6.27),...(p?[w5(-6.97)]:[])],H,!p,th)
    // Two bedrooms flanking bath and utility. A wide wall of cabinetry faces the table.
    wall(0,.89,z,0,32-2*th,h,white,[[-6.94,2.86,0,6.84,'open'],[-1.18,2.86,0,6.84,'solid'],[3.57,2.8,0,6.84,'open'],[7.08,2.86,0,6.84,'open']],I,false,.31)
    for(const x of [-5.15,1.75,5.15])B(white,x,6.05,z+h/2,.31,10.3,h,I)
    bed(-10.5,7.41,z); bed(10.53,7.41,z)
    for(const a of [-1,1]){
      rug(a*10.52,2.68,z,7.53,2.14,a===1?red:blue)
      B('oak',a*13.06,2.14,z+3.26,4.02,1.83,6.52,I)
      for(const off of [-.12,.12]) B('brass',a*13.06+off,3.09,z+3.12,.05,.086,.98,I)
    }
    bath(-1.75,6.035,z,0)
    B('oak',-.15,3.603,z+1.441,3.36,1.8,2.88,I)
    B('stone',-.15,3.603,z+2.964,3.46,1.88,.187,I)
    galley(-15.14,-3.79,z,q,8.12)
    B('#535049',-14.019,-9.09,z+3.136,2.39,2.37,6.272,I)
    dining(-6.605,-4.549,z,5.83)
    pendant(-6.605,-4.549,z+5.66,z+h)
    rug(8.49,-5.236,z,8.2,6.11,p?blue:red)
    sofa(7.88,-1.103,z,0,7.21)
    sofa(4.331,-5.64,z,q,3.09,'leather')
    roundTable(8.14,-5.154,z+.055)
    B('walnut',14.111,-4.303,z+.94,1.68,7.431,1.88,I)
    B('stone',14.111,-4.303,z+1.954,1.72,7.51,.155,I)
    planter(13.893,-1.582,z+2.03,.41,I)
    // Wall hanging behind the sofa.
    B('walnut',10.49,.795,z+4.639,4.018,.115,2.793,I)
    B('linen',10.49,.722,z+4.639,3.78,.047,2.57,I)
    B('clay',10.49,.68,z+4.378,3.47,.036,.551,I)
    R(red,[11.13,.673,z+5.117],[11.13,.634,z+5.117],.382,I,25)
    if(p){
      // Recessed low-pitch roof, parapets with returns, canales, cedar vigas.
      for(const a of [-1,1]){
        B('adobe',0,a*(12-th/2),z+10.146,32,th,2.512,T)
        B('adobe',a*(16-th/2),0,z+10.146,th,sides,2.512,T)
        B('#977e67',0,a*(12-th/2),z+11.449,32.133,th+.13,.102,T)
        B('#977e67',a*(16-th/2),0,z+11.449,th+.13,sides-.12,.102,T)
        const half=sides/2+.053
        E('zinc',[0,0,z+10.765],[0,a*half,z+9.352],30.53,.288,T)
        run(-14.95,14.95,24,x=>E('zinc',[x,0,z+10.963],[x,a*half,z+9.55],.072,.12,T))
        B('walnut',a*11.62,12.05,z+9.665,1.019,.22,.57,T)
        B(rust,a*11.62,12.886,z+9.377,1.015,1.879,.087,T)
        for(const j of [-1,1])B(rust,a*11.62+j*.46,12.886,z+9.571,.093,1.883,.34,T)
        lantern(a*4.14,-12,z+5.61,0)
      }
      B('pine',0,-5.21,z+8.84,30.45,12.02,.168,T)
      boards(0,-15,z,24,6)
      steps(0,-18,z,6.75,.83)
      for(const a of [-11.65,-3.885,3.885,11.65]){
        up('concrete',a,-17.52,0,z-.44,.499,A)
        B('cedar',a,-17.52,z+3.827,.433,.52,7.65,F)
        B(bronze,a,-17.52,z+.24,.559,.61,.48,F)
        for(let k=0;k<3;k++)B('cedar',a,-17.52,z+7.195+k*.184,1.07+k*.601,.456,.204,F)
        for(const b of [-1,1])R(bronze,[a+b*.292,-17.778,z+7.397],[a+b*.292,-17.821,z+7.397],.051,F,9)
      }
      B('cedar',0,-17.52,z+7.836,25.02,.469,.437,T)
      run(-11.61,11.61,12,(x,i)=>{
        B(plank(i),x,-8.916,z+8.264,.343,20.04,.441,T)
        B('walnut',x,-18.949,z+8.264,.344,.042,.445,T)
      })
      run(-18.55,-12.277,11,(y,i)=>B(plank(2*i),0,y,z+8.548,24.501,.425,.136,T))
      sofa(-7.38,-16.335,z,pi,6.358,'linen',D)
      roundTable(-7.73,-13.79,z,1,1.27,D)
      planter(-10.894,-14.64,z,.705)
      dining(7.568,-14.81,z,5.429,D)
      // Low returns frame a built-in banco and pair of agaves.
      B('adobe',13.686,-12.985,.867,4.535,2.026,1.734,D)
      B('adobe',15.329,-14.91,1.201,1.301,5.841,2.402,D)
      B('oak',13.052,-13.063,1.828,3.253,1.919,.192,D)
      planter(14.249,-15.842,0,.79);planter(12.923,-15.264,0,.545,D,'stone')
      planter(-13.658,-13.454,0,1.039)
      for(const a of [-8,8]){
        for(const b of [-1,1])B('cedar',b*16.507,a,z+7.446,1.118,4.488,.151,H)
        run(-1.97,1.97,3,k=>B('walnut',16.458,a+k,z+7.286,.937,.118,.215,H))
      }
      return {az:27,el:18}
    }
    // Galvalume variant. Pad reveals with cedar and carry every rafter out under the free eave.
    for(const a of [-1,1]){
      const x=a*16
      for(const y of [-11.925,11.925])B(black,x,y,z+4.187,.14,.184,8.594,H)
      P('zinc',[[x,-11.98,z+h],[x,11.98,z+h],[x,0,z+10.49]],T)
      run(-11.74,11.74,35,y=>B('zinc',x+a*.028,y,z+h+(2.04-Math.abs(y)/6)/2,.067,.082,2.04-Math.abs(y)/6,T))
      E('cedar',[0,0,z+10.513],[0,15.48*a,z+7.933],35.91,.173,T)
      E('zinc',[0,0,z+10.67],[0,a*15.55,z+8.078],36,.165,T)
      run(-17.989,17.989,32,x=>E('zinc',[x,0,z+10.795],[x,15.55*a,z+8.203],.077,.125,T))
      run(-17.558,17.558,18,x=>E('oak',[x,0,z+10.186],[x,15.4*a,z+7.621],.17,.531,T))
      B('roof',0,15.486*a,z+7.79,36.095,.166,.714,T)
      B('zinc',0,15.645*a,z+7.71,36.119,.231,.32,T)
      for(const b of [-1,1])E('roof',[b*17.987,0,z+10.364],[b*17.987,15.53*a,z+7.776],.165,.83,T)
      const xx=a*16.96
      R('zinc',[xx,a*15.65,z+7.709],[xx,a*12.308,z+6.256],.135,T)
      up('zinc',xx,a*12.308,.344,z+5.911,.135,H)
      B('walnut',xx,a*12.289,z+5.746,2.109,.126,.124,H)
    }
    B('zinc',0,0,z+10.895,36.27,.616,.194,T)
    for(const x of [-5.575,2.193])lantern(x,-12.091,z+5.591,0)
    for(const a of [-9.972,6.17]){
      const x=a<0?-10.7:9.25
      for(const side of [-1,1])for(let j=0;j<6;j++){
        B(plank(j),x+side*(1.73+j*.246),-12.109,z+4.359,.178,.19,5.271,H)
      }
    }
    steps(-1.7,-12,z,10.449,3.252)
    boards(3.58,13.54,z,3.791,3.07)
    for(const i of [-1,1])B('walnut',3.58+i*1.489,14.64,.608,.264,.264,1.216,A)
    for(let i=1;i<=2;i++)B('oak',3.58,14.59+i,z-i*z/3-.091,3.791,.983,.182,A)
    for(const i of [-1,1])E('walnut',[3.58+i*1.489,14.743,z-.349],[3.58+i*1.489,16.85,.18],.184,.38,A)
    // Shaded, slatted east-side reading nook, and a small wood stove.
    boards(18.384,-4.934,.482,4.76,11.011)
    run(-9.995,-2.925,27,(y,i)=>B(plank(i),16.21,y,z+3.49,.286,.143,7.725,H))
    sofa(18.009,-5.439,.482,-q,5.928,'linen',D)
    planter(18.537,-9.516,.482,.757)
    up('char',12.542,-8.527,z,2.888,.791,I)
    up(black,12.542,-8.527,z+2.888,5.302,.236,I)
    up(black,12.542,-8.527,z+8.19,3.452,.236,T)
    up('roof',12.542,-8.527,z+9.27,.362,.474,T,.279)
    up(black,12.542,-8.527,z+11.62,.163,.391,T)
    planter(-7.973,-13.563,0,.827);planter(4.637,-13.376,0,.952,D,'stone')
    return {az:34,el:17}
  }
  if(slug==='terlingua-courtyard-tower'){
    const z=1.64,h=8.64,L=z+9.52,wallMetal='#7b807c'
    const w5=c=>[c,3,1.78,6.78],f6=c=>[c,6,0,6.78,'pair']
    shaft(0,10,z,28,12,6,2)
    shaft(-8,-4,z,12,16,2,4)
    wall(0,4,z,0,28,h,wallMetal,[[-8.948,2.91,0,7.309,'open'],f6(5.19)],H,true)
    wall(0,16,z,pi,28,h,wallMetal,[w5(1.05)],H,true)
    wall(14,10,z,q,10.96,h,wallMetal,[w5(-1.55)],H,true)
    wall(-14,10,z,-q,10.96,h,wallMetal,[],H,true)
    wall(-8,-12,z,0,12,h,wallMetal,[w5(.935)],H,true)
    wall(-14,-3.74,z,-q,15.48,h,wallMetal,[],H,true)
    wall(-2,-3.74,z,q,15.48,h,wallMetal,[w5(-2.73),[4.899,2,4.653,6.653,'full',2]],H,true)
    wall(-7.238,1.16,z,-q,5.71,h,white,[[1.149,2.708,0,6.855,'solid']],I,false,.265)
    B(white,-4.755,-1.695,z+h/2,4.298,.319,h,I)
    bath(-4.822,-1.494,z,0)
    bed(-6.865,-7.976,z,pi,I,4.593)
    rug(-6.782,-3.224,z,6.91,2.086,red)
    // Stair leaves a full-width landing beside the tower's terrace doors.
    const count=16,rise=(L-z)/count,runY=.743
    for(let i=0;i<count;i++){
      const y=-10.893+runY*i
      B('oak',-11.864,y,z+rise*(i+1)-.081,3.023,runY+.025,.163,I)
      B('walnut',-11.864,y-runY/2+.06,z+rise*(i+.41),2.998,.119,rise-.096,I)
      if(i%3===0)B(black,-10.4,y,z+rise*(i+1)+1.478,.102,.096,2.956,I)
    }
    for(const x of [-13.256,-10.506])E('walnut',[x,-11.14,z+.095],[x,.704,L-.23],.157,.529,I)
    E('walnut',[-10.4,-10.893,z+rise+2.977],[-10.4,.253,L+2.977],.163,.164,I)
    B('pine',-6.161,-4,L-.432,8.322,16,.864,U)
    B('pine',-12.161,2.32,L-.432,3.678,3.36,.864,U)
    B('walnut',-8,-11.969,L-.42,12,.181,.889,U)
    B('walnut',-13.963,-4,L-.42,.181,15.86,.889,U)
    B('walnut',-2.037,-4,L-.42,.181,15.86,.889,U)
    wall(-8,-12,L,0,12,8.236,'zinc',[w5(.44),w5(4.039)],U,true)
    wall(-14,-4,L,-q,14.96,8.236,'zinc',[],U,true)
    wall(-2,-4,L,q,14.96,9.736,'zinc',[w5(-4.919),[5.193,2,4.653,6.653,'full',2]],U,true)
    wall(-8,4,L,pi,12,8.236,'zinc',[f6(1.823)],U,true)
    wall(-7.238,.917,L,-q,5.19,8.506,white,[[.83,2.68,0,6.817,'solid']],U,false,.259)
    B(white,-4.755,-1.695,L+4.247,4.298,.319,8.494,U)
    bath(-4.822,-1.554,L,0,U)
    bed(-6.653,-7.785,L,pi,U,4.785)
    rug(-6.57,-3.383,L,6.896,2.16,blue,U)
    fence(-10.268,-5.719,L,q,12.517,3.388,U)
    // Thin mono-pitch lid, raised over the sunrise windows.
    for(const a of [-1,1]){
      const y=-4+a*8
      P('zinc',[[-14,y,L+8.236],[-2,y,L+8.236],[-2,y,L+9.736]],T)
      run(-13.751,-2.153,17,x=>B('zinc',x,y+a*.038,L+8.236+(x+14)/16,.069,.077,(x+14)/8,T))
    }
    const roof=(y,off,w,h,m)=>E(m,[-16,y,L+7.986+off],[0,y,L+9.986+off],w,h,T)
    roof(-4,.213,18.18,.377,'cedar')
    roof(-4,.47,18.213,.155,'zinc')
    run(-13,5,17,y=>roof(y,.616,.081,.145,'zinc'))
    run(-12.78,4.78,9,y=>roof(y,-.239,.161,.529,'oak'))
    for(const y of [-13.139,5.139])roof(y,.085,.155,.931,'roof')
    for(const a of [-1,1])B('roof',-8+a*8,-4,L+9.057+a,.156,18.337,.938,T)
    // Roof terrace on the long wing. Pull rail back from the two ends.
    B('roof',0,10,L-.473,28.16,12.18,.923,T)
    boards(0,10,L+.039,24,11.914,T,25)
    fence(0,15.87,L,0,24)
    fence(5.023,4.099,L,0,13.928)
    for(const x of [-12,12])fence(x,10,L,q,11.771)
    sofa(7.21,13.739,L+.04,0,7.29,'linen',T)
    sofa(9.538,8.612,L+.04,-q,3.43,'leather',T)
    roundTable(6.451,9.665,L+.04,1.68,1.164,T)
    planter(10.788,5.919,L+.04,.63,T)
    planter(-10.579,14.421,L+.04,.937,T,'stone')
    dining(-2.038,10.614,L+.04,5.87,T)
    // Ground level gallery kitchen and west daybed.
    galley(-3.214,15.404,z,0,10.148)
    B(black,-9.417,14.157,z+3.143,2.248,2.401,6.286,I)
    dining(-2.218,8.602,z,5.896)
    pendant(-2.218,8.602,z+5.364,z+h)
    rug(8.532,9.657,z,7.062,6.299,red)
    sofa(8.195,13.803,z,0,7.573)
    sofa(11.606,8.696,z,-q,3.108,'leather')
    roundTable(8.191,9.787,z+.042)
    for(const x of [1.536,8.865])lantern(x,3.937,z+5.424,0)
    // Garden protected from wind with a ribbed metal wall and recessed cedar gate.
    function wind(x,y,t,w){
      const {box}=at(x,y,0,t,D)
      box('#807d70',0,0,3,w,.132,5.86)
      run(-w/2,w/2,Math.ceil(w/4),u=>box('walnut',u,0,3.085,.262,.281,6.17))
      run(-w/2+.227,w/2-.227,Math.ceil(w/.647),u=>box('#888579',u,-.077,3,.062,.066,5.872))
      box('cedar',0,0,6.06,w+.33,.32,.139)
    }
    wind(-2,-14,-q,4); wind(.786,-16,0,5.573);wind(10.977,-16,0,6.03);wind(14,-6,q,20)
    const door=at(3.683,-15.945,.145,1.07,D)
    door.box(black,2.074,0,2.859,4.148,.189,5.718)
    run(.178,3.969,11,(x,i)=>door.box(plank(i),x,-.145,2.859,.318,.148,5.68))
    door.box('brass',3.731,-.28,2.683,.091,.082,1.62)
    B('stone',5.965,-5.985,.083,15.797,19.711,.166,D)
    for(let i=0;i<6;i++)B('#baad97',5.383,-17.274+i*3.081,.189,3.866,2.944,.102,D)
    steps(5.17,4,z,8.37,2.541,3)
    dining(9.522,-6.153,.176,5.215,D)
    // Cedar loggia over the courtyard table, beams carrying narrow individual laths.
    for(const x of [7.34,12.896]){
      for(const y of [-10.135,-2.04]){
        B('cedar',x,y,4.152,.362,.362,7.964,D)
        B(black,x,y,.456,.436,.436,.585,D)
      }
      B('cedar',x,-6.092,8.292,.301,9.219,.458,T)
    }
    run(-10.539,-1.519,16,(y,i)=>B(plank(i),10.117,y,8.65,6.689,.279,.299,T))
    planter(.389,-10.387,.176,.924);planter(-.289,-8.558,.176,.533)
    planter(11.195,-13.474,.176,1.045,D,'stone')
    planter(10.485,.893,.176,.827)
    return {az:35,el:30}
  }
  if(slug==='rimshot-cantilever-observatory'){
    const z=7.67,rt=z+11.008, prow=8
    // Two bents. The beams are 44 ft long and extend 14 ft beyond the fulcrum.
    for(const x of [-20,prow]){
      for(const a of [-1,1]){
        const y=a*6.35
        B('concrete',x,y,.267,3.63,3.621,.794,A)
        B('concrete',x,y,3.288,2.842,2.067,5.634,A)
        B('steel',x,y,6.083,2.831,2.125,.193,F)
        for(const b of [-1,1])for(const c of [-1,1])up(black,x+b*1.151,y+c*.773,6.175,.198,.133,F,.133,6)
      }
    }
    B('concrete',-20,0,.787,2.576,12.063,1.651,A)
    for(const a of [-1,1]){
      const y=a*6.35
      B('steel',0,y,z-.75,44,.076,1.412,F)
      for(const dz of [-1.458,-.035])B('steel',0,y,z+dz,44,.78,.087,F)
      for(const x of [-21.949,-20,7.043,8,8.957,21.949])B('steel',x,y,z-.75,.091,.724,1.34,F)
      B('char',0,a*6.883,z-.259,44,.235,.514,F)
      B('cedar',0,a*6.982,z-.417,44,.064,.154,F)
    }
    run(-21.893,21.893,34,x=>B('walnut',x,0,z-.624,.146,12.607,.912,F))
    B('char',0,0,z-1.107,44,12.395,.114,F)
    B('oak',0,0,z-.089,43.991,13.733,.178,A)
    B('steel',21.897,0,z-.701,.212,13.497,1.476,F)
    // Deeply shadowed rear shell, finely spaced ash battens along the arrival.
    wall(-7,-7,z,0,30,10,'char',[[-10.221,4.98,2.38,8.659,'full',2],[-3.314,3.062,0,6.859,'pair',1],[9.781,6.17,2.367,8.659,'full',2]],H,true)
    wall(-7,7,z,pi,30,10,'char',[[10.16,4,4.291,8.659,'full',2],[4.117,2.696,5.829,8.659,'full'],[-6.248,9.79,3.748,8.659,'full',3]],H,true)
    wall(-22,0,z,-q,12.96,10,'char',[[4.497,2.689,2.381,8.659,'full']],H,true)
    run(-21.78,-14.027,25,(x,i)=>B(plank(i),x,-7.354,z+4.996,.168,.471,9.978,H,-.301))
    for(const dz of [.29,9.696])B(black,-17.882,-7.154,z+dz,8.113,.311,.197,H)
    run(-8.083,-.831,21,(x,i)=>B(i%5===0?'cedar':'walnut',x,-7.118,z+4.996,.225,.211,9.978,H))
    for(const x of [-12.267,-8.376])lantern(x,-7.162,z+5.62,0)
    B('roof',-10.303,-8.071,z+7.091,4.91,2.203,.214,H)
    for(const x of [-12.398,-8.206])R(black,[x,-7.044,z+8.086],[x,-8.98,z+7.14],.041,H)
    // Twelve panes wrap around a full-height brass and black steel prow.
    for(const a of [-1,1]){
      for(const x of [8.175,15,21.812])B(black,x,a*6.82,z+5,.332,.333,10,F)
      for(const dz of [.238,9.771])B(black,15,6.823*a,z+dz,14,.352,.476,F)
      for(const x of [11.5875,18.408])B(black,x,6.797*a,z+5,.127,.257,9.175,H)
      for(const x of [9.944,13.304,16.739,20.024])B('glass',x,a*6.789,z+5,3.249,.073,9.042,H)
      B('brass',15,a*6.998,z+.443,13.997,.035,.065,H)
    }
    for(const dz of [.238,9.771])B(black,21.812,0,z+dz,.352,13.661,.476,F)
    run(-3.342,3.342,2,y=>B(black,21.812,y,z+5,.242,.137,9.145,H))
    run(-5.01,5.01,3,y=>B('glass',21.812,y,z+5,.07,3.311,9.044,H))
    B('brass',21.997,0,z+.443,.028,13.974,.065,H)
    // Sleeping compartment, service refit behind the stairs, eastern salon.
    wall(-13.622,0,z,q,12.846,10,white,[[-1.745,3.172,0,7.092,'open']],I,false,.358)
    wall(-10.984,1.011,z,0,5.275,10,white,[[.041,2.739,0,6.928,'solid']],I,false,.287)
    B(white,-8.34,3.802,z+5,.302,5.526,10,I)
    bed(-17.895,-.612,z,q,I,4.946)
    rug(-17.469,-4.943,z,6.493,2.216,red)
    B('walnut',-18.696,5.244,z+1.736,5.237,2.256,3.472,I)
    for(let i=0;i<3;i++) B('oak',-20.383+i*1.729,4.103,z+1.791,1.687,.079,3.289,I)
    bath(-10.922,1.391,z,0)
    B('#424544',-6.917,5.219,z+3.312,2.373,2.432,6.625,I)
    galley(.286,6.367,z,0,11.42)
    dining(1.956,-1.243,z,5.72)
    pendant(1.956,-1.243,z+5.767,z+10,T,.977)
    rug(14.302,.376,z,9.692,8.221,blue)
    sofa(10.899,.381,z+.042,q,7.896)
    sofa(16.328,4.248,z,0,3.296,'leather')
    sofa(16.328,-3.634,z,pi,3.296,'leather')
    roundTable(14.116,.476,z+.04,1.544)
    planter(20.517,5.203,z,.994,I,'clay')
    B('walnut',7.662,1.381,z+1.391,1.521,8.387,2.783,I)
    for(let i=0;i<6;i++)B('oak',6.862,-2.095+i*1.39,z+1.397,.088,1.346,2.549,I)
    // Floating entry landing and stair. Fine steel pickets and tangent handrails.
    const x0=-2.836,d=.936,n=13,rise=z/n,y0=-9.359
    boards(-7.751,y0,z,9.83,4.506)
    for(const a of [-1,1]){
      const y=y0+a*1.891
      B(black,-7.753,y,z-.403,9.988,.211,.396,F)
      for(const x of [-12.136,-3.464])B(black,x,y,(z-.587)/2,.292,.297,z-.587,F)
      E(black,[x0-.199,y,z-.36],[x0+12*d,y,.153],.176,.534,F)
      for(let i=0;i<12;i++)B(black,x0+d*(i+.5),y,z-(i+1)*rise+1.608,.077,.077,3.19,F)
      E(black,[x0-.172,y,z+3.001],[x0+11.72*d,y,rise+3.069],.13,.13,F)
      for(let j=1;j<7;j++)E(black,[x0-.142,y,z+j*.417],[x0+11.72*d,y,rise+j*.417],.034,.034,F)
    }
    for(let i=0;i<n-1;i++)B('oak',x0+d*(i+.5),y0,z-(i+1)*rise-.105,d-.026,4.038,.213,A)
    fence(-7.749,-11.43,z,0,9.781,3.163,F);fence(-12.586,y0,z,q,4.235,3.163,F)
    for(const x of [-5.677,-3.617]){
      E(black,[x,-9.968,z],[x,-7.218,rt],.178,.178,T)
      E(black,[x,-7.218,rt],[x,-7.218,rt+3.365],.139,.139,T)
      E(black,[x,-7.218,rt+3.365],[x,-6.635,rt+3.365],.149,.149,T)
    }
    run(1/12,1,12,k=>B('steel',-4.647,-9.968+2.75*k,z+k*(rt-z),2.061,.347,.121,T))
    // A rear solar field and a separate 14 x 28 sky deck.
    B('cedar',0,0,z+10.127,44.511,14.542,.254,T)
    B('roof',0,0,z+10.571,44.483,14.131,.731,T)
    B('zinc',0,0,z+10.921,44.555,14.179,.119,T)
    for(let i=0;i<4;i++)for(let j=0;j<3;j++){
      const x=-20.01+i*3.986,y=(j-1)*4.483
      B('#51555c',x,y,rt+.097,3.916,4.417,.188,T)
      B('solar',x,y,rt+.208,3.794,4.301,.041,T)
      for(let k=-2;k<=2;k++)B('#516379',x+.638*k,y,rt+.234,.023,4.218,.013,T)
      for(let k=-2;k<=2;k++)B('#3f5367',x,y+.711*k,rt+.234,3.751,.024,.013,T)
    }
    for(let i=0;i<14;i++)for(let j=0;j<7;j++)B((i+j)%3===0?'stone':'#baa989',-5+i*2,-6+j*2,rt+.048,1.978,1.978,.14,T)
    fence(7.981,6.832,rt+.101,0,27.687)
    fence(9.307,-6.832,rt+.101,0,25.071)
    fence(21.829,0,rt+.101,q,13.685)
    fence(-5.826,0,rt+.101,q,13.685)
    sofa(2.11,3.986,rt+.118,0,6.753,'linen',T)
    roundTable(2.017,1.067,rt+.118,1.312,1.25,T)
    // Equatorial-style telescope with a counterweight, eyepiece and finder.
    const cx=14.707,cy=-.317,cz=rt+4.913
    for(let i=0;i<3;i++){
      const theta=i*2*pi/3,dx=cos(theta),dy=sin(theta)
      E('oak',[cx+dx*1.941,cy+dy*1.941,rt+.119],[cx+dx*.289,cy+dy*.289,cz-.847],.153,.183,T)
      R(black,[cx,cy,rt+1.99],[cx+dx*1.24,cy+dy*1.24,rt+1.72],.042,T)
    }
    up(black,cx,cy,cz-1.041,.795,.428,T)
    R(black,[cx,cy-1.418,cz-.594],[cx,cy+.699,cz+.093],.138,T)
    R(black,[cx,cy-1.337,cz-.568],[cx,cy-.925,cz-.435],.334,T)
    const barrel=(m,from,to,r,a=0,b=0)=>R(m,[cx+from,cy+.484+a,cz+from*.61+b],[cx+to,cy+.484+a,cz+to*.61+b],r,T,20)
    barrel('linen',-1.731,2.128,.472)
    for(const delta of [-1.731,-.54,.54,1.808])barrel(black,delta,delta+.219,.513)
    barrel(black,2.033,2.467,.539)
    barrel('solar',2.476,2.504,.423)
    barrel('brass',-2.086,-1.716,.236);barrel(black,-2.402,-2.074,.129)
    barrel(black,-1.632,-.235,.139,.239,.581)
    return {az:36,el:19}
  }
}
