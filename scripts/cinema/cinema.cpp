// Fieldcraft. Offline cinematic renderer. Input in feet, south is the front of each building.
#include <bits/stdc++.h>
#include <embree4/rtcore.h>
#include <omp.h>
using namespace std;
extern "C" unsigned char* WebPDecodeRGB(const unsigned char*,size_t,int*,int*);
struct V{
 float x,y,z;
 V(float x=0,float y=0,float z=0):x(x),y(y),z(z){}
 V operator+(V b)const{return {x+b.x,y+b.y,z+b.z};}
 V operator-(V b)const{return {x-b.x,y-b.y,z-b.z};}
 V operator*(V b)const{return {x*b.x,y*b.y,z*b.z};}
 V operator*(float f)const{return {x*f,y*f,z*f};}
 V operator/(float f)const{return *this*(1.f/f);}
};
V cross(V a,V b){return {a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
float len(V a){return sqrtf(dot(a,a));}
V unit(V a){return a/max(len(a),1e-10f);}
float sat(float t){return max(0.f,min(1.f,t));}
float curve(float a){a=sat(a);return a*a*(3-2*a);}
V lerp(V a,V b,float t){return a+(b-a)*t;}
V srgb(int h){V c=V(h>>16,(h>>8)&255,h&255)/255.f;return c*c;}
float randv(int x,int y){unsigned v=unsigned(x)*388167217u+unsigned(y)*409167523u;v=(v^(v>>15))*0x45d9f3b;return (v^(v>>16))*(1.f/4294967296.f);}
float noise(float x,float y){
 int i=floorf(x),j=floorf(y);float u=curve(x-i),v=curve(y-j);
 return ((1-u)*randv(i,j)+u*randv(i+1,j))*(1-v)+((1-u)*randv(i,j+1)+u*randv(i+1,j+1))*v;
}
struct Tex{
 int w,h; vector<V> p;
 void load(string name){
  ifstream f("maps/"+name+".webp",ios::binary);vector<unsigned char>b((istreambuf_iterator<char>(f)),{});
  auto data=WebPDecodeRGB(b.data(),b.size(),&w,&h);
  if(!data){cerr<<"Missing map: "<<name<<endl;exit(1);}
  p.resize(w*h);
  for(int i=0;i<w*h;i++){V c=V(data[3*i],data[3*i+1],data[3*i+2])/255;p[i]=c*c;}
  free(data);
 }
 V get(float x,float y)const{
  float u=sat(x)*(w-1.001f),v=sat(y)*(h-1.001f);int i=u,j=v;
  const V *a=&p[j*w+i];return lerp(lerp(a[0],a[1],u-i),lerp(a[w],a[w+1],u-i),v-j);
 }
 V wrap(float x,float y)const{return get(x-floorf(x),y-floorf(y));}
}sky,dirt;
float W,D,H;
int idx,quick=0,scenery;
float ground(float x,float y){
 if(idx==8&&((abs(x)<29&&y>-42&&y<25)||(abs(x+11)<9&&y>47&&y<68)))return -.019f;
 float r=max(abs(x)-.49f*W,abs(y)-.49f*D),a=curve((r-2)*.065f),b=curve((r-5)*.029f);
 return -.038f+(.04f+.27f*a)*(noise(x*.64f,y*.64f)-.5f)+(.16f*a+1.7f*b)*(noise(x*.07f+idx,y*.07f)-.6f)+2.8f*b*(noise(x*.022f+idx,y*.022f)-.57f)-.05f*max(0.f,r-47);
}
struct Face{
 V a,b,c,n,albedo,grain;int mat;int ofs=0,nx=0,ny=0;
};
vector<Face> faces;
int opaqueEnd,plantEnd;
struct Lamp{V p;float watts;};
vector<Lamp> lamps;
void plant(V a,V b,V c,int col,int type){faces.push_back({a,b,c,unit(cross(b-a,c-a)),srgb(col),{},7+type});}
#include "scrub.h"
RTCScene scene; RTCDevice device;
V sun;
float ambientStrength=1,sunStrength=1,lightStrength=1,skyPos=.46f,skyRise=.745f,skyWidth=2.85f;
int flipX=1;
void loadModel(){
 ifstream f("models/"+to_string(idx)+".bin",ios::binary);
 auto num=[&](){float t;f.read((char*)&t,4);return t;};
 auto pt=[&](){V t;f.read((char*)&t,12);return t;};
 V a=pt(),b=pt(),o=(b+a)*.5f;o.z=0;W=b.x-a.x;D=b.y-a.y;H=b.z;
 int count=num();for(int i=0;i<count;i++){V p=pt()-o;float r=num();lamps.push_back({p,r});}
 int n=num();vector<Face> windows;
 for(int i=0;i<n;i++){
  int m=num(),h=num();V dir=pt(),a=pt()-o,b=pt()-o,c=pt()-o;
  if(len(cross(b-a,c-a))<1e-7f)continue;
  V col=srgb(h),norm=unit(cross(b-a,c-a));
  // Put the light-map origin opposite the longest edge.
  float x=dot(b-c,b-c),y=dot(c-a,c-a),z=dot(a-b,a-b);
  if(y>x&&y>=z){V tmp=a;a=b;b=c;c=tmp;}else if(z>x){V tmp=a;a=c;c=b;b=tmp;}
  Face t={a,b,c,norm,col,dir,m};
  if(m==1)windows.push_back(t);else faces.push_back(t);
 }
 opaqueEnd=faces.size();
 scrub(W,D,idx*13+826);
 plantEnd=faces.size();
 const int nside=160;
 auto v=[](float x,float y){x*=.47f+.000026f*x*x;y*=.47f+.000026f*y*y;return V(x,y,ground(x,y));};
 for(int j=-nside;j<nside;j++)for(int i=-nside;i<nside;i++){
  V a=v(i,j),b=v(i+1,j),c=v(i+1,j+1),d=v(i,j+1);
  faces.push_back({a,b,c,unit(cross(b-a,c-a)),{}, {},10});faces.push_back({a,c,d,unit(cross(c-a,d-a)),{}, {},10});
 }
 int ng=faces.size();
 faces.insert(faces.end(),windows.begin(),windows.end());
 device=rtcNewDevice("threads=6");scene=rtcNewScene(device);
 auto geometry=[&](int first,int last,int mask,int id){
  if(first>=last)return;
  auto g=rtcNewGeometry(device,RTC_GEOMETRY_TYPE_TRIANGLE);
  int n=last-first;
  V* v=(V*)rtcSetNewGeometryBuffer(g,RTC_BUFFER_TYPE_VERTEX,0,RTC_FORMAT_FLOAT3,12,n*3);
  int* ix=(int*)rtcSetNewGeometryBuffer(g,RTC_BUFFER_TYPE_INDEX,0,RTC_FORMAT_UINT3,12,n);
  for(int i=0;i<n;i++){auto&t=faces[i+first];*v++=t.a;*v++=t.b;*v++=t.c;}
  iota(ix,ix+n*3,0);
  rtcSetGeometryMask(g,mask);rtcCommitGeometry(g);rtcAttachGeometryByID(scene,g,id);rtcReleaseGeometry(g);
 };
 geometry(0,ng,1,0);geometry(ng,faces.size(),2,1);
 rtcCommitScene(scene);
}
inline bool blocked(V p,V d,float reach){
 RTCRay r={p.x,p.y,p.z,.009f,d.x,d.y,d.z,0,reach,1,0,0};
 rtcOccluded1(scene,&r);return r.tfar<0;
}
V axes[128];
V irradiance(V p,V n,int mat,int samples,int seed){
 V origin=p+n*.006f;
 float sunv=0,skyv=0;
 const bool leaf=mat==8||mat==9;
 for(int i=0;i<samples;i++){
   V s=axes[(i*31+seed)&127];if(dot(s,n)<0)s=s*(-1);
   if(!blocked(origin,s,5.75f)) skyv+=.5f+.5f*abs(dot(s,n));
   if(i<(samples+3)/4&& !blocked(origin,sun+s*.0105f,110.f))sunv++;
 }
 sunv/=((samples+3)/4);skyv=sat(skyv*(1.32f/samples));
 float coef=leaf?.17f+.39f*abs(dot(n,sun)):max(.0f,dot(n,sun));
 if(idx==8)skyv=mat<7&&p.y>0&&p.y<17&&abs(p.x)<16?.47f+skyv*.34f:.33f+skyv*.57f;
 V c=(V(.065f,.056f,.066f)+(V(.26f,.315f,.47f)*(n.z*.35f+.68f)+V(.127f,.08f,.063f))*skyv)*ambientStrength;
 c=c+V(2.25f,1.19f,.53f)*(sunStrength*sunv*coef);
 if(leaf)c=c+V(.12f,.09f,.06f)*(sunv*sunStrength);
 float light=0;
 for(auto &l:lamps){
   V v=l.p-p;float rr=dot(v,v);if(rr>265)continue;
   float dist=sqrtf(rr+.001f);V ldir=v/dist;
   float nd=max(dot(n,ldir),0.f);
   float power=l.watts*32.f*(1.f/(rr+1.8f)-1.f/268.f);
   if(power<.001f)continue;
   light+=power*(.048f+.08f*nd+(nd>.0f&&!blocked(origin,ldir,dist-.19f)?(.16f+nd):0.f));
 }
 if(idx==8){float x=light*lightStrength;return c+V(1,.472f,.172f)*(x/(1+.34f*x));}
 return c+V(1,.385f,.092f)*(light*lightStrength);
}
vector<V> samples;
Tex earth;
void bake(){
 for(int i=0;i<128;i++){float z=(i+.5f)/64-1,r=sqrtf(1-z*z);axes[i]=V(cosf(i*2.399963f)*r,sinf(i*2.399963f)*r,z);}
 int total=0;
 for(int i=0;i<plantEnd;i++){
  auto&t=faces[i];t.ofs=total;
  if(i<opaqueEnd&&t.mat!=2){
   float k=quick?2.0f:(idx==15||idx==16?3.15f:idx==8?4.3f:5.35f);
   t.nx=min(128,int(len(t.b-t.a)*k));t.ny=min(128,int(len(t.c-t.a)*k));
  }
  total+=(t.nx+1)*(t.ny+1);
 }
 samples.resize(total);
 cerr<<opaqueEnd<<" architectural tris, "<<plantEnd-opaqueEnd<<" flora, "<<total<<" probes"<<endl;
 #pragma omp parallel for schedule(dynamic,64)
 for(int i=0;i<plantEnd;i++){
  auto&t=faces[i];
  if(t.mat==2){samples[t.ofs]={10,4.7f,1.18f};continue;}
  if(i>=opaqueEnd){
    V n=t.n;if(n.z<0)n=n*(-1);
    samples[t.ofs]=t.albedo*irradiance((t.a+t.b+t.c)/3,n,t.mat,quick?2:6,i);
    continue;
  }
  for(int j=0;j<=t.ny;j++)for(int k=0;k<=t.nx;k++){
   float u=(k+.15f)/(t.nx+.30f),v=(j+.15f)/(t.ny+.30f),s=max(1.f,u+v+.002f);
   V p=t.a+((t.b-t.a)*u+(t.c-t.a)*v)/s;
   auto c=irradiance(p,t.n,t.mat,quick?6:(idx==8&&t.nx*t.ny>8?24:11),i+j*451+k*17);
   samples[t.ofs+j*(t.nx+1)+k]=c*t.albedo;
  }
 }
 int m=earth.w=earth.h=quick?590:1110;earth.p.resize(m*m);
 #pragma omp parallel for schedule(dynamic,8)
 for(int j=0;j<m;j++)for(int i=0;i<m;i++){
  float x=(i*1.f/(m-1)-.5f)*156,y=(j*1.f/(m-1)-.5f)*156;
  float z=ground(x,y);
  V n=unit({ground(x-.22f,y)-ground(x+.22f,y),ground(x,y-.22f)-ground(x,y+.22f),.44f});
  earth.p[j*m+i]=irradiance({x,y,z+.042f},n,10,quick?3:(abs(x)+abs(y)>49?4:8),i*3+j*217);
 }
}
float atanFast(float a){float b=abs(a);return a*(.97239411f-b*.18618658f);}
float bearing(V d){float x=d.x,y=d.y;
 if(abs(x)<abs(y))return y>0?atanFast(x/y):(x>0?3.141593f:-3.141593f)+atanFast(x/y);
 return (x>=0?1.5707963f:-1.5707963f)-atanFast(y/x);
}
int vistaAngle=0;
void vistaView(float t,V& camera,V& target,float& focal,int width){
 const V origin(-.20f,8.74f,.30f);
 auto move=[&](V a,V b,V x,V y,float lens){camera=origin+lerp(a,b,t);target=origin+lerp(x,y,t);focal=width*lens;};
 switch(vistaAngle){
  case 2:move({-10,-19.16,6.73},{-4,-19.01,6.72},{1.9,-11.72,5.88},{5,-13.32,5.44},.71);break;
  case 3:move({-9.3,-6.36,6.89},{-6.33,-5.12,7.04},{-.6,2.38,6.74},{1.68,2.54,6.66},.541);break;
  case 4:move({-3.95,-6.48,6.5},{-6.63,-6.21,6.48},{-12.07,6.51,5.79},{-11.9,6.37,5.84},.755);break;
  case 5:move({7.36,-6.67,6.74},{10.53,-6.55,6.95},{12.56,.91,6.31},{12.24,.91,6.19},.572);break;
  case 6:move({3.01,-9.48,6.62},{.35,-9.83,6.96},{-12.44,-34,5.61},{-11.62,-34,5.48},.738);break;
  case 7:move({-16,-56,6.52},{-30,-69,10.37},{0,-8,6.82},{.68,-7.83,7.3},.935);break;
 }
}
V horizon(V dir){
 float angle=bearing(dir);
 if(idx==8 && vistaAngle==6 && angle>0)angle-=6.2831853f;
 float a=skyPos+flipX*angle/skyWidth;
 if(idx==8)a=fmodf(abs(a),2.f);
 if(a<0)a=-a;
 if(a>1)a=2-a;
 float v=skyRise-atanFast(dir.z*1.04f)*3.f/skyWidth;
 if(v>.83f)v=.83f+.169f*(v-.83f)/(.169f+v-.83f);
 V b=sky.get(a,v);
 float glint=sat(dot(dir,sun));
 float t=powf(glint,36);
 return b+V(.19f,.09f,.04f)*((t+powf(t,18)*1.7f)*sunStrength);
}
V surface(V p,V d,const Face&t,float u,float v){
 int m=t.mat;
 if(m==10){
  float far=curve((len(p)-48)/55)*curve((d.z+.23f)*7.f);
  if(far>=1)return horizon(d);
  float px=p.x*.095f,py=p.y*.095f;
  V col=dirt.wrap(px,py)*.62f+dirt.wrap(px*.42f+py*.31f,py*.42f-px*.31f)*.38f;
  col=col*V(.78f,.865f,1.03f)*(.69f+.5f*noise(px*.81f,py*.81f));
  float path=curve((2.55f-abs(p.x+.7f*sinf(p.y*.25f)))*1.45f)*curve(-p.y-D*.31f)*curve((D*.5f+19+p.y)*.12f);
  if(idx==8){path=0;col=col*V(1.33f,1.35f,1.26f);}
  col=lerp(col,V(.68f,.43f,.26f),path*.36f);
  V base=earth.get(p.x/156+.5f,p.y/156+.5f)*col;
  base=base*(scenery==3?V(.44f,.62f,1.1f):V(.85f,.88f,.95f));
  return far>0?lerp(base,horizon(d),far):base;
 }
 const V*rgb=&samples[t.ofs];
 if(m>=7||m==2)return rgb[0];
 float du=sat(u)*t.nx,dv=sat(v)*t.ny;
 int i=min(int(du),max(0,t.nx-1)),j=min(int(dv),max(0,t.ny-1));
 int k=t.nx!=0,l=t.ny!=0?t.nx+1:0;rgb+=i+j*(t.nx+1);
 V b=lerp(lerp(rgb[0],rgb[k],du-i),lerp(rgb[l],rgb[l+k],du-i),dv-j);
 if(m==3){
  float a=dot(p,t.grain),q=dot(p,cross(t.grain,t.n)),r=q*31+noise(a*.36f,q*3.3f)*1.4f;
  b=b*(.58f+.48f*noise(a*.54f,r)+.30f*noise(a*.27f,q*6.3f));
 }
 if(m==6)b=b*(.84f+.25f*noise((p.x+p.y)*14,p.z*14)+.06f*noise(p.x,p.z));
 if(m==4||m==5){
  float nd=dot(d,t.n);
  V r=d-t.n*(nd*2);
  b=b+horizon(r)*((m==5?.27f:.066f)+.16f*powf(1-abs(nd),4))+V(1,.61f,.29f)*(sunStrength*.71f*powf(sat(dot(r,sun)),130));
 }
 return b;
}
int glassOffset;
inline V trace(V cam,V d,float &depth,const RTCRayHit8& packet,int lane){
 depth=100000.f;
 RTCRayHit hit;
 hit.hit.geomID=packet.hit.geomID[lane];hit.hit.primID=packet.hit.primID[lane];
 hit.hit.u=packet.hit.u[lane];hit.hit.v=packet.hit.v[lane];
 hit.ray.tfar=packet.ray.tfar[lane];
 if(hit.hit.geomID==RTC_INVALID_GEOMETRY_ID)return horizon(d);
 depth=hit.ray.tfar;bool glass=hit.hit.geomID==1;V r;float fac=0;
 if(glass){
  hit.ray={cam.x,cam.y,cam.z,.24f,d.x,d.y,d.z,0,depth,3,0,0};
  auto n=faces[glassOffset+hit.hit.primID].n;float nd=dot(d,n);
  r=horizon(d-n*(2*nd));fac=(idx==8?.29f:.17f)+.65f*powf(sat(1-abs(nd)),4);
  hit.ray.tnear=hit.ray.tfar+.004f;hit.ray.tfar=400;hit.ray.mask=1;hit.hit.geomID=RTC_INVALID_GEOMETRY_ID;
  rtcIntersect1(scene,&hit);
  if(hit.hit.geomID==RTC_INVALID_GEOMETRY_ID)return lerp(horizon(d),r,fac);
 }
 V p=cam+d*hit.ray.tfar;
 auto&t=faces[hit.hit.primID];
 V b=surface(p,d,t,hit.hit.u,hit.hit.v);
 if(t.mat>=7&&t.mat<=9){
    float far=curve((len(p)-45)/36)*curve((d.z+.2f)*6);
    if(far>0)b=lerp(b,horizon(d),far);
 }
 if(glass)b=lerp(b*V(.91f,.9f,.89f),r,fac)+V(.021f,.009f,.003f)*(idx==19?2.3f:1.f);
 return b;
}
int width,height; bool vertical=false;
struct Shot{int sky;float left,right,from,to,rad,offset,aim;};
Shot shots[]={
 {0,-34,30,4.9,10.1,1.14,.40,.48},{1,42,-22,4.5,8,1.08,.395,.47},{3,-32,27,6,3.8,1.12,.595,.47},{2,39,-18,9,4,1.06,.55,.44},
 {0,-26,29,4,15,1.11,.44,.48},{1,38,-27,7,3,1.12,.49,.47},{2,-33,26,6,8,1.09,.48,.52},{0,46,-18,8,3.8,1.10,.427,.51},
 {0,-32,18,7.2,12.3,1.08,.485,.429},{2,-20,38,6,23,1.23,.48,.47},{0,36,-23,3,6,1.13,.42,.46},{1,-19,24,4,6,1.1,.37,.49},
 {0,49,-28,6,3,1.13,.44,.47},{2,-39,28,9,5,1.04,.46,.42},{0,41,-16,32,7,1.18,.43,.51},{1,-31,33,6,13,1.08,.49,.44},
 {2,-16,43,10,47,1.07,.53,.4},{0,38,-25,6,14,1.12,.39,.47},{1,-33,29,17,5,1.1,.44,.44},{3,47,5,6,11,1.06,.66,.47},
 {0,-30,28,4.5,7,1.04,.48,.465},{3,29,-22,3.7,2.5,1.03,.635,.428}};
Shot shot;
double secondsNow(){return omp_get_wtime();}
void frame(float time,int tick){
 static vector<float> depthA(width*height),depthB(width*height); static Tex last;static vector<V> work(width*height);
 static V oldRight,oldDown,oldDir,oldCam;
 static float oldDx,oldDy;
 static bool first=true;
 float jx=fmodf((tick+9)*.754877666f,1.f)-.5f,jy=fmodf((tick+9)*.569840296f,1.f)-.5f;
 if(first){last.w=width;last.h=height;last.p.resize(width*height);}

 float t=time-.032f*sinf(6.28318f*time),f=width*.92f;
 if(vertical){
   f=width*1.47f;
   t=.125f+t*.75f;
 }
 float a=(shot.left+(shot.right-shot.left)*t)*M_PI/180;
 float diag=max(max(W,D*.8f)*1.58f,H*2.35f);
 float distance=diag*shot.rad*(1.112f-.095f*t);
 if(idx==6||idx==7||idx==9||idx==14||idx==15||idx==18||idx==19) distance*=1.108f;
 if(idx==5||idx==10)distance*=1.095f;
 if(idx==16)distance*=.966f;
 if(vertical){
   const float ranges[20]={40.f,55.f,47.f,60.f,40.f,29.f,34.f,33.f,67.f,45.f,20.f,17.f,22.f,68.f,60.f,62.f,100.f,44.f,49.f,74.f};
   distance=ranges[idx]*(1.085f-.14f*t);
 }
 V camera(sin(a)*distance,-cos(a)*distance,shot.from+(shot.to-shot.from)*t);
 V target(0,0,H*shot.aim+(shot.to-shot.from>4?.5f*t:0)+(vertical?distance*.044f:0)); 
 if(idx==8){if(!vertical)target.y=-.77f;vistaView(t,camera,target,f,width);}
 V dir=unit(target-camera),xaxis=unit(cross(dir,V(0,0,1))),yaxis=cross(dir,xaxis);
 static vector<unsigned char> pix(width*height*3);
 int sw=width/8,sh=height/8; static vector<V> glow(sw*sh),pass(sw*sh);
 #pragma omp parallel for schedule(dynamic,4)
 for(int y=0;y<height;y++){
  V along=dir*f+yaxis*(y+jy+.5f-height*.5f);
  RTCIntersectArguments args;
  rtcInitIntersectArguments(&args);
  args.flags=RTC_RAY_QUERY_FLAG_COHERENT;
  alignas(32) int valid[8]={-1,-1,-1,-1,-1,-1,-1,-1};
  for(int col=0;col<width;col+=8){
   RTCRayHit8 rays;
   for(int u=0;u<8;u++){
    V d=unit(along+xaxis*(col+u+jx+.5f-width*.5f));
    rays.ray.org_x[u]=camera.x;rays.ray.org_y[u]=camera.y;rays.ray.org_z[u]=camera.z;
    rays.ray.dir_x[u]=d.x;rays.ray.dir_y[u]=d.y;rays.ray.dir_z[u]=d.z;
    rays.ray.tnear[u]=.24f;rays.ray.tfar[u]=400;rays.ray.mask[u]=3;
    rays.ray.id[u]=0;rays.ray.flags[u]=0;rays.ray.time[u]=0;
    rays.hit.geomID[u]=RTC_INVALID_GEOMETRY_ID;rays.hit.primID[u]=0;
    rays.hit.u[u]=rays.hit.v[u]=0;
   }
   rtcIntersect8(valid,scene,&rays,&args);
   for(int u=0;u<8;u++){
   int x=col+u;
   V d(rays.ray.dir_x[u],rays.ray.dir_y[u],rays.ray.dir_z[u]);
   float z;
   V c=trace(camera,d,z,rays,u);depthB[y*width+x]=z;
   // History is reprojected from real depths. Limit residuals on newly exposed surfaces.
   if(!first){
    V a=camera-oldCam+d*z;
    float k=f/dot(a,oldDir);
    float sx=dot(a,oldRight)*k+width*.5f-.5f-oldDx,sy=dot(a,oldDown)*k+height*.5f-.5f-oldDy;
    if(sx>=0&&sy>=0&&sx<width-1&&sy<height-1){
      V b=last.get(sx/(width-1.001f),sy/(height-1.001f));
      V diff=b-c;
      float err=abs(diff.y)+.24f*abs(diff.x)+.14f*abs(diff.z);
      float keep=.62f-.46f*curve((err-.117f)*2.1f);
      int p=int(sy)*width+int(sx);
      float expected=len(a);
      float dz=max(max(abs(depthA[p]-expected),abs(depthA[p+1]-expected)),max(abs(depthA[p+width]-expected),abs(depthA[p+width+1]-expected)));
      if(dz>expected*.018f)keep*=.055f;
      c=c+diff*keep;
    }
   }
   work[x+width*y]=c;
   }
  }
 }
 // Wide halation for the lamps, sun and bright sky. Blur on an eighth-scale linear image.
 #pragma omp parallel for
 for(int y=0;y<sh;y++)for(int x=0;x<sw;x++){
  V sum;
  for(int j=0;j<8;j++)for(int k=0;k<8;k++){
    V v=work[(y*8+j)*width+x*8+k];
    sum=sum+v*sat((v.x+v.y*.6f-.56f)*1.7f);
  }
  glow[y*sw+x]=sum/64;
 }
 for(int step: {1,2,3}){
   #pragma omp parallel for
   for(int y=0;y<sh;y++)for(int x=0;x<sw;x++){
    V sum;
    for(int k=-2;k<=2;k++){sum=sum+glow[y*sw+clamp(x+k*step,0,sw-1)]*(3-abs(k));}
    pass[y*sw+x]=sum/9;
   }
   #pragma omp parallel for
   for(int y=0;y<sh;y++)for(int x=0;x<sw;x++){
    V sum;
    for(int k=-2;k<=2;k++){sum=sum+pass[clamp(y+k*step,0,sh-1)*sw+x]*(3-abs(k));}
    glow[y*sw+x]=sum/9;
   }
 }
 #pragma omp parallel for
 for(int y=0;y<height;y++){
  for(int x=0;x<width;x++){
   float u=clamp((x-3.5f)/8,0.f,sw-1.001f),v=clamp((y-3.5f)/8,0.f,sh-1.001f);
   int i=u,j=v;V *s=&glow[j*sw+i];V g=lerp(lerp(s[0],s[1],u-i),lerp(s[sw],s[sw+1],u-i),v-j);
   V c=work[x+width*y]+g*V(.163f,.14f,.133f);
   float px=x+.5f-width*.5f;
   float dy=(y-height*.5f)/height,dx=px/width;
   c=c*(1.036f-.78f*dx*dx-.94f*dy*dy);
   c=c+V(.0035f,.0045f,.008f);
   c=lerp(c,V(1,1,1)*dot(c,V(.25f,.62f,.13f)),.052f);
   auto channel=[](float a){
    a=max(0.f,a-.0045f);
    return uint8_t(min(255.f,255.f*sqrtf(a<.625f?a:.625f+.375f*(a-.625f)/(a-.25f))));
   };
   auto q=&pix[3*(x+width*y)];q[0]=channel(c.x);q[1]=channel(c.y);q[2]=channel(c.z);
  }
 }
 oldRight=xaxis;oldDown=yaxis;oldCam=camera;oldDir=dir;oldDx=jx;oldDy=jy;first=false;
 last.p.swap(work);depthA.swap(depthB);
 if(tick>=0)fwrite(pix.data(),1,pix.size(),stdout);
}
int main(int argc,char**argv){
 if(argc<6){cerr<<"cinema id width count start end [quick]"<<endl;return 1;}
 idx=atoi(argv[1]);width=atoi(argv[2]);height=width/2;int count=atoi(argv[3]);
 float from=atof(argv[4]),to=atof(argv[5]);quick=argc>6?atoi(argv[6]):0;
 if(width<16||width%8||idx<0||idx>=22||count<1)return 2;
 vertical=argc>7&&atoi(argv[7])==1;
 if(vertical){
   if(idx>=20||width%72!=0)return 3;
   height=width*16/9;
 }
 shot=shots[idx];
 if(vertical){
   if(idx==0){shot.left=-21;shot.right=24;shot.offset=.36f;shot.from=3;shot.to=9;}
   if(idx==1){shot.left=34;shot.right=-5;shot.from=4;shot.to=6;shot.offset=.26f;}
   if(idx==2){shot.left=-13;shot.right=23;shot.from=3;shot.to=7;shot.offset=.71f;}
   if(idx==4){shot.left=-24;shot.right=19;shot.offset=.34f;}
   if(idx==8){shot.left=-23;shot.right=17;shot.from=4;shot.to=12;shot.offset=.30f;}
   if(idx==17){shot.offset=.345f;shot.left=26;shot.right=-18;shot.to=10;}
   if(idx==18){shot.left=-35;shot.right=22;shot.from=16;shot.to=6;shot.offset=.56f;}
   if(idx==19){shot.left=50;shot.right=12;shot.offset=.63f;shot.from=5;shot.to=13;}
 }
 scenery=shot.sky;skyPos=shot.offset;
 if(idx==8){
  if(getenv("CABIN_VIEW"))vistaAngle=atoi(getenv("CABIN_VIEW"));
  if(vistaAngle==7)scenery=3;
  if(vistaAngle==6)skyPos=1.31f;
 }
 string back[]={"dawn","rain","gold","night"};
 sky.load(back[scenery]);dirt.load("earth");
 sun=unit(V(-.43f,.93f,.154f));
 if(idx==4||idx==10||idx==13||idx==17)flipX=-1;
 if(scenery==0){sun=unit(V(flipX*sinf((.287f-skyPos)*skyWidth),cosf((.287f-skyPos)*skyWidth),.14));}
 if(scenery==1){sun=unit(V(-1,.24,.13));sunStrength=.71f;ambientStrength=.94f;}
 if(scenery==2){sun=unit(V(flipX,-.44,.22));sunStrength=1.1;ambientStrength=1.06f;skyRise=.74f;sunStrength=.83f;lightStrength=.65f;}
 if(scenery==3){sun=unit(V(.65,.93,.29));sunStrength=.055f;ambientStrength=.54f;skyRise=.783f;ambientStrength=.66f;lightStrength=1.7f;}
 if(idx==8){
  if(scenery!=3){ambientStrength*=1.34;lightStrength*=.81;}
  if(vistaAngle==6)sun=unit(V(-.227,-.974,.088));
  if(vistaAngle>=3&&vistaAngle<=5){ambientStrength=1.29;sun=unit(V(-.5,-.98,.36));sunStrength=.54;lightStrength=.265;}
 }
 double z=secondsNow();loadModel();
 glassOffset=plantEnd+320*320*2;
 cerr<<"model loaded "<<secondsNow()-z<<endl;
 bake();cerr<<"baked "<<idx<<" in "<<secondsNow()-z<<endl;
 z=secondsNow();for(int i=quick?0:-5;i<count;i++)frame(from+(to-from)*max(0,i)/max(1,count-1),i);
 cerr<<idx<<" frame avg: "<<(secondsNow()-z)/count<<"s "<<count<<" frames"<<endl;
}
