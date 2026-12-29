#pragma once
#include <cmath>
#include <algorithm>
#include <vector>
#include <cstdint>

// Chihuahuan desert planting around the architectural study. Distances in feet.
// Each tuft, leaf, pad, thorn and flower stays in world space for all cameras.
namespace terre {
constexpr float pi=3.14159265f, tau=2*pi, golden=2.39996323f;
inline float sq(float v){ return v*v; }
inline V up(float z){return V(0,0,z);}
inline V dir(float a){return V(cosf(a),sinf(a),0);}
inline V mix(V a,V b,float t){return a+(b-a)*t;}
inline int tint(int rgb,float f){
  auto ch=[&](int k){return std::min(255,int(((rgb>>k)&255)*f))<<k;};
  return ch(16)|ch(8)|ch(0);
}
struct Garden {
  float X,Y,R;
  uint32_t rng;
  struct Spot {V p;float r;};
  std::vector<Spot> occupied;
  Garden(float w,float d,int seed) : X(w*.5f),Y(d*.5f),R(std::max(16.f,std::max(w,d))),rng(uint32_t(seed)^0xad57b217u) {}
  float r(){rng^=rng<<13;rng^=rng>>17;rng^=rng<<5;return (rng>>8)*(1.f/16777216);}
  float f(float a,float b){return a+(b-a)*r();}
  float a(){return tau*r();}
  bool open(V p,float radius) const {
    if(idx==8&&p.y<0&&p.y>-42-radius&&fabsf(p.x)<20+radius)return false;
    if(idx==8&&p.y>3&&p.y<18+radius&&p.x>15&&p.x<29+radius)return false;
    if(fabsf(p.x)<X+radius+.16f&&fabsf(p.y)<Y+radius+.16f)return false;
    if(p.y<-Y&&p.y>-Y-22-radius&&fabsf(p.x)<radius+2.1f)return false;
    return true;
  }
  bool ok(V p,float radius) const {
    if(!open(p,radius))return false;
    for(auto &q:occupied)if(sq(p.x-q.p.x)+sq(p.y-q.p.y)<sq(radius+q.r))return false;
    return true;
  }
  V foot(V p,float sink=.04f){p.z=ground(p.x,p.y)-sink;return p;}
  void quad(V A,V B,V C,V D,int col,int k=0){plant(A,B,C,col,k);plant(A,C,D,col,k);}
  // Tapered open stems, embedded into each successive segment.
  void twig(V A,V B,float w,float t,int col,int kind=0,int n=3){
    V z=unit(B-A),u=unit(cross(z,fabsf(z.z)>.94f?V(1,0,0):up(1))),v=cross(z,u),p=u;
    for(int i=1;i<=n;i++){
      float a=tau*i/n;
      V q=u*cosf(a)+v*sinf(a);
      quad(A+p*w,A+q*w,B+q*t,B+p*t,col,kind);p=q;
    }
  }
  // Desert varnish, buff fracture faces and the tilted bedding plane of limestone.
  void stone(V pos,float size,int detail){
    float angle=a(),slant=f(-.23f,.23f),width=f(.49f,.93f),h=f(.31f,.88f)*size;
    V p=foot(pos,.13f*h),u=dir(angle),v=dir(angle+pi/2)*width;
    int n=detail==2?13:detail?7:4;
    int col=tint(r()<.48f?0xb59675:r()<.5f?0x998573:0xa77e61,f(.78f,1.14f));
    V ring[4][13];
    for(int i=0;i<n;i++){
      float t=tau*(i+f(-.13f,.13f))/n,x=cosf(t),y=sinf(t);
      V edge=(u*(1.22f*x-.22f*x*x*x)+v*(1.25f*y-.25f*y*y*y))*(size*f(.8f,1.f));
      float z=slant*x;
      ring[0][i]=p+edge*.85f-up(.26f*h);
      ring[1][i]=p+edge+up((f(.24f,.47f)+z*.6f)*h);
      ring[2][i]=p+edge*f(.75f,.96f)+up((f(.57f,.78f)+z)*h);
      ring[3][i]=p+edge*f(.49f,.78f)+up((f(.84f,1.01f)+z)*h);
    }
    for(int i=0;i<n;i++){
      int j=(i+1)%n;
      if(detail){
        int k=detail==2?1:2;
        quad(ring[0][i],ring[0][j],ring[k][j],ring[k][i],tint(col,.85f));
        if(detail==2)quad(ring[1][i],ring[1][j],ring[2][j],ring[2][i],tint(col,f(.92f,1.06f)));
        quad(ring[2][i],ring[2][j],ring[3][j],ring[3][i],tint(col,f(.95f,1.1f)));
        plant(ring[3][i],ring[3][j],p+up(h),tint(col,1.1f),0);
      }else{
        // A chamfered shoulder keeps the small gravel from reading as spikes.
        quad(ring[0][i],ring[0][j],ring[1][j],ring[1][i],tint(col,.88f));
        plant(ring[1][i],ring[1][j],p+up(h*.75f),col,0);
      }
    }
  }
  // Black grama bunches. Dry filaments curl; a few carry seed spikes.
  void grama(V p,float h,int count){
    float drift=f(.12f,.34f);
    for(int i=0;i<count;i++){
      V u=dir(a()),v=V(-u.y,u.x,0),root=p+u*(h*f(.01f,.14f));
      float q=r(),length=h*f(.48f,1.2f),w=f(.009f,.018f)*std::min(h,1.3f);
      V bend=(u*(q*.63f)+V(drift,0,0))*length;
      V mid=root+up(length*(.64f-.17f*q))+bend*.27f,tip=root+up(length*(1-.76f*q*q))+bend;
      bool clear=open(mid,.05f)&&open(tip,.36f);
      int color=tint(r()<.56f?0xc9a866:0xb49254,f(.77f,1.2f));
      if(!clear)continue;
      if(i%10==0){
        tip=tip+up(length*.45f);
        plant(tip-v*.026f,tip+v*.026f,tip+V(.19f,0,.15f),0xecce8a,2);
      }
      if(count>19){
        quad(root-v*w,mid-v*w*.65f,mid+v*w*.65f,root+v*w,tint(color,.85f),2);
        plant(mid-v*w*.65f,mid+v*w*.65f,tip,color,2);
      }else plant(root-v*w*1.7f,root+v*w*1.7f,tip,color,2);
    }
  }
  // Sotol and lechuguilla. The folded leaves follow a phyllotactic spiral.
  void rosette(V p,float h,bool wide,int detail){
    int n=wide?(detail==2?47:24):(detail==2?137:detail?66:32);
    int segments=detail==2?5:detail?3:2;
    float phase=a();
    for(int i=0;i<n;i++){
      float t=(i+.5f)/n,az=phase+i*golden+f(-.085f,.085f);
      V u=dir(az),v=dir(az+pi/2);
      bool dry=t<.17f;
      int col=tint(dry?0x956a42:wide?(r()<.6f?0x678276:0x81938a):(r()<.46f?0x7e8549:0xa4a867),f(.76f,1.18f));
      float size=h*f(.76f,1.14f),elevation=.35f+1.18f*t+f(-.16f,.16f);
      float curl=wide?.42f:1.12f;
      float w=std::max(.023f,h*(wide?.087f:.016f))*f(.74f,1.15f);
      V prev=p,A=p,B=p;
      for(int j=0;j<=segments;j++){
        float s=float(j)/segments,b=elevation-curl*s*(1-t);
        float z=std::max(.11f*s,s*sinf(b)+.38f*s*(1-s)*(1-t));
        V mid=p+u*(size*(s*cosf(b)+.06f))+up(size*z);
        float width=(wide?.5f+.58f*sinf(pi*s):1.f)*w*(1-powf(s,wide?3.f:6.f));
        V crease=(v+up(.16f*sinf(az+2*s)))*width;
        V L=mid-crease+up(.36f*width),H=mid+crease+up(.36f*width);
        if(j){
          if(wide){
            if(j==segments){
              plant(A,prev,mid,col,1);plant(prev,B,mid,tint(col,.86f),1);
              V thorn=mid+unit(mid-prev)*.083f;
              plant(mid-v*.017f,mid+v*.017f,thorn,0x562e23,0);
            }else{
              quad(A,prev,mid,L,col,1);quad(prev,B,H,mid,tint(col,.86f),1);
            }
          }else if(j==segments)plant(A,B,mid,col,dry?2:1);
          else quad(A,B,H,L,col,dry?2:1);
        }
        prev=mid;A=L;B=H;
      }
    }
  }
  // Ocotillo: long jointed greenish canes and scarlet terminal racemes.
  void ocotillo(V p,float h,int detail){
    int n=detail==2?18:detail?13:9;
    for(int i=0;i<n;i++){
      float azi=golden*i+f(-.32f,.32f),z=h*f(.59f,1.05f),reach=h*f(.075f,.35f);
      V u=dir(azi),v=dir(azi+pi/2),last=p+u*.15f;
      int col=tint(r()<.4f?0x705638:0x686034,f(.77f,1.17f));
      int steps=detail==2?10:detail?7:4;
      for(int j=1;j<=steps;j++){
        float s=float(j)/steps;
        V tip=p+u*(.14f+reach*(s+.118f*sinf(3.9f*s)))+v*(.13f*sinf(7*s+azi)+f(-.065f,.065f))+up(z*s);
        float w=(.073f-.046f*s)*h/9;
        twig(last,tip,w*1.14f,w,col);
        if(detail&&j>=2){
          for(int k=0;k<(detail==2?9:4);k++){
            V orig=mix(last,tip,r()),d=dir(a());
            V side=cross(up(.041f),d);
            plant(orig,orig+d*.08f+side+up(.083f),orig+d*.112f-side+up(.09f),tint(0x71813d,f(.7f,1.15f)),1);
          }
        }
        last=tip;
      }
      if(r()<.21f)continue;
      float length=f(.36f,.77f);
      V end=last+up(length)+u*(length*f(.23f,.94f));
      twig(last,end,.057f,.022f,0xb63212,2);
      for(int k=0;k<(detail==2?26:10);k++){
        float t=r();V base=mix(last,end,t),d=dir(k*golden),wing=cross(up(.046f),d);
        V tip=base+d*(.11f*(1-.42f*t))+up(f(.083f,.2f));
        plant(base,tip-wing,tip+wing,tint(k%3?0xed3b0e:0xf37724,f(.83f,1.06f)),2);
      }
    }
  }
  // Engelmann prickly pear. New pads branch from the rims of older ones.
  void pear(V p,float h,int detail){
    int clumps=detail==2?5:3,n=detail==2?12:8;
    for(int k=0;k<clumps;k++){
      float angle=k*golden+f(-.55f,.55f);
      V joint=foot(p+dir(angle)*(.22f*h),.08f),offset=dir(angle);
      int layers=k==0?4:k%2==1?3:2;
      for(int q=0;q<layers;q++){
        float l=h*f(.32f,.46f),w=l*f(.28f,.41f);
        V z=unit(offset*f(.05f,.72f)+up(1)),x=unit(cross(z,dir(angle+f(-1.2f,1.2f)))),y=cross(z,x);
        V center=joint+z*(.46f*l);
        int col=tint(q?0x75906b:0x637858,f(.78f,1.11f));
        V rim[12];
        for(int i=0;i<n;i++){
          float t=tau*i/n;
          rim[i]=center+z*(.52f*l*cosf(t))+x*(w*sinf(t)*(1+.14f*cosf(t)));
        }
        for(int sign:{-1,1}){
          V bulge=y*(w*.26f*sign),core=center+bulge;
          for(int i=0;i<n;i++){
            V A=rim[i],B=rim[(i+1)%n],L=mix(center,A,.8f)+bulge*.74f,H=mix(center,B,.8f)+bulge*.74f;
            quad(A,L,H,B,tint(col,1.05f),1);plant(core,L,H,col,1);
          }
          if(detail>0)for(int i=0;i<(detail==2?22:9);i++){
            float t=golden*i,s=sqrtf(r())*.72f;
            V m=core+x*(w*s*sinf(t))+z*(.52f*l*s*cosf(t))-bulge*(.3f*s);
            plant(m-x*.018f,m+x*.018f,m+z*.036f+bulge*.26f,0xd7c98a,1);
          }
        }
        if(q==layers-1&&k!=1){
          for(int i=-1;i<=1;i++){
            V base=rim[(i+n)%n],axis=unit(base-center);
            V bulb=base+axis*.138f;
            twig(base,bulb,.049f,.086f,0x9c2845,1,5);
            twig(bulb,bulb+axis*.088f,.086f,.027f,0xc13a4c,1,5);
          }
        }
        joint=center+z*(.45f*l)+x*f(-.09f,.09f);
        angle+=f(-1.17f,1.17f);
      }
    }
  }
  // Larrea scrub, with spaced fans of paired leaves and sparse yellow blooms.
  void bush(V p,float h,int detail){
    int n=detail==2?25:detail?15:10;
    for(int i=0;i<n;i++){
      V u=dir(i*golden),v=cross(up(1),u),fork=p+u*(h*f(.1f,.45f))+up(.31f*h);
      float z=f(.48f,1.03f);
      V top=p+up(z*h)+u*((1.19f-z*.8f)*h);
      if(detail)twig(p,fork,.03f,.018f,0x775239);
      else plant(p-v*.039f,p+v*.039f,fork,0x79593d,0);
      for(int j=-1;j<=(detail?1:0);j++){
        V end=top+v*(h*.27f*j)+up(f(-.13f,.12f)*h);
        plant(fork-u*.026f,fork+u*.026f,end,0x806140,0);
        plant(fork-v*.026f,fork+v*.026f,end,0x806140,0);
        int count=detail?9:6;
        for(int k=0;k<count;k++){
          V root=mix(fork,end,f(.2f,1)),d=dir(a())*f(.13f,.26f),side=cross(up(.29f),d);
          V leaf=root+d+up(f(.05f,.17f));
          int col=tint(r()<.64f?0x6e7337:0x929448,f(.68f,1.21f));
          plant(root,leaf-side,leaf+side,col,1);
          if(detail)plant(root,leaf+up(.055f),leaf-d*.5f+side*1.4f,col,1);
        }
        if(detail&&r()<.22f)plant(end-u*.08f,end+v*.09f,end+u*.084f,0xe4b438,2);
      }
    }
  }
  void yucca(V p,float h,int detail){
    V crown=p+up(h*.58f)+dir(a())*(.06f*h);
    twig(p,crown,.068f*h,.042f*h,0x644631,0,8);
    int n=detail==2?227:detail?111:65;
    float phase=a();
    for(int i=0;i<n;i++){
      float q=(i+.3f)/n,angle=phase+golden*i;
      V u=dir(angle),v=dir(angle+pi/2);
      float elev=asinf(2*q-1),l=h*f(.325f,.426f);
      bool dry=q<.24f;
      V root=crown+u*(.049f*h)+up(h*(dry?f(-.15f,-.06f):.04f*q));
      V middle=root+u*(.46f*l*cosf(elev+.21f))+up(l*.46f*sinf(elev+.21f));
      V tip=middle+u*(l*.55f*cosf(elev-(dry?.39f:.16f)))+up(l*.55f*sinf(elev-(dry?.39f:.16f)));
      float w=l*f(.012f,.024f);
      int c=tint(dry?0x91683b:r()<.5f?0x708354:0x6d8671,f(.68f,1.2f));
      quad(root-v*w,root+v*w,middle+v*w,middle-v*w,c,dry?2:1);
      plant(middle-v*w,middle+v*w,tip,tint(c,1.09f),dry?2:1);
    }
  }
  // Apply a light density falloff with distance from the ring of camera
  // positions. The vegetation is generated once, not resampled per frame.
  int detailAt(V p){
    float radius=hypotf(p.x,p.y);
    return p.y>5||radius>R*2.65f?0:radius>R*1.99f?1:2;
  }
  void cluster(V p,int type,float size,int detail){
    float radius=size*(type==0?.36f:type==1?.45f:type==2?.77f:.92f);
    float reach=type==0?size*.36f+.64f:type==1?size*.55f:type==2?size*1.29f:1.19f*size;
    if(!ok(p,radius)||!open(p,reach))return;
    occupied.push_back({p,radius});
    p=foot(p,.07f);
    if(type==0)ocotillo(p,size,detail);
    if(type==1)yucca(p,size,detail);
    if(type==2)pear(p,size,detail);
    if(type==3||type==4)rosette(p,size,type==3,detail);
    if(type==5)bush(p,size,detail);
    // Rain-sheltered fines collect in plant islands. Smaller stones and
    // grama colonise the lee of their parent plant.
    float bearing=a();
    for(int i=0;i<(detail==2?11:detail?6:3);i++){
      V place=p+dir(bearing+f(-1.21f,1.21f))*f(.67f*radius,radius+2.96f);
      if(idx==8&&!open(place,.65f))continue;
      if(fabsf(place.x)<X+.48f&&fabsf(place.y)<Y+.48f)continue;
      if(fabsf(place.x)<2.5f&&place.y<-Y&&place.y>-Y-22)continue;
      if(i%3==0)stone(place,f(.12f,.49f),detail>0);
      else grama(foot(place),f(.51f,1.32f),detail==2?32:14);
    }
  }
  void populate(){
    int side=r()>.5f?1:-1;
    const float s=side;
    // Tall, open canes catch the last light just wide of the building.
    // Hold the lower foreground to prickly pear, agave and black grama.
    cluster(V(s*(X+5.7f),-Y*.36f),0,f(8.2f,11.4f),2);
    cluster(V(-s*(X+7.9f),-Y*.16f),1,f(5.4f,7.73f),2);
    cluster(V(-s*(X+5.7f),Y*.79f+6),0,f(8.5f,12.6f),1);
    cluster(V(s*(X+4.4f),-Y-3.5f),2,2.63f,2);
    cluster(V(-s*(X+2.19f),-Y-3.8f),4,2.46f,2);
    cluster(V(-s*(X+7.9f),-Y-1.6f),2,2.7f,2);
    cluster(V(s*(X*.61f+3.8f),-Y-5.5f),3,1.88f,2);
    cluster(V(-s*4.88f,-Y-5.f),3,1.29f,2);
    for(int sign:{-1,1}){
      cluster(V(sign*(X+15),-Y-2),0,f(7.6f,9.9f),2);
      cluster(V(sign*(X+12),Y+8),1,5.5f,1);
      cluster(V(sign*(X+2.95f),-Y-12),3,2.36f,2);
      cluster(V(sign*(X+13),-Y-13),1,4.14f,2);
    }
    for(int i=0;i<50;i++){
      V p=dir(f(-pi-.25f,.25f))*f(.52f,1.95f)*R;
      int type=i%7<3?5:i%3+2;
      float h=f(1.16f,3.05f);
      if(fabsf(p.x)<.68f*R)h*=.61f;
      cluster(p,type,h,detailAt(p));
    }
    // Stony fans: broad fractured slabs surrounded by smaller spalls.
    for(int i=0;i<37;i++){
      V p=dir(f(-pi-.2f,.2f))*f(.47f,1.79f)*R;
      float b=a(),w=f(.49f,1.63f);
      if(!ok(p,w))continue;
      occupied.push_back({p,w});
      stone(p,w,2);
      for(int k=0;k<16;k++){
        float size=w*f(.06f,k<4?.57f:.24f);
        V q=p+dir(b+f(-1.24f,1.24f))*f(.75f,2.48f)*w;
        if(ok(q,size))stone(q,size,size>.23f);
      }
    }
    // Broken dry swales, denser below the stem of each drainage.
    for(int i=0;i<88;i++){
      V p=dir(f(-pi-.3f,.3f))*f(.37f,2.01f)*R;
      int d=detailAt(p);
      float b=f(-.53f,.53f);
      for(int j=0;j<10;j++){
        V q=p+dir(b)*f(-4.1f,4.1f)+dir(a())*f(.13f,2.1f);
        float h=f(.39f,1.43f);
        if(!ok(q,h*.47f))continue;
        grama(foot(q),h,d==2&&j<5?36:16);
      }
    }
    // A sparse distant horizon of creosote, sotol and ocotillo.
    for(int i=0;i<290;i++){
      V p=dir(a())*f(1.25f*R,std::max(120.f,2.63f*R));
      if(p.y<-1.76f*R||(p.y<0&&fabsf(p.x)<-p.y*1.2f))continue;
      int k=i%16,typ=k<2?0:k<4?1:k<8?4:5;
      cluster(p,typ,typ==0?f(6,11):typ==1?f(4,7):f(1.4f,3.6f),0);
    }
    // Gravel across the foreground, including a finer tread down the walk.
    for(int j=0;j<165;j++){
      bool walk=j<25;
      V p=walk?V(f(-1.93f,1.93f),-Y-f(.2f,22.f)):dir(f(-pi-.14f,.14f))*R*f(.31f,1.91f);
      for(int i=0;i<22;i++){
        V q=p+dir(a())*f(.15f,walk?1.62f:4.78f);
        if(fabsf(q.x)<X+.22f&&fabsf(q.y)<Y+.22f)continue;
        float radius=f(.037f,walk?.105f:.197f);
        stone(q,radius,0);
      }
    }
  }
};
} // namespace terre

inline void scrub(float w,float d,int seed){ terre::Garden(w,d,seed).populate(); }
