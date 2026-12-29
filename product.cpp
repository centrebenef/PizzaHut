#include <stdint.h>
#ifndef __wasm__
#include <cmath>
#include <cstdio>
#include <cstdlib>
#endif
struct V { float x,y,z; };
struct C { float r,g,b; };
struct Vertex { V p,n; C c; };
static Vertex mesh[1200000];
static int count;
static float sn(float x) { while(x>3.14159265f)x-=6.2831853f; while(x< -3.14159265f)x+=6.2831853f; float q=x*x; return x*(1-q/6+q*q/120-q*q*q/5040+q*q*q*q/362880); }
static float cs(float x){return sn(x+1.5707963f);}
static V sub(V a,V b){return {a.x-b.x,a.y-b.y,a.z-b.z};}
static V cross(V a,V b){return {a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
static float root(float a){return __builtin_sqrtf(a);}
static void tri(V a,V b,V c,C col){if(count+3>=1200000)return; V n=cross(sub(b,a),sub(c,a)); float l=root(n.x*n.x+n.y*n.y+n.z*n.z);if(l<.00001f)return;n={n.x/l,n.y/l,n.z/l};mesh[count++]={a,n,col};mesh[count++]={b,n,col};mesh[count++]={c,n,col};}
static unsigned seed;
static float rnd(){seed=1664525*seed+1013904223;return (seed>>8)/16777216.f;}
static V polar(float r,float a,float y){return {r*cs(a),y,r*sn(a)};}
static void disc(float x,float z,float y,float r,float h,C col){
 const int N=14; for(int i=0;i<N;i++){float a=6.2831853f*i/N,b=6.2831853f*(i+1)/N; V p={x+r*cs(a),y,z+r*sn(a)},q={x+r*cs(b),y,z+r*sn(b)},u={p.x,y+h,p.z},v={q.x,y+h,q.z};tri(p,u,v,col);tri(p,v,q,col);tri({x,y+h*1.35f,z},v,u,col);}
}
extern "C" int generate(int variant,int crust,int extras=0){
 count=0;seed=8451+variant*211; const float pi=6.2831853f;
 float height=crust==1?.22f:crust==2?.07f:.15f;
 for(int i=0;i<96;i++){
  float a=pi*i/96,b=pi*(i+1)/96;
  float ra=1+.014f*sn(7*a)+.009f*sn(13*a),rb=1+.014f*sn(7*b)+.009f*sn(13*b);
  for(int j=0;j<10;j++){
   float u=pi*j/10,v=pi*(j+1)/10;
   auto pt=[&](float ang,float rad,float t){return polar(rad*(.89f+.11f*cs(t)),ang,height*.5f+height*.65f*sn(t));};
   V p=pt(a,ra,u),q=pt(b,rb,u),r=pt(b,rb,v),s=pt(a,ra,v);
   float k=.82f+.2f*rnd(); C c={.75f*k,.36f*k,.105f*k};tri(p,q,r,c);tri(p,r,s,c);
  }
  C sauce={.58f,.12f,.045f};tri(polar(.9f,a,height*.45f),polar(.9f,b,height*.45f),polar(.9f,b,0),sauce);tri(polar(.9f,a,height*.45f),polar(.9f,b,0),polar(.9f,a,0),sauce);
  for(int j=0;j<12;j++){
   float r0=.88f*j/12,r1=.88f*(j+1)/12;
   float y=height*.55f;float k=.82f+.18f*rnd(); C c={.98f*k,.73f*k,.34f*k};
   V p=polar(r0,a,y),q=polar(r1,a,y+.008f*rnd()),r=polar(r1,b,y+.008f*rnd()),s=polar(r0,b,y);tri(p,r,q,c);tri(p,s,r,c);
  }
 }
 for(int i=0;i<90;i++){float a=rnd()*pi,r=root(rnd())*.82f;V p=polar(r,a,height*.56f);float d=.008f+rnd()*.018f;disc(p.x,p.z,p.y,d,.008f,{.68f,.36f,.10f});}
 int n=variant==2||variant==6?0:variant==0?24:variant==5?22:10;
 for(int i=0;i<n;i++){
  float a=i*2.39996f,r=.74f*root((i+.5f)/n);V p=polar(r,a,height*.62f);
  float d=.075f+.022f*rnd();
  C c=variant==3||variant==4?C{.70f,.43f,.22f}:C{.72f+.12f*rnd(),.13f,.065f};
  disc(p.x,p.z,p.y,d,.018f,c);
 }
 if(variant==1||variant==3||variant==4||variant==5||variant==6){
  for(int i=0;i<32;i++){
   V p=polar(.76f*root(rnd()),rnd()*pi,height*.69f);
   C c;
   if(variant==6)c=i%4==0?C{.20f,.16f,.18f}:i%4==1?C{.20f,.43f,.12f}:i%4==2?C{.72f,.22f,.13f}:C{.57f,.37f,.25f};
   else if(variant==1)c=i%3==0?C{.18f,.42f,.11f}:i%3==1?C{.50f,.23f,.34f}:C{.52f,.37f,.24f};
   else c=i%2?C{.54f,.31f,.18f}:C{.51f,.24f,.32f};
   disc(p.x,p.z,p.y,.024f+rnd()*.027f,.022f,c);
  }
 }
 for(int j=0;j<4;j++)if(extras&(1<<j))for(int i=0;i<9;i++){
  V p=polar(.72f*root(rnd()),rnd()*pi,height*.8f);
  C c=j==0?C{.8f,.15f,.07f}:j==1?C{.55f,.36f,.22f}:j==2?C{.20f,.46f,.12f}:C{.98f,.78f,.38f};
  disc(p.x,p.z,p.y,j==0?.085f:.035f,.018f,c);
 }
 return count;
}
extern "C" uintptr_t vertices(){return (uintptr_t)mesh;}
#ifndef __wasm__
int main(int argc,char**argv){
 int variant=argc>1?atoi(argv[1]):0; int crust=argc>2?atoi(argv[2]):0;generate(variant,crust);
 const int W=700,H=500; static float depth[W*H]; static unsigned char pix[W*H*4];
 for(int i=0;i<W*H;i++)depth[i]=-100;
 float ca=.93937f,sa=.3429f,ct=.70f,st=.71414f;
 struct P{float x,y,z;}; auto proj=[&](V v){float x=v.x*ca-v.z*sa,z=v.x*sa+v.z*ca;return P{W*.5f+x*215,H*.52f+(z*ct-v.y*st)*215,z*st+v.y*ct};};
 for(int t=0;t<count;t+=3){P a=proj(mesh[t].p),b=proj(mesh[t+1].p),c=proj(mesh[t+2].p);float den=(b.y-c.y)*(a.x-c.x)+(c.x-b.x)*(a.y-c.y);if(fabs(den)<.001)continue;
 int x0=(int)fmax(0,fmin(a.x,fmin(b.x,c.x))),x1=(int)fmin(W-1,fmax(a.x,fmax(b.x,c.x)));
 int y0=(int)fmax(0,fmin(a.y,fmin(b.y,c.y))),y1=(int)fmin(H-1,fmax(a.y,fmax(b.y,c.y)));
 V n=mesh[t].n;float light=.50f+.50f*fabs(n.y*.78f-n.x*.35f+n.z*.20f);C col=mesh[t].c;
 for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){float u=((b.y-c.y)*(x-c.x)+(c.x-b.x)*(y-c.y))/den,v=((c.y-a.y)*(x-c.x)+(a.x-c.x)*(y-c.y))/den,w=1-u-v;if(u<0||v<0||w<0)continue;float z=u*a.z+v*b.z+w*c.z;int k=y*W+x;if(z<depth[k])continue;depth[k]=z;pix[k*4]=(unsigned char)fmin(255,255*col.r*light);pix[k*4+1]=(unsigned char)fmin(255,255*col.g*light);pix[k*4+2]=(unsigned char)fmin(255,255*col.b*light);pix[k*4+3]=255;}
 }
 FILE*f=fopen("render.rgba","wb");fwrite(pix,1,sizeof(pix),f);fclose(f);return 0;
}
#endif
