let wasmPromise;
function getWasm(){return wasmPromise??=fetch('/product.wasm').then(r=>{if(!r.ok)throw Error('Wasm');return r.arrayBuffer()}).then(b=>WebAssembly.instantiate(b,{})).then(r=>r.instance.exports)}
export function mountViewer(canvas,fallback,variant,crust,extras=[],initial={}){
 let disposed=false,frame=0,gl,program,buffer,n=0,observer,drag=null,vx=0,vy=0,yaw=initial.yaw??.35,pitch=initial.pitch??.8,targetPitch=initial.pitch??.8,zoom=initial.zoom??1,tilted=false,last=0,visible=true;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const handlers=[];const on=(el,t,f,opt)=>{el.addEventListener(t,f,opt);handlers.push(()=>el.removeEventListener(t,f,opt))};
 const shader=(type,src)=>{let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s};
 function draw(){frame=0;if(disposed||!gl||!n||!visible)return;
  let now=performance.now(),dt=Math.min(32,now-(last||now));last=now;
  if(!drag&&!reduced){yaw+=vx*dt;pitch+=vy*dt;vx*=Math.pow(.90,dt/16);vy*=Math.pow(.90,dt/16)}
  pitch+=(targetPitch-pitch)*.20;
  const dpr=Math.min(2,devicePixelRatio||1),w=Math.max(1,Math.round(canvas.clientWidth*dpr)),h=Math.max(1,Math.round(canvas.clientHeight*dpr));
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(program);
  gl.uniform2f(gl.getUniformLocation(program,'angles'),yaw,pitch);
  gl.uniform2f(gl.getUniformLocation(program,'scale'),.86*zoom*Math.min(1,h/w),.86*zoom*Math.min(1,w/h));
  gl.drawArrays(gl.TRIANGLES,0,n);
  if(Math.abs(vx)+Math.abs(vy)>.00003||Math.abs(targetPitch-pitch)>.001)request();
 }
 function request(){if(!frame&&!disposed&&visible)frame=requestAnimationFrame(draw)}
 try{
  gl=canvas.getContext('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:true});if(!gl)throw Error('WebGL indisponible');
  let vs=shader(gl.VERTEX_SHADER,`#version 300 es
  in vec3 p;in vec3 normal;in vec3 color;uniform vec2 angles;uniform vec2 scale;out vec3 col;out vec3 pos;
  vec3 rot(vec3 v){float a=angles.x,b=angles.y;vec3 q=vec3(cos(a)*v.x+sin(a)*v.z,v.y,-sin(a)*v.x+cos(a)*v.z);return vec3(q.x,cos(b)*q.y-sin(b)*q.z,sin(b)*q.y+cos(b)*q.z);}
  void main(){vec3 q=rot(p);vec3 n=normalize(rot(normal));float l=.48+.52*abs(dot(n,normalize(vec3(-.45,.8,.4))));col=color*l;pos=p;gl_Position=vec4(q.xy*scale,-q.z*.35,1.0);}`);
  let fs=shader(gl.FRAGMENT_SHADER,`#version 300 es
  precision highp float;in vec3 col;in vec3 pos;out vec4 frag;
  float hash(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
  float noise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
  void main(){float grain=noise(pos*115.);float toast=noise(pos*29.);float detail=.82+.20*grain+.12*toast;frag=vec4(col*detail,1.);}`);
  program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Shader');
  buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.useProgram(program);
  for(let [name,offset] of [['p',0],['normal',12],['color',24]]){let loc=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,3,gl.FLOAT,false,36,offset)}
  gl.enable(gl.DEPTH_TEST);
  getWasm().then(w=>{if(disposed)return;n=w.generate(variant,crust,extras.reduce((m,e)=>m|(1<<['Pepperoni','Champignons','Poivrons','Fromage'].indexOf(e)),0));gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(w.memory.buffer,w.vertices(),n*9),gl.STATIC_DRAW);canvas.hidden=false;if(fallback)fallback.hidden=true;request()}).catch(()=>{canvas.hidden=true;if(fallback)fallback.hidden=false});
  on(canvas,'pointerdown',e=>{drag={x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,t:performance.now()};vx=vy=0;canvas.setPointerCapture(e.pointerId)});
  on(canvas,'pointermove',e=>{if(!drag)return;let t=performance.now(),dt=Math.max(8,t-drag.t),dx=e.clientX-drag.x,dy=e.clientY-drag.y;yaw+=dx*.009;pitch=Math.max(.15,Math.min(1.45,pitch+dy*.006));targetPitch=pitch;vx=dx*.009/dt;vy=dy*.006/dt;drag={...drag,x:e.clientX,y:e.clientY,t};request()});
  const release=()=>{if(!drag)return;drag=null;if(reduced)vx=vy=0;request()};
  on(canvas,'pointerup',release);on(canvas,'pointercancel',release);
  on(canvas,'keydown',e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' ','r','R','+','-'].includes(e.key))return;e.preventDefault();if(e.key==='ArrowLeft')yaw-=.2;if(e.key==='ArrowRight')yaw+=.2;if(e.key==='ArrowUp')pitch=targetPitch=Math.max(.15,pitch-.15);if(e.key==='ArrowDown')pitch=targetPitch=Math.min(1.45,pitch+.15);if(e.key===' ')toggle();if(e.key.toLowerCase()==='r')reset();if(e.key==='+')zoom=Math.min(1.3,zoom+.1);if(e.key==='-')zoom=Math.max(.6,zoom-.1);request()});
  on(canvas,'webglcontextlost',e=>{e.preventDefault();canvas.hidden=true;if(fallback)fallback.hidden=false});
  observer=new IntersectionObserver(es=>{visible=es[0].isIntersecting;if(visible)request()});observer.observe(canvas);
  const resize=new ResizeObserver(request);resize.observe(canvas);handlers.push(()=>resize.disconnect());
 }catch(e){canvas.hidden=true;if(fallback)fallback.hidden=false}
 function toggle(){tilted=!tilted;targetPitch=tilted?1.4:.8;if(reduced)pitch=targetPitch;request()}
 function reset(){yaw=.35;pitch=targetPitch=.8;zoom=1;vx=vy=0;tilted=false;request()}
 return {toggle,reset,zoomBy(d){zoom=Math.max(.6,Math.min(1.3,zoom+d));request()},getState(){return {yaw,pitch,zoom}},dispose(){disposed=true;cancelAnimationFrame(frame);observer?.disconnect();handlers.forEach(f=>f());if(gl){gl.deleteBuffer(buffer);gl.deleteProgram(program)}}};
}

