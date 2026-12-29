// Intel Open Image Denoise 1.x backend for builds of Cycles without denoising.
#include <cstdio>
#include <cstdlib>
#include <vector>
#include <algorithm>
extern "C" {
void *oidnNewDevice(int);
void oidnCommitDevice(void*);
void oidnSetDevice1i(void*, const char*, int);
void *oidnNewFilter(void*,const char*);
void oidnSetSharedFilterImage(void*,const char*,void*,int,size_t,size_t,size_t,size_t,size_t);
void oidnSetFilter1b(void*,const char*,bool);
void oidnCommitFilter(void*);
void oidnExecuteFilter(void*);
int oidnGetDeviceError(void*,const char**);
void oidnReleaseFilter(void*);
void oidnReleaseDevice(void*);
}
int main(int argc,char**argv){
 if(argc!=3)return 1;
 size_t w=atoi(argv[1]),h=atoi(argv[2]),n=w*h*3;
 std::vector<unsigned char> buf(n);
 if(fread(buf.data(),1,n,stdin)!=n)return 1;
 std::vector<float> pixels(n),out(n);
 for(size_t i=0;i<n;i++)pixels[i]=buf[i]/255.f;
 auto dev=oidnNewDevice(0);oidnSetDevice1i(dev,"numThreads",3);oidnCommitDevice(dev);
 auto f=oidnNewFilter(dev,"RT");
 oidnSetSharedFilterImage(f,"color",pixels.data(),3,w,h,0,0,0);
 oidnSetSharedFilterImage(f,"output",out.data(),3,w,h,0,0,0);
 oidnSetFilter1b(f,"srgb",true);
 oidnCommitFilter(f);oidnExecuteFilter(f);
 const char* err=nullptr;if(oidnGetDeviceError(dev,&err)!=0){fprintf(stderr,"%s",err);return 1;}
 for(size_t i=0;i<n;i++)buf[i]=std::clamp(.5f+255.f*(.958f*out[i]+.042f*pixels[i]),0.f,255.f);
 fwrite(buf.data(),1,n,stdout);
 oidnReleaseFilter(f);oidnReleaseDevice(dev);
}
