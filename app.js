{
const $=id=>document.getElementById(id), rnd=(a,b)=>a+Math.random()*(b-a), clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const nf=(v,d=0)=>v.toLocaleString('pt-BR',{minimumFractionDigits:d,maximumFractionDigits:d});
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- configuração salva ---------- */
const GAMES={valorant:['Valorant',.07],cs2:['CS2 / CS:GO',.022],hunt:['Hunt: Showdown',.0429718],apex:['Apex Legends',.022],ow2:['Overwatch 2',.0066],cod:['Call of Duty',.0066],fortnite:['Fortnite',.005555]};
const COLORS=['#d81e5b','#7b2ff2','#0b7fd6','#f0b400','#12a150'], XCOL=['#00e5a8','#ffffff','#ff2d55','#ffe600','#00c8ff','#111111'];
const cfg={mode:'gap',gapW:3.5,dist:9,spd:'mista',side:'ambos',n:30,aim:'fixa',style:'tres',size:.28,area:3.6,dur:60,
  game:'valorant',sens:.4,dpi:800,fov:103,xc:'#00e5a8',len:7,gap:3,th:2,dot:false,out:true,tc:'#d81e5b',vol:60,ads:'segurar',adsSens:100,arma:'mosin',visual:'completo',showfps:false,fs:false};
// pontos: quanto mais difícil a configuração, mais vale cada acerto
const near=(o,v)=>o[v]??1;
const rangeMul=(st,sz,ar,du)=>near({tres:1,um:1.15,reflexo:2.5},st)*near({.42:.7,.28:1,.16:1.6},sz)*near({2.2:.85,3.6:1,6:1.25},ar)*near({30:.95,60:1,120:1.1},du)*60/du;
const to50=v=>Math.min(30000,Math.max(0,Math.round(v/50)*50)); // o firestore.rules exige múltiplo de 50, até 30000
const headPts=r=>100*r.sp/4*(1+Math.max(0,-r.z-10.6)/52)*near({2:1.2,3.5:1,5:.9},cfg.gapW)*(cfg.side=='ambos'?1:.9);
let hist={};
try{const s=JSON.parse(localStorage.getItem('mira-v1')||'{}');const base={...cfg};for(const k in s.cfg)if(k=='gun'||k in base&&(typeof s.cfg[k]==typeof base[k]||k=='dist'&&s.cfg[k]=='varia'))cfg[k]=s.cfg[k];
 if(!COLORS.includes(cfg.tc))cfg.tc=base.tc;if(!XCOL.includes(cfg.xc))cfg.xc=base.xc;for(const k of['len','gap','th','sens','dpi','fov','vol','adsSens'])if(!Number.isFinite(cfg[k]))cfg[k]=base[k];
 if(cfg.gun===false&&!s.cfg.arma)cfg.arma='nenhuma';delete cfg.gun;hist=s.hist||{};
 if(!s.v)for(const k in hist)if(k.startsWith('range|')){const p=k.split('|');hist[k]=hist[k].map(v=>to50(v*rangeMul(p[1],p[2],p[3],+p[4])))} // recordes antigos na escala nova
}catch{}
const save=()=>{try{localStorage.setItem('mira-v1',JSON.stringify({cfg,hist,v:2}))}catch{}};
const SPD={lenta:[2,3.5],media:[3.5,5.5],rapida:[5.5,8],mista:[2,8]};
const OPTS={
 gap:[
  ['aim','Mira',[['fixa','Travada no vão'],['livre','Livre no mouse']]],
  ['spd','Velocidade do boneco',[['lenta','Lenta'],['media','Média'],['rapida','Rápida'],['mista','Misturada']]],
  ['dist','Distância do boneco',[[9,'Perto'],[14,'Média'],[22,'Longe'],['varia','Varia']]],
  ['gapW','Largura do vão',[[2,'Estreito'],[3.5,'Médio'],[5,'Largo']]],
  ['side','Vem de qual lado',[['ambos','Os dois'],['esq','Esquerda'],['dir','Direita']]],
  ['n','Bonecos por rodada',[[15,'15'],[30,'30'],[50,'50']]]],
 range:[
  ['style','Como aparecem',[['tres','Três juntos'],['um','Um por vez'],['reflexo','Somem rápido']]],
  ['size','Tamanho',[[.42,'Grande'],[.28,'Médio'],[.16,'Pequeno']]],
  ['area','Área',[[2.2,'Fechada'],[3.6,'Média'],[6,'Aberta']]],
  ['dur','Duração',[[30,'30 s'],[60,'60 s'],[120,'2 min']]]]};
const KEYS={gap:['aim','spd','gapW','dist','side','n'],range:['style','size','area','dur']}; // não mudar a ordem: é a chave dos recordes salvos
const keyOf=()=>cfg.mode+'|'+KEYS[cfg.mode].map(k=>cfg[k]).join('|');

/* ---------- matrizes ---------- */
const mul=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o};
const T=(x,y,z)=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,x,y,z,1]);
const S=(x,y,z)=>new Float32Array([x,0,0,0,0,y,0,0,0,0,z,0,0,0,0,1]);
const Rx=a=>{const c=Math.cos(a),s=Math.sin(a);return new Float32Array([1,0,0,0,0,c,s,0,0,-s,c,0,0,0,0,1])};
const Ry=a=>{const c=Math.cos(a),s=Math.sin(a);return new Float32Array([c,0,-s,0,0,1,0,0,s,0,c,0,0,0,0,1])};
const Rz=a=>{const c=Math.cos(a),s=Math.sin(a);return new Float32Array([c,s,0,0,-s,c,0,0,0,0,1,0,0,0,0,1])};
const M=(...m)=>m.reduce(mul);
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]], dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], norm=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)};
const at=(m,p)=>[0,1,2].map(r=>m[r]*p[0]+m[4+r]*p[1]+m[8+r]*p[2]+m[12+r]);
const seg=(a,b,rx,rz=rx)=>{const d=sub(b,a),x=norm(cross(d,[0,0,1])),z=norm(cross(x,d));return new Float32Array([x[0]*rx,x[1]*rx,x[2]*rx,0,d[0],d[1],d[2],0,z[0]*rz,z[1]*rz,z[2]*rz,0,a[0],a[1],a[2],1])};
const hex=h=>[1,3,5].map(i=>(parseInt(h.slice(i,i+2),16)/255)**2.2);

/* ---------- WebGL ---------- */
const cv=$('gl'), gl=cv.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'});
const VS=`#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec3 n;uniform mat4 Mo,VP,LP;out vec3 w,N;out vec4 l;
void main(){vec4 q=Mo*vec4(p,1.);w=q.xyz;N=transpose(inverse(mat3(Mo)))*n;l=LP*q;gl_Position=VP*q;}`;
const FS=`#version 300 es
precision highp float;precision highp sampler2DShadow;
in vec3 w,N;in vec4 l;out vec4 o;uniform vec3 C,E,L;uniform int P;uniform sampler2DShadow sh;uniform float fogOn;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float ln(float d,float t){float a=fwidth(d);return 1.-smoothstep(t,t+a*1.5,d);}
void main(){vec3 n=normalize(N),c=C,a=abs(n);vec2 u=a.y>.6?w.xz:a.x>.6?w.zy:w.xy;
 if(P==1){float r=floor(u.y/.48);vec2 b=vec2(u.x/1.1+mod(r,2.)*.5,u.y/.48),f=abs(fract(b)-.5);float m=max(ln((.5-f.x)*1.1,.014),ln((.5-f.y)*.48,.014));
  c*=.9+.18*h(floor(b));c*=.9+.2*ns(u*3.);c=mix(c,c*.62,m*.75);}
 if(P==2){vec2 b=u/1.6,f=abs(fract(b)-.5);float m=max(ln((.5-f.x)*1.6,.018),ln((.5-f.y)*1.6,.018));c*=.93+.12*h(floor(b));c*=.88+.24*ns(u*.7);c=mix(c,c*.7,m*.7);}
 if(P==3){c*=.93+.1*ns(u*.9)+.05*ns(u*5.);}
 if(P==4){float f=fract(u.y/.24);c*=.85+.25*h(vec2(floor(u.y/.24),3.));c=mix(c,c*.45,ln(min(f,1.-f)*.24,.008));}
 if(P==6){c=mix(c,vec3(.95,.87,.74),step(.5,fract(u.x/.9)));}
 float d=max(dot(n,L),0.),s=1.;vec3 q=l.xyz*.5+.5;
 if(all(greaterThan(q,vec3(0)))&&all(lessThan(q,vec3(1)))){s=0.;for(int i=0;i<4;i++)s+=texture(sh,vec3(q.xy+vec2(i&1,i>>1)*.0006-.0003,q.z-.0012))*.25;}
 vec3 am=mix(vec3(.50,.36,.25),vec3(.52,.66,.76),n.y*.5+.5)*(.82+.18*a.z);
 vec3 v=normalize(E-w);vec3 k=c*(am*.95+vec3(1.45,1.2,.92)*d*s);
 if(P==5){k=c*(.62+.75*(n.y*.35+n.z*.5+.3)*(.6+.4*s));k+=.35*pow(max(dot(reflect(-L,n),v),0.),24.);}
 if(P==7){float q=pow(max(dot(reflect(-L,n),v),0.),16.);k+=vec3(1.,.93,.8)*q*.55+vec3(.5,.68,.75)*.16*pow(1.-abs(dot(n,v)),3.);}
 if(P==8)k+=vec3(1.,.8,.6)*.16*pow(max(dot(reflect(-L,n),v),0.),10.);
 float f=fogOn*(1.-exp(-max(length(w-E)-18.,0.)*.016));k=mix(k,vec3(.62,.80,.86),f);
 o=vec4(pow(k/(1.+k*.18),vec3(.4545)),1);}`;
const FL=`#version 300 es
precision highp float;in vec3 w,N;out vec4 o;uniform vec3 C,E,L;uniform int P;
void main(){vec3 n=normalize(N),k=C*(.72+.34*dot(n,L)+.12*abs(n.z));
 if(P==2){vec2 f=abs(fract(w.xz/2.)-.5),a=fwidth(w.xz/2.);vec2 q=1.-smoothstep(vec2(0),a*1.5+.006,.5-f);k*=1.-.16*max(q.x,q.y)*exp(-length(w-E)*.05);}
 if(P==7)k+=.25*pow(max(dot(reflect(-L,n),normalize(E-w)),0.),16.);
 o=vec4(pow(k,vec3(.4545)),1);}`;
const SV=`#version 300 es
out vec2 u;void main(){u=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;gl_Position=vec4(u,.9999,1);}`;
const SF=`#version 300 es
precision highp float;in vec2 u;out vec4 o;uniform mat4 I;uniform vec3 L;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec4 a=I*vec4(u,1,1);vec3 d=normalize(a.xyz/a.w);float y=max(d.y,0.);
 vec3 c=mix(vec3(.80,.90,.88),vec3(.13,.47,.68),pow(y,.55));vec2 p=d.xz/(y+.18)*1.4;float n=ns(p)*.5+ns(p*2.1+3.)*.3+ns(p*4.7)*.2;
 c=mix(c,vec3(1,.97,.92),smoothstep(.52,.78,n)*.8*smoothstep(0.,.12,y));o=vec4(c,1);}`;
const DV=`#version 300 es
layout(location=0)in vec3 p;uniform mat4 Mo,LP;void main(){gl_Position=LP*Mo*vec4(p,1.);}`;
const DF=`#version 300 es
void main(){}`;
const prog=(v,f)=>{const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(h));gl.attachShader(p,h)}
 gl.linkProgram(p);const u={};for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const a=gl.getActiveUniform(p,i).name;u[a]=gl.getUniformLocation(p,a)}return{p,u}};
const mesh=(v,ix)=>{const a=gl.createVertexArray();gl.bindVertexArray(a);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.STATIC_DRAW);
 for(const i of[0,1]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,24,i*12)}
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(ix),gl.STATIC_DRAW);return{a,n:ix.length}};
let P1,P2L,PS,PD,BOX,BALL,TUBE,FB,ST;
const SUN=norm([-.45,.9,.38]);
function initGL(){
 P1=prog(VS,FS);P2L=prog(VS,FL);PS=prog(SV,SF);PD=prog(DV,DF);
 {const v=[],ix=[];for(let ax=0;ax<3;ax++)for(const s of[-1,1]){const b=v.length/6;for(const[i,j]of[[-1,-1],[1,-1],[1,1],[-1,1]]){const p=[0,0,0],n=[0,0,0];p[ax]=s*.5;n[ax]=s;p[(ax+1)%3]=i*.5;p[(ax+2)%3]=j*.5;v.push(...p,...n)}ix.push(b,b+1,b+2,b,b+2,b+3)}BOX=mesh(v,ix)}
 {const v=[],ix=[],A=28,B=18;for(let i=0;i<=B;i++)for(let j=0;j<=A;j++){const t=i/B*Math.PI,f=j/A*Math.PI*2,p=[Math.sin(t)*Math.cos(f),Math.cos(t),Math.sin(t)*Math.sin(f)];v.push(...p,...p);if(i<B&&j<A){const k=i*(A+1)+j;ix.push(k,k+1,k+A+1,k+1,k+A+2,k+A+1)}}BALL=mesh(v,ix)}
 {const v=[],ix=[],A=18;for(let j=0;j<=A;j++){const f=j/A*Math.PI*2,x=Math.cos(f),z=Math.sin(f);v.push(x,0,z,x,0,z,x,1,z,x,0,z);if(j<A)ix.push(j*2,j*2+1,j*2+2,j*2+1,j*2+3,j*2+2)}TUBE=mesh(v,ix)}
 ST=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,ST);gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,2048,2048);
 for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
 FB=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,FB);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,ST,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
 gl.enable(gl.DEPTH_TEST);
}
const lightM=cz=>{const z=SUN,x=norm(cross([0,1,0],z)),y=cross(z,x),c=[0,0,cz],r=20,d=28;return new Float32Array([x[0]/r,y[0]/r,-z[0]/d,0,x[1]/r,y[1]/r,-z[1]/d,0,x[2]/r,y[2]/r,-z[2]/d,0,-dot(x,c)/r,-dot(y,c)/r,dot(z,c)/d,1])};

/* ---------- cenário ---------- */
let world=[],dyn=[];
// na distância que varia, o muro fica perto e o boneco passa mais ou menos fundo atrás dele
const vary=()=>cfg.dist=='varia', wallD=()=>vary()?9:cfg.dist, backZ=()=>vary()?-27:-(cfg.dist+7);
const WH=2.9, EYE=1.6, HEADY=1.6;
const box=(x,y,z,sx,sy,sz,c,p=0,r=0)=>[BOX,M(T(x,y,z),Ry(r),S(sx,sy,sz)),hex(c),p];
const ball=(x,y,z,r,c,p=0,ry=r,rz=r)=>[BALL,M(T(x,y,z),S(r,ry,rz)),hex(c),p];
const palm=(x,z,h)=>{const o=[];let a=[x,0,z];for(let i=1;i<=6;i++){const t=i/6,b=[x+t*t*h*.16,h*t,z];o.push([TUBE,seg(a,b,.2-.07*t),hex('#8a6240'),0]);a=b}
 for(let i=0;i<9;i++){const f=i/9*6.283;let q=a;for(let k=1;k<=3;k++){const R=k*.95,b=[a[0]+Math.cos(f)*R,a[1]+.55-.27*(k-.6)**2,a[2]+Math.sin(f)*R];o.push([TUBE,seg(q,b,.05,.3-.07*k),hex(i%2?'#3c7a45':'#2f6a3e'),0]);q=b}}return o};
const crate=(x,z,s,r=0,y=0)=>[box(x,y+s/2,z,s,s,s,'#9c6b3c',4,r),box(x,y+s*.04,z,s*1.03,s*.09,s*1.03,'#6e4726',0,r),box(x,y+s*.96,z,s*1.03,s*.09,s*1.03,'#6e4726',0,r)];
const lite=()=>cfg.visual=='fps';
function buildLite(){
 const g=cfg.gapW,gap=cfg.mode=='gap',D=wallD(),zb=gap?backZ():-12,o=[box(0,-.5,-20,120,1,120,'#c9bda6',2)];
 for(const s of[-1,1]){o.push(box(s*14,2.4,zb/2+3,4,4.8,Math.abs(zb)+14,'#3b7f8a'));
  if(gap){const w=12-g/2;o.push(box(s*(g/2+w/2),WH/2,-D-.25,w,WH,.5,'#2a6672'),box(s*(g/2+.06),WH/2,-D-.25,.13,WH+.01,.52,'#f5d3a0'))}}
 o.push(gap?box(0,2.4,zb,28,4.8,.5,'#efe6d4'):box(0,2.5,-11.6,24,5,.4,'#1b5863'));world=o;
}
function build(){
 if(lite())return buildLite();
 const o=[box(0,-.5,-20,120,1,120,'#d8ad78',2)], g=cfg.gapW, D=wallD(), zb=cfg.mode=='gap'?backZ():-12;
 // cidade ao fundo
 [[-24,9,'#e3bd8c'],[-14,6.4,'#efd9b6'],[-5,8.6,'#dcae7a'],[6,6.8,'#f0dcbb'],[15,10,'#e0b682'],[26,7.5,'#ecd3ab']].forEach(([x,h,c],i)=>{const z=zb-13-(i%3)*4;o.push(box(x,h/2,z,9,h,7,c,3),box(x,h+.15,z,9.5,.35,7.5,'#f7e6c8'));for(let k=-1;k<2;k++)o.push(box(x+k*2.4,h-2,z+3.5,.9,1.4,.15,'#2b6470'))});
 o.push(box(-9.5,6.5,zb-20,3,13,3,'#e8c698',3),ball(-9.5,13,zb-20,1.9,'#1f8390',0,2.2),box(-9.5,11.6,zb-20,3.6,.4,3.6,'#f7e6c8'),ball(12,8.4,zb-19,3.6,'#1f8390'),box(12,4.2,zb-19,7.4,8.4,7,'#eccb9d',3));
 o.push(...palm(-17,zb-6,8),...palm(18,zb-7,9.5),...palm(4.5,zb-7.5,8.2));
 // prédios laterais
 for(const s of[-1,1]){const x=s*14;o.push(box(x,3.2,zb/2+3,4,6.4,Math.abs(zb)+14,s<0?'#e9c390':'#dcb07c',1),box(x,6.5,zb/2+3,4.5,.4,Math.abs(zb)+14.4,'#f7e3c0'));
  for(let k=0;k<3;k++){const z=-3.5-k*5;o.push(box(x-s*2,4.2,z,.14,1.5,1.1,'#1f7380',4),box(x-s*2.05,3.35,z,.3,.14,1.5,'#f7e3c0'))}
  o.push([BOX,M(T(x-s*2.9,2.9,-7),Rz(s*.32),S(2.1,.07,3.6)),hex(s<0?'#d8413f':'#1f8390'),0],box(x-s*2,1.15,-7,.16,2.3,1.5,'#7a4c2b',4))}
 if(cfg.mode=='gap'){
  for(const s of[-1,1]){const w=12-g/2,x=s*(g/2+w/2);o.push(box(x,WH/2,-D-.25,w,WH,.5,'#dba56c',1),box(x-s*.02,WH+.09,-D-.25,w+.1,.2,.7,'#f6dfb9'),box(x-s*.01,.14,-D-.25,w+.06,.28,.6,'#b27c4b'),
    box(s*(g/2+.16),WH/2,-D-.25,.34,WH-.02,.58,'#efcb98',3))}
  o.push(box(0,2.4,zb,28,4.8,.5,'#f6e8cf',3),box(0,.42,zb+.05,28,.84,.5,'#1f7380',3),box(0,4.9,zb,28.4,.25,.8,'#fff1d6'));
  o.push(...crate(-g/2-2.2,-D+1,1.1,.2),...crate(-g/2-3.5,-D+1.2,1.25,-.12),...crate(-g/2-2.8,-D+1.1,.85,.4,1.17),...crate(g/2+3.2,-D+1.1,1.3,.15));
  for(const[x,c]of[[g/2+1.7,'#1f7380'],[g/2+4.7,'#c8493b']])o.push([TUBE,M(T(x,0,-D+.8),S(.33,1,.33)),hex(c),0],[BALL,M(T(x,1,-D+.8),S(.33,.04,.33)),hex('#e8e0d0'),0],[TUBE,M(T(x,.33,-D+.8),S(.35,.05,.35)),hex('#e8e0d0'),0],[TUBE,M(T(x,.66,-D+.8),S(.35,.05,.35)),hex('#e8e0d0'),0]);
 }else{
  o.push(box(0,2.5,-11.6,17,5,.4,'#1b6672',3),box(0,5.1,-11.5,17.8,.35,.9,'#f6dfb9'),box(0,.18,-11.3,17.4,.36,.8,'#b27c4b'));
  for(const s of[-1,1])o.push(box(s*8.6,2.6,-11.5,.8,5.2,.9,'#e2b179',1),...crate(s*7.9,-9.7,1.05,s*.2));
  o.push(...crate(-9.2,-9.4,1.25,.1),...crate(9.3,-9.6,1.2,-.3));
 }
 world=o;
}

/* ---------- boneco ---------- */
let R=null, body=[];           // R: corredor atual; body: volumes do último quadro desenhado
const half=z=>cfg.gapW/2*-z/(wallD()+.5); // metade do trecho visível na profundidade z
function newRunner(){
 const [a,b]=SPD[cfg.spd], sp=rnd(a,b), dir=cfg.side=='esq'?1:cfg.side=='dir'?-1:Math.random()<.5?1:-1;
 const z=vary()?-rnd(10.6,23.6):-cfg.dist-1.6;
 return{dir,sp,z,x:-dir*(half(z)+.4+sp*rnd(.45,1.3)),ph:rnd(0,6),dead:0,shot:null,vis:false};
}
function pose(r){
 const lean=.05+r.sp*.026, A=Math.min(1,.38+r.sp*.085), bob=Math.abs(Math.sin(r.ph))*.025, LB=.69;
 const hy=HEADY-Math.cos(lean)*LB+bob-.0125, hx=-Math.sin(lean)*LB, up=[Math.sin(lean),Math.cos(lean)];
 const f=r.dead?Math.min(1,r.dead/.42)**2:0, root=M(T(r.x,0,r.z),S(r.dir,1,1),Rz(f*1.5));
 const pt=(x,y,z)=>at(root,[x,y,z]), al=(p,a,l)=>[p[0]+Math.sin(a)*l,p[1]-Math.cos(a)*l,p[2]];
 const c1=hex('#17343c'),c2=hex('#28525c'),c3=hex(cfg.tc),bt=hex('#1a1614'),out=[];body=[];
 const limb=(a,b,rr,c)=>{const p=pt(...a),q=pt(...b);out.push([TUBE,seg(p,q,rr),c,0],[BALL,M(T(...p),S(rr,rr,rr)),c,0],[BALL,M(T(...q),S(rr,rr,rr)),c,0]);body.push([p,q,rr])};
 const hip=[hx,hy], nk=[hx+up[0]*.5,hy+up[1]*.5], hd=[hx+up[0]*LB,hy+up[1]*LB];
 for(const s of[0,1]){const z=s?.1:-.1,p=r.ph+s*Math.PI,th=Math.sin(p)*A+.12,kn=.2+Math.max(0,Math.cos(p))*1.5*A;
  const a=[hip[0],hip[1],z],b=al(a,th,.44),c=al(b,th-kn,.42);limb(a,b,.085,c1);limb(b,c,.065,c1);
  const t=al(c,th-kn+1.45,.13);limb(c,t,.055,bt);
  const sh=[nk[0]-up[0]*.05,nk[1]-up[1]*.05,z*2.3],ua=-Math.sin(p)*A*.85+.1,e=al(sh,ua,.28),h=al(e,ua+1.45,.26);limb(sh,e,.058,c2);limb(e,h,.048,c1);
  out.push([BALL,M(T(...pt(...sh)),S(.085,.085,.085)),c3,0]);}
 // tronco e colete
 const p0=pt(hip[0],hip[1],0),p1=pt(nk[0]-up[0]*.03,nk[1]-up[1]*.03,0);
 out.push([TUBE,seg(p0,p1,.12,.17),c2,0],[BALL,M(T(...p0),S(.125,.12,.17)),c1,0],[BALL,M(T(...p1),S(.12,.09,.17)),c2,0]);
 const v0=pt(hip[0]+up[0]*.16,hip[1]+up[1]*.16,0),v1=pt(hip[0]+up[0]*.42,hip[1]+up[1]*.42,0);out.push([TUBE,seg(v0,v1,.145,.19),c3,0]);
 const m0=pt(hip[0]+up[0]*.24-.14,hip[1]+up[1]*.24,0),m1=pt(hip[0]+up[0]*.46-.14,hip[1]+up[1]*.46,0);out.push([TUBE,seg(m0,m1,.08,.13),c1,0]);
 body.push([p0,p1,.17]);
 // cabeça
 const H=pt(hd[0],hd[1],0),n0=pt(nk[0],nk[1],0);r.head=H;
 out.push([TUBE,seg(n0,H,.05),hex('#8b5a3c'),0]);
 if(r.shot!='hs')out.push([BALL,M(T(...H),S(.122,.142,.122)),c3,5],[BALL,M(T(...pt(hd[0]+.055,hd[1]+.01,0)),S(.082,.045,.1)),hex('#10242a'),5]);
 return out;
}

/* ---------- som ---------- */
let AC,MG,NB;
function audio(){if(AC){AC.resume?.();return}try{AC=new AudioContext();MG=AC.createGain();MG.connect(AC.destination);MG.gain.value=cfg.vol/100;NB=AC.createBuffer(1,AC.sampleRate*.4,AC.sampleRate);const d=NB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}catch{AC=null}}
function noise(v,t,f,type='lowpass',pan=0){if(!AC)return;const s=AC.createBufferSource(),b=AC.createBiquadFilter(),g=AC.createGain(),p=AC.createStereoPanner(),n=AC.currentTime;s.buffer=NB;b.type=type;b.frequency.setValueAtTime(f,n);b.frequency.exponentialRampToValueAtTime(Math.max(60,f*.25),n+t);g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.0001,n+t);p.pan.value=pan;s.connect(b).connect(g).connect(p).connect(MG);s.start(n);s.stop(n+t)}
function tone(f,v,t,dl=0,type='sine'){if(!AC)return;const o=AC.createOscillator(),g=AC.createGain(),n=AC.currentTime+dl;o.type=type;o.frequency.value=f;g.gain.setValueAtTime(0,n);g.gain.linearRampToValueAtTime(v,n+.004);g.gain.exponentialRampToValueAtTime(.0001,n+t);o.connect(g).connect(MG);o.start(n);o.stop(n+t)}
const sfx={ak(){noise(.75,.2,3600);noise(.25,.34,620);tone(96,.45,.11,0,'triangle')},vandal(){noise(.62,.17,5400);noise(.2,.3,800);tone(150,.4,.09,0,'triangle');tone(1150,.05,.05,.02)},ghost(){noise(.26,.1,1500);noise(.1,.05,4200,'bandpass');tone(230,.1,.05,0,'triangle')},deagle(){noise(.85,.28,3000);noise(.38,.39,520);tone(66,.6,.17,0,'triangle')},mosin(){noise(.8,.3,4200);noise(.3,.39,700);tone(74,.5,.16,0,'triangle')},uppercut(){noise(.75,.24,2600);noise(.35,.39,480);tone(92,.5,.14,0,'triangle')},shot(){noise(.55,.16,3800);tone(110,.35,.09,0,'triangle')},hit(){tone(880,.25,.12)},hs(){tone(1320,.3,.16);tone(1980,.22,.25,.05)},body(){tone(330,.25,.12)},pass(){tone(180,.18,.18)},tick(){tone(600,.15,.08)},go(){tone(1000,.2,.2)}};

/* ---------- estado do jogo ---------- */
let st='menu', yaw=0, pitch=0, targets=[], bits=[], marks=[], recoil=0, gt=9, spin=1, last=0, tNext=0, count=0, cool=0, s={}, free=false, everLocked=false, cur=[0,0];
const CENTER=2.05;
// mira de ferro: ads é o botão, adsA vai de 0 a 1 na transição
let ads=false, adsA=0;
const ZOOM={mosin:1.35,vandal:1.3,ak:1.3,uppercut:1.2,ghost:1.15,deagle:1.2,pistola:1.15,nenhuma:1.25};
const canAds=()=>!free||cfg.mode=='gap'&&cfg.aim=='fixa'; // com a mira solta no cursor não há o que alinhar
const zoomNow=()=>1+(ZOOM[cfg.arma]-1)*adsA*adsA*(3-2*adsA);
function reset(){
 ads=false;adsA=0;yaw=0;pitch=cfg.mode=='range'?.04:0;targets=[];bits=[];marks=[];R=null;recoil=cool=0;count=3;tNext=.4;
 s={shots:0,hits:0,hs:0,body:0,miss:0,pass:0,waste:0,streak:0,best:0,done:0,left:cfg.dur,times:[],off:[],tim:[],band:[[0,0],[0,0],[0,0]],dband:[[0,0],[0,0],[0,0]],lost:0,pts:0};
}
function spawnT(){
 const r=cfg.size,ax=cfg.area,ay=ax<3?.9:1.25;let p,k=0;
 do{p=[rnd(-ax,ax),CENTER+rnd(-ay,ay),-10]}while(k++<60&&targets.some(t=>Math.hypot(t.p[0]-p[0],t.p[1]-p[1])<r*2+.35));
 targets.push({p,r,age:0});
}
function burst(p,c,n,v=3){for(let i=0;i<n;i++)bits.push({p:[...p],v:[rnd(-v,v),rnd(-v*.4,v*1.1),rnd(-v,v)],l:rnd(.3,.6),r:rnd(.02,.05),c:hex(c)})}
function streak(ok){s.streak=ok?s.streak+1:0;s.best=Math.max(s.best,s.streak)}
let msgT=0;
function say(t,hs){$('msg').firstElementChild.textContent=t;$('msg').className=hs?'hs':'';msgT=.95}
let mkT=0;

function ray(){
 let d=[0,0,-1];
 if(free&&!(cfg.mode=='gap'&&cfg.aim=='fixa')){const v=vfov(),t=Math.tan(v/2);d=norm([cur[0]*t*innerWidth/innerHeight,cur[1]*t,-1])}
 return at(M(Ry(yaw),Rx(pitch)),d);
}
const segHit=(d,[a,b,r])=>{ // distância entre o raio (origem no olho) e um segmento
 const O=[0,EYE,0],u=sub(b,a),w=sub(O,a),B=dot(d,u),C=dot(u,u)||1e-6,D=dot(d,w),E=dot(u,w),k=C-B*B;let t=k<1e-6?E/C:clamp((E-B*D)/k,0,1);const q=[a[0]+u[0]*t,a[1]+u[1]*t,a[2]+u[2]*t],sq=dot(sub(q,O),d);return Math.hypot(...sub(q,[d[0]*sq,EYE+d[1]*sq,d[2]*sq]))<r};
const visible=r=>Math.abs(r.head[0])<half(r.z)+.12;
function bang(){gt=0;spin++;(sfx[cfg.arma]||sfx.shot)()}
function fire(){
 if(st!='play'||count>0||cool>0)return;
 cool=cfg.mode=='gap'?.22:.05;recoil=1;bang();
 const d=ray(),hitAt=z=>[d[0]*z/d[2],EYE+d[1]*z/d[2],z];
 if(cfg.mode=='range'){
  s.shots++;let hit=null,near=null,nd=1e9;
  for(const t of targets){const w=sub(t.p,[0,EYE,0]),q=dot(w,d),m=Math.hypot(...sub(w,[d[0]*q,d[1]*q,d[2]*q]));if(m<t.r&&!hit)hit=t;if(m<nd){nd=m;near=t}}
  if(near){const h=hitAt(near.p[2]);s.off.push([(h[0]-near.p[0])/near.r,(h[1]-near.p[1])/near.r,!!hit])}
  if(hit){s.hits++;s.times.push(hit.age);streak(1);burst(hit.p,cfg.tc,14);targets.splice(targets.indexOf(hit),1);sfx.hit();mkT=.18;tNext=cfg.style=='reflexo'?rnd(.25,1):0;if(cfg.style!='reflexo')spawnT()}
  else{s.miss++;streak(0);if(d[2]<0)marks.push(hitAt(-11.38))}
 }else{
  const D=wallD(),g=cfg.gapW/2,a=hitAt(-D),b=hitAt(-D-.5);
  if(d[2]>-.2)return;
  const wall=[a,b].find(p=>Math.abs(p[0])>g&&p[1]<WH);
  const live=R&&!R.dead&&!R.shot&&R.head&&visible(R);
  if(!live){s.waste++;if(!R||!R.shot)say('Sem alvo')}
  else{
   const h=hitAt(R.head[2]),ms=(h[0]-R.head[0])*R.dir/R.sp*1000; // positivo: tiro antes da cabeça chegar
   const head=!wall&&segHit(d,[R.head,R.head,.14]), bod=!head&&!wall&&body.some(q=>segHit(d,q));
   s.shots++;s.tim.push([ms,head]);const w=Math.abs(ms)<1?'':` ${nf(Math.abs(ms))} ms ${ms>0?'cedo':'tarde'}`;
   if(head){R.shot='hs';s.hs++;s.pts+=headPts(R);streak(1);burst(R.head,cfg.tc,22,2.4);sfx.hs();mkT=.22;say('Headshot',1)}
   else if(bod){R.shot='body';s.body++;streak(0);burst(h,cfg.tc,6,1.5);sfx.body();mkT=.14;say('Corpo'+(w?','+w:''))}
   else{R.shot='miss';s.miss++;streak(0);say((ms>0?'Cedo,':'Tarde,')+` ${nf(Math.abs(ms))} ms`)}
   if(R.shot!='miss')R.dead=.001;
   tally(R);
  }
  if(wall)marks.push([wall[0],wall[1],-D+.01]);else if(!live||R.shot=='miss')marks.push(hitAt(backZ()+.26));
 }
 if(marks.length>14)marks.shift();
}
function tally(r){for(const b of[s.band[r.sp<3.5?0:r.sp<5.5?1:2],s.dband[r.z>-15?0:r.z>-19.3?1:2]]){b[1]++;if(r.shot=='hs')b[0]++}s.done++}

/* ---------- simulação ---------- */
let demoT=0;
function step(dt){
 for(const b of bits){b.l-=dt;b.v[1]-=9*dt;for(let i=0;i<3;i++)b.p[i]+=b.v[i]*dt}bits=bits.filter(b=>b.l>0);
 recoil=Math.max(0,recoil-dt*7);cool-=dt;adsA=clamp(adsA+(ads&&st=='play'?dt:-dt)/.15,0,1);
 for(const[c,f]of CLICKS[cfg.arma]||[])if(gt<c&&gt+dt>=c)noise(.2,.05,f*2,'bandpass',.15);
 gt+=dt;
 const play=st=='play';
 if(play&&count>0){const c=Math.ceil(count);count-=dt;if(count<=0)sfx.go();else if(Math.ceil(count)!=c)sfx.tick();return}
 if(cfg.mode=='range'){
  for(const t of targets)t.age+=dt;
  if(cfg.style=='reflexo'&&play){const t=targets[0];if(t&&t.age>.95){targets=[];s.lost++;streak(0);sfx.pass();tNext=rnd(.25,1)}if(!targets.length&&(tNext-=dt)<=0)spawnT()}
  else while(targets.length<(cfg.style=='tres'||!play?3:1))spawnT();
  if(!play){demoT+=dt;if(demoT>1.1&&!calm){demoT=0;const t=targets.shift();burst(t.p,cfg.tc,14)}}
  else if((s.left-=dt)<=0){s.left=0;finish()}
 }else{
  if(!R){if((tNext-=dt)<=0){if(play&&s.done>=cfg.n)return finish();R=newRunner();if(!play&&calm)R.x=.2}return}
  if(R.dead){R.dead+=dt;R.x+=R.dir*R.sp*dt*Math.max(0,1-R.dead*2.6);if(R.dead>.75){R=null;tNext=rnd(.35,1.7)}return}
  if(!play&&calm)return;
  const a=Math.floor(R.ph/Math.PI);R.x+=R.dir*R.sp*dt;R.ph+=dt*R.sp*Math.PI*2/(1.15+R.sp*.22);
  if(play&&Math.floor(R.ph/Math.PI)!=a)noise(clamp(.34-Math.abs(R.x)*.03-(-R.z-10)*.008,.05,.34),.09,Math.abs(R.x)>half(R.z)?420:900,'lowpass',clamp(R.x/4,-.9,.9));
  if(R.x*R.dir>half(R.z)+1){if(play&&!R.shot){R.shot='pass';s.pass++;streak(0);tally(R);sfx.pass();say('Passou')}R=null;tNext=play?rnd(.35,1.9):.5}
 }
}

/* ---------- desenho ---------- */
const vfov=()=>2*Math.atan(Math.tan(cfg.fov*Math.PI/360)*9/16);
const CLICKS={mosin:[[.27,900],[.42,1500],[.6,1300],[.73,800]],uppercut:[[.21,1700],[.33,1100]],ghost:[[.09,1500]],deagle:[[.14,1200]]};
const ARMAS={hunt:['Hunt',[['mosin','Mosin'],['uppercut','Uppercut']]],valorant:['Valorant',[['vandal','Vandal'],['ghost','Ghost']]],cs:['CS2',[['ak','AK-47'],['deagle','Desert Eagle']]],outras:['Outras',[['pistola','Pistola'],['nenhuma','Sem arma']]]};
const gameOf=a=>Object.keys(ARMAS).find(g=>ARMAS[g][1].some(w=>w[0]==a));
function gun(){
 // tudo aqui é visual: a animação não segura o próximo tiro
 const t=gt,o=[],K=(u,d)=>t<u?t/u:Math.exp(-(t-u)*d),e=(a,b)=>{const x=clamp((t-a)/(b-a),0,1);return x*x*(3-2*x)},mix=(p,q,f)=>p.map((v,i)=>v+(q[i]-v)*f);
 let b;
 const put=(m,x,c,p=0)=>o.push([m,M(b,x),typeof c=='string'?hex(c):c,p]);
 const bx=(x,y,z,sx,sy,sz,c,p=0,r=0)=>put(BOX,M(T(x,y,z),Rx(r),S(sx,sy,sz)),c,p);
 const bl=(p,x,y,z,c,q=0)=>put(BALL,M(T(...p),S(x,y,z)),c,q);
 const rod=(x,y,z0,z1,r,c,p=7,q=r)=>{put(TUBE,M(T(x,y,z0),Rx(-Math.PI/2),S(r,z0-z1,q)),c,p);for(const z of[z0,z1])bl([x,y,z],r,q,.0008,c,p)};
 const ln=(p,q,r,c,k=0,w=r)=>{put(TUBE,seg(p,q,r,w),c,k);bl(p,r,r,r,c,k);bl(q,r,r,r,c,k)};
 const arm=(h,el)=>{const w=mix(h,el,.2);ln(h,w,.022,GLOVE);ln(w,el,.034,'#54402f');ln(w,mix(h,el,.26),.037,'#2e2620')};
 const A=st=='play'?adsA*adsA*(3-2*adsA):0;
 const sight=(hip,[ry,rz],[fy,fz],dist,back,rise,roll=0)=>{if(!A)return hip;const g=M(T(0,0,-dist+back),Rz(roll),Rx(rise-Math.atan2(fy-ry,rz-fz)),T(0,-ry,-rz));return hip.map((v,i)=>v+(g[i]-v)*A)};
 const dot=(y,z,d=.004)=>{if(A>.5)bl([0,y-.0016,z+d],.0017,.0017,.0017,hex(cfg.xc).map(v=>v*1.5),5)};
 const flash=(x,y,z,s)=>{if(t<.045){s*=1-.65*A;bl([x,y,z-s*.8],s*.5,s*.5,s,[3,2.2,1],5);for(let i=0;i<5;i++){const a=i*1.257+spin;ln([x,y,z-s*.3],[x+Math.cos(a)*s*1.3,y+Math.sin(a)*s*1.3,z-s*.9],s*.13,[3,1.7,.6],5)}}};
 const GLOVE='#6b4229',STEEL='#4d5a5e',DARK='#232b2e',WOOD='#8f4d27',WOOD2='#70391c',BRASS='#d2a04a',LTR='#8b979e';
 if(cfg.arma=='mosin'){
  const k=K(.025,9),cy=e(.18,.28)*(1-e(.76,.92)),up=e(.22,.32)*(1-e(.66,.76)),bk=e(.34,.46)*(1-e(.52,.64));
  b=sight(M(T(.175-cy*.03,-.165+cy*.01+k*.012,-.56+k*.085),Ry(.05+cy*.05),Rx(.045+k*.12-cy*.03),Rz(-cy*.16)),[.0365,-.196],[.038,-.875],.43,k*.05,k*.035,-cy*.02);dot(.038,-.875);
  // coronha, telha e guarda-mão
  rod(0,-.016,-.1,-.7,.0225,WOOD,8,.024);rod(0,.004,-.26,-.7,.018,WOOD2,8,.016);bx(0,-.022,-.03,.045,.036,.2,WOOD,8);
  ln([0,-.026,.05],[0,-.052,.15],.021,WOOD,8,.024);ln([0,-.052,.15],[0,-.1,.36],.025,WOOD,8,.036);
  bx(.0232,-.02,-.05,.001,.008,.09,WOOD2);bx(-.0232,-.02,-.05,.001,.008,.09,WOOD2);
  // cano, massa e braçadeiras
  rod(0,.002,-.68,-.9,.0095,STEEL);rod(0,.002,-.9,-.902,.006,'#080a0b',0);for(const z of[-.4,-.62])rod(0,-.007,z,z-.018,.0262,DARK,7,.031);rod(0,-.007,-.695,-.712,.024,DARK,7,.029);
  bx(0,.017,-.875,.009,.014,.02,DARK,7);bx(0,.03,-.875,.0028,.016,.004,DARK);rod(0,-.018,-.71,-.8,.003,STEEL);
  // alça de mira
  bx(0,.021,-.22,.019,.007,.075,DARK,7);bx(0,.027,-.245,.014,.004,.05,STEEL,7,.07);bx(-.0055,.033,-.196,.005,.007,.004,DARK);bx(.0055,.033,-.196,.005,.007,.004,DARK);
  // caixa da culatra
  rod(0,.004,-.1,-.19,.0195,STEEL);bx(0,-.004,-.035,.037,.016,.13,STEEL,7);bx(0,.0045,-.045,.02,.002,.1,DARK);rod(0,.004,.045,.018,.0185,STEEL);
  // ferrolho
  const z=.024+bk*(.085-.05*A),a=up*(1.35-1.25*A)-.3*A*cy,h=[Math.cos(a)*.058,.006+Math.sin(a)*.058,z];
  rod(0,.007,z+.05,z-.115,.0105,'#9aa6a8');rod(0,.007,z+.075,z+.05,.0135,STEEL);bx(Math.cos(a)*.012,.007+Math.sin(a)*.012,z-.045,.008,.008,.08,'#8b979a',7);
  ln([0,.006,z],h,.0055,'#9aa6a8',7);bl(h,.0115,.0115,.0115,'#aeb8b9',7);
  // carregador e guarda-mato
  bx(0,-.063,-.075,.021,.055,.07,DARK,7,-.12);ln([0,-.046,-.02],[0,-.074,-.005],.003,DARK,7);ln([0,-.074,-.005],[0,-.072,.035],.003,DARK,7);ln([0,-.072,.035],[0,-.045,.05],.003,DARK,7);
  // mãos
  const r=mix([.012,-.042,.095],[h[0]+.012,h[1]+.004-.01*A,h[2]+.012],cy);bl(r,.027,.027,.032,GLOVE);if(cy>.05)for(let i=0;i<4;i++)ln([r[0]+.004,r[1]+.02,r[2]-.026+i*.016],[r[0]-.03,r[1]+.008,r[2]-.024+i*.014],.0082,GLOVE);if(cy<.5)ln([-.018,-.026,.085],[-.024,-.036,.05],.009,GLOVE);arm(r,[.2,-.27,.36]);
  bl([-.004,-.043,-.33],.033,.022,.047,GLOVE);for(let i=0;i<4;i++)ln([.022,-.035,-.3-i*.019],[.026,-.012,-.302-i*.019],.0085,GLOVE);ln([-.026,-.03,-.32],[-.026,-.006,-.355],.0095,GLOVE);arm([-.012,-.052,-.32],[-.25,-.3,.02]);
  // cápsula ejetada
  if(t>.43&&t<1.1){const q=t-.43;put(TUBE,M(T(.01+q*(.75+.5*A),.02+q*.75*(1-A)-q*q*2.6,-.02+q*.12*(1-A)),Rz(q*14),Rx(1.5+q*9),S(.0062,.05,.0062)),BRASS,7)}
  flash(0,.002,-.9,.075);
 }else if(cfg.arma=='uppercut'){
  const k=K(.025,6.5),ck=e(.2,.35);
  b=sight(M(T(.155,-.135+k*.035,-.47+k*.1),Ry(.06),Rx(.04+k*.42)),[.0565,-.068],[.055,-.348],.44,k*.06,k*.17);dot(.055,-.348,.0085);
  for(const x of[-1,1])bx(x*.0055,.0525,-.068,.0052,.008,.007,DARK,7);
  // cano longo, com a parte de trás oitavada
  rod(0,.032,-.06,-.36,.0112,STEEL);bx(0,.032,-.1,.025,.025,.085,STEEL,7);put(BOX,M(T(0,.032,-.1),Rz(Math.PI/4),S(.025,.025,.085)),STEEL,7);rod(0,.032,-.36,-.3615,.0072,'#080a0b',0);
  bx(0,.0485,-.348,.003,.013,.014,BRASS,7);
  // alavanca de carga
  rod(0,.011,-.07,-.27,.0058,DARK);bx(0,.019,-.262,.006,.016,.012,DARK,7);bx(0,.012,-.085,.018,.028,.05,STEEL,7);bl([0,.011,-.275],.0075,.0075,.0075,DARK,7);
  // tambor
  const an=(spin-1+ck)*Math.PI/3;rod(0,.014,-.004,-.066,.0275,'#5d6b70');rod(0,.014,-.052,-.056,.0279,BRASS);
  for(let i=0;i<6;i++){const a=an+i*Math.PI/3,x=Math.cos(a),y=Math.sin(a);rod(x*.0243,.014+y*.0243,-.012,-.046,.0062,'#1b2124');rod(x*.018,.014+y*.018,.001,-.004,.0052,BRASS)}
  // armação, cão e guarda-mato
  bx(0,-.018,-.03,.021,.012,.085,STEEL,7);rod(0,.01,.018,.001,.0255,STEEL,7,.027);bx(0,.004,.026,.022,.04,.02,STEEL,7);
  const hm=-.95*Math.max(e(.2,.33)*(1-0),t>8?1:0),ha=Math.max(-hm*(.75+.6*A),.95*A);put(BOX,M(T(0,.026,.028),Rx(ha),T(0,.018,0),S(.0085,.036,.01)),DARK,7);put(BOX,M(T(0,.026,.028),Rx(ha),T(0,.037,.008),Rx(-.4),S(.011,.006,.024)),STEEL,7);
  const G=[[-.022,-.055],[-.047,-.05],[-.056,-.026],[-.046,-.004],[-.024,.006]];for(let i=0;i<4;i++)ln([0,...G[i]],[0,...G[i+1]],.0034,BRASS,7);ln([0,-.022,-.022],[0,-.04,-.028],.0028,DARK,7);
  // cabo curvo
  const g=[[0,-.004,.026],[0,-.042,.043],[0,-.08,.066],[0,-.108,.098]];for(let i=0;i<3;i++){ln(g[i],g[i+1],.0165+i*.002,WOOD,8,.02+i*.002);ln([0,g[i][1]+.006,g[i][2]+.018],[0,g[i+1][1]+.006,g[i+1][2]+.018],.0055,BRASS,7)}
  // mão
  bl([.007,-.056,.062],.031,.034,.032,GLOVE);for(let i=0;i<3;i++)ln([.019,-.043-i*.019,.028+i*.009],[-.021,-.045-i*.019,.026+i*.009],.0095,GLOVE);ln([.02,-.03,.03],[.014,-.035,-.022],.0085,GLOVE);
  ln([-.02,-.028,.05],mix([-.022,-.01,.012],[-.006,.05-.034*A,.046],e(.15,.21)*(1-e(.34,.44))),.0095,GLOVE);arm([.012,-.068,.08],[.16,-.27,.4]);
  flash(0,.032,-.36,.07);
 }else if(cfg.arma=='ak'||cfg.arma=='vandal'){
  const ak=cfg.arma=='ak',k=K(.018,12),bk=e(0,.025)*(1-e(.05,.1));
  b=M(T(.17,-.165+k*.008,-.52+k*.055),Ry(.055),Rx(.045+k*.06),Rz(k*.03));
  if(ak){b=sight(b,[.0555,-.097],[.056,-.585],.36,k*.03,k*.014);dot(.056,-.585)}else{b=sight(b,[.063,.045],[.069,-.32],.26,k*.026,k*.012);dot(.069,-.32)}
  // carregador curvo, em gomos
  let p=ak?[0,-.035,-.085]:[0,-.04,-.08];for(let i=0;i<6;i++){const a=.08+i*(ak?.13:.085);put(BOX,M(T(...p),Rx(a),S(.024,.034,ak?.06:.054)),ak?'#343c40':'#262c31',7);if(i&&i<5)put(BOX,M(T(...p),Rx(a),S(.0255,.005,ak?.05:.044)),ak?'#22282b':'#3d464d');p=[0,p[1]-Math.cos(a)*.029,p[2]-Math.sin(a)*.029]}
  if(ak){
   // caixa, tampa com nervuras e alça de mira
   bx(0,-.004,-.03,.034,.046,.25,STEEL,7);rod(0,.019,.092,-.105,.0165,'#3f4a4e');for(let i=0;i<5;i++)rod(0,.0195,.065-i*.034,.059-i*.034,.0175,DARK);
   bx(0,.03,-.13,.024,.024,.05,DARK,7);bx(0,.045,-.12,.012,.005,.05,STEEL,7,.06);bx(-.005,.052,-.097,.005,.007,.004,DARK);bx(.005,.052,-.097,.005,.007,.004,DARK);
   for(const z of[-.13,-.05,.05])bl([-.0172,-.012,z],.001,.004,.004,'#7c8a8e',7);
   // madeira: guarda-mão, telha e coronha
   rod(0,.001,-.155,-.335,.0235,WOOD,8,.0235);rod(0,.031,-.155,-.32,.0135,WOOD2,8);bx(-.0235,.002,-.245,.001,.007,.1,WOOD2);
   rod(0,.001,-.335,-.345,.0245,DARK);ln([0,-.008,.09],[0,-.055,.34],.0195,WOOD,8,.034);
   // tubo de gás, cano, massa e quebra-chama
   rod(0,.031,-.32,-.425,.0085,STEEL);bx(0,.017,-.43,.017,.042,.028,DARK,7);rod(0,.001,-.34,-.655,.0085,STEEL);rod(0,-.014,-.35,-.6,.0028,STEEL);
   bx(0,.018,-.585,.013,.038,.022,DARK,7);bx(0,.046,-.585,.0028,.02,.004,DARK);bx(-.0085,.045,-.585,.003,.022,.012,DARK,7);bx(.0085,.045,-.585,.003,.022,.012,DARK,7);rod(0,.001,-.655,-.695,.0118,DARK);
   // alavanca de manejo vai e volta
   const z=-.055+bk*.075;ln([.014,.008,z],[.04,.012,z],.0048,'#9aa6a8',7);
   ln([0,-.03,.06],[0,-.1,.092],.0155,WOOD2,8,.021);
  }else{
   const G1='#454e55',G2='#23292e',LT='#8b979e',RED='#ff4655';
   // corpo anguloso e trilho
   bx(0,.0,-.03,.035,.056,.25,G1,7);bx(0,-.02,-.075,.031,.03,.08,G2,7);bx(0,.034,-.06,.021,.014,.27,G2,7);for(let i=0;i<9;i++)bx(0,.043,.05-i*.027,.02,.006,.013,LT,7);
   bx(-.0182,.01,-.02,.0012,.007,.13,RED);bx(-.0182,-.006,.05,.0012,.018,.04,LT,7);bx(.0182,.01,-.03,.0012,.02,.06,G2);
   // guarda-mão com fendas
   bx(0,.004,-.245,.034,.044,.185,LT,7);bx(0,-.02,-.245,.026,.012,.17,G2,7);for(let i=0;i<4;i++)for(const x of[-1,1])put(BOX,M(T(x*.0172,.009,-.185-i*.04),Rx(.5),S(.0015,.02,.015)),G2);bx(0,.0,-.342,.037,.05,.014,G2,7);
   rod(0,.006,-.345,-.5,.0092,STEEL);bx(0,.006,-.525,.023,.023,.06,G2,7);for(let i=0;i<2;i++)bx(0,.018,-.512-i*.022,.014,.002,.01,'#0b0e10');
   // miras
   bx(0,.036,-.32,.018,.016,.026,G2,7);bx(0,.056,-.32,.003,.026,.004,RED);bx(-.008,.055,.045,.004,.016,.008,G2,7);bx(.008,.055,.045,.004,.016,.008,G2,7);
   const z=-.0+bk*.05;bx(.022,.018,z,.014,.007,.012,LT,7);
   bx(0,-.002,.15,.024,.03,.12,G2,7);bx(0,-.022,.24,.026,.075,.12,G1,7);ln([0,-.03,.055],[0,-.1,.085],.015,G2,7,.02);
  }
  // guarda-mato e mãos
  ln([0,-.034,-.03],[0,-.062,-.018],.0028,DARK,7);ln([0,-.062,-.018],[0,-.06,.03],.0028,DARK,7);ln([0,-.06,.03],[0,-.034,.045],.0028,DARK,7);
  const r=[.008,-.066,.082];bl(r,.029,.034,.03,GLOVE);for(let i=0;i<3;i++)ln([.02,-.052-i*.017,.055+i*.007],[-.019,-.054-i*.017,.052+i*.007],.0088,GLOVE);ln([.018,-.04,.055],[.012,-.046,.005],.008,GLOVE);ln([-.018,-.036,.075],[-.021,-.032,.035],.0088,GLOVE);arm(r,[.2,-.28,.38]);
  bl([-.004,-.034,-.25],.032,.021,.045,GLOVE);for(let i=0;i<4;i++)ln([.024,-.024,-.22-i*.019],[.0265,.002,-.222-i*.019],.0085,GLOVE);ln([-.026,-.022,-.24],[-.0275,.006,-.272],.0095,GLOVE);arm([-.012,-.044,-.24],[-.25,-.3,.08]);
  if(t>.03&&t<.8){const q=t-.03;put(TUBE,M(T(.03+q*(1.1+.5*A),.02+q*.9*(1-A)-q*q*3,-.04+q*.1*(1-A)),Rz(q*18),Rx(1.5+q*11),S(.0052,.036,.0052)),BRASS,7)}
  if(ak)flash(0,.001,-.695,.062);else flash(0,.006,-.555,.056);
 }else if(cfg.arma=='ghost'||cfg.arma=='deagle'){
  const dg=cfg.arma=='deagle',k=K(.022,dg?7.5:13),bk=e(0,.03)*(1-e(dg?.09:.06,dg?.17:.11));
  b=M(T(.15,-.14+k*(dg?.03:.008),-.5+k*(dg?.09:.03)),Ry(.06),Rx(.045+k*(dg?.4:.1)));
  if(dg){b=sight(b,[.068,.036],[.0685,-.222],.42,k*.06,k*.14);dot(.0685,-.222,.0075)}else{b=sight(b,[.0575,.03],[.0575,-.15],.42,k*.015,k*.02);dot(.0575,-.15)}
  if(dg){
   const C1='#bcc5c8',C2='#8f9a9e',BK='#1d2225',z=bk*.045;
   // cano fixo na frente, ferrolho corre atrás
   bx(0,.034,-.17,.031,.034,.12,C1,7);bx(0,.054,-.17,.02,.009,.12,C2,7);for(let i=0;i<5;i++)bx(0,.0595,-.128-i*.019,.018,.003,.009,BK);rod(0,.036,-.23,-.2315,.0085,'#080a0b',0);
   if(bk>.05)rod(0,.036,-.05,-.115,.0115,C2);
   bx(0,.035,-.03+z,.034,.038,.15,C1,7);bx(0,.0565,-.03+z,.022,.007,.15,C2,7);for(let i=0;i<6;i++)for(const x of[-1,1])bx(x*.0172,.036,.032-i*.0085+z,.0012,.028,.0035,C2);bx(-.0174,.038,-.045+z,.0008,.007,.055,C2);
   bx(-.0065,.0635,.036+z,.006,.009,.006,BK);bx(.0065,.0635,.036+z,.006,.009,.006,BK);bx(0,.0635,-.222,.0035,.01,.012,BK);
   bx(0,.006,-.055,.03,.022,.19,C1,7);bx(0,-.001,-.12,.024,.016,.05,C2,7);put(BOX,M(T(0,.03,.05),Rx(.5+bk*.5),S(.009,.026,.009)),C2,7);
   bx(0,-.052,.04,.032,.1,.05,BK,7,-.24);bx(0,-.105,.055,.033,.012,.056,C2,7,-.24);
  }else{
   const G1='#4a545b',G2='#20262a',LT='#9aa6ac',z=bk*.032;
   bx(0,.033,-.06+z,.025,.028,.2,G1,7);bx(0,.0485,-.06+z,.017,.005,.19,G2,7);for(let i=0;i<5;i++)for(const x of[-1,1])bx(x*.0127,.034,.026-i*.008+z,.001,.02,.0035,G2);bx(-.0129,.034,-.09+z,.001,.005,.07,'#ff4655');
   bx(0,.011,-.055,.023,.018,.17,G2,7);bx(0,.0,-.115,.017,.01,.05,LT,7);
   bx(-.006,.054,.03+z,.0045,.007,.005,G2);bx(.006,.054,.03+z,.0045,.007,.005,G2);bx(0,.054,-.15+z,.003,.007,.005,'#ff4655');
   // silenciador
   rod(0,.033,-.16,-.172,.0125,LT);rod(0,.033,-.172,-.36,.0172,'#30383d');for(const y of[-.2,-.335])rod(0,.033,y,y-.007,.0177,LT);rod(0,.033,-.36,-.3612,.0065,'#080a0b',0);
   bx(0,-.045,.035,.025,.09,.042,G2,7,-.22);bx(0,-.092,.046,.027,.01,.048,LT,7,-.22);
  }
  const f=dg?.004:0;ln([0,.0,-.055],[0,-.032,-.045],.003,DARK,7);ln([0,-.032,-.045],[0,-.034,.0],.003,DARK,7);ln([0,-.004,-.022],[0,-.022,-.026],.0026,LTR,7);
  // mão direita no cabo, esquerda por cima dos dedos
  bl([.008+f,-.052,.052],.03,.036,.031,GLOVE);for(let i=0;i<3;i++)ln([.02+f,-.036-i*.018,.02+i*.006],[-.018,-.038-i*.018,.016+i*.006],.0092,GLOVE);ln([.02+f,-.018,.03],[.015+f,-.014,-.03],.0085,GLOVE);
  bl([-.022-f,-.056,.03],.02,.032,.034,GLOVE);for(let i=0;i<3;i++)ln([-.022-f,-.042-i*.018,.008+i*.005],[.012,-.044-i*.018,-.004+i*.005],.0092,GLOVE);ln([-.021-f,-.026,.045],[-.0205-f,-.01,-.012],.009,GLOVE);
  arm([.014,-.064,.075],[.17,-.28,.4]);arm([-.028,-.068,.05],[-.17,-.3,.34]);
  if(t>.03&&t<.8){const q=t-.03;put(TUBE,M(T(.02+q*(.9+.7*A),.05-.02*A+q*1.1*(1-A)-q*q*3.2,-.02+q*.15*(1-A)),Rz(q*16),Rx(1.5+q*12),S(dg?.0062:.0045,dg?.03:.019,dg?.0062:.0045)),BRASS,7)}
  if(dg)flash(0,.036,-.23,.072);else flash(0,.033,-.36,.02);
 }else{
  const k=recoil*recoil;b=sight(M(T(.23,-.25+k*.012,-.58+k*.07),Ry(.035),Rx(k*.16)),[.061,.06],[.061,-.16],.44,k*.03,k*.05);dot(.061,-.16,.0075);
  bx(0,.03,-.05,.034,.042,.25,'#3b4a50',7);bx(0,0,-.03,.03,.03,.21,'#20292d');bx(0,.056,-.16,.006,.01,.012,'#f5d3a0');bx(-.0068,.056,.06,.0064,.01,.012,'#20292d');bx(.0068,.056,.06,.0064,.01,.012,'#20292d');bx(0,-.06,.05,.032,.12,.05,'#20292d',0,-.22);bx(0,-.03,-.03,.012,.006,.07,'#20292d');
  bl([0,-.07,.065],.036,.045,.042,GLOVE);ln([.01,-.09,.09],[.12,-.24,.42],.042,'#54402f');flash(0,.03,-.18,.05);
 }
 return o;
}
function draw(){
 const lt=lite(),pr=Math.min(devicePixelRatio||1,lt?1:2),W=Math.round(innerWidth*pr),H=Math.round(innerHeight*pr);if(cv.width!=W||cv.height!=H){cv.width=W;cv.height=H}
 const inGame=st=='play'||st=='pause',menu=st!='play';dyn=[];
 if(cfg.mode=='range')for(const t of targets){const k=Math.min(1,t.age/.07);dyn.push(ball(...t.p,t.r*k,cfg.tc,5))}
 else if(R)dyn.push(...pose(R));
 for(const b of bits)dyn.push([BALL,M(T(...b.p),S(b.r,b.r,b.r)),b.c,5]);
 for(const m of marks)dyn.push([BALL,M(T(...m),S(.035,.035,.012)),[.02,.015,.01],0]);
 // projeção: no menu, o centro da cena vai para a área livre
 let v=st=='play'?2*Math.atan(Math.tan(vfov()/2)/zoomNow()):vfov(),ox=0,oy=0;const as=innerWidth/innerHeight;
 if(menu){const r=$('panel').getBoundingClientRect();if(r.width<innerWidth-2)ox=r.width/innerWidth;else oy=1-r.top/innerHeight;if(!inGame)v=(oy?1.9:cfg.mode=='gap'?.62+(3.5-Math.min(3.5,wallD()/6))*.12:.85)}
 const f=1/Math.tan(v/2),n=.02,F=160,Pj=new Float32Array([f/as,0,0,0,0,f,0,0,-ox,-oy,(F+n)/(n-F),-1,0,0,2*F*n/(n-F),0]);
 const kick=st=='play'?recoil*recoil*.004:0,Rv=M(Rx(-pitch-kick),Ry(-yaw)),VP=M(Pj,Rv,T(0,-EYE,0)),LP=lightM(cfg.mode=='gap'?vary()?-15:-cfg.dist:-9),all=world.concat(dyn);
 if(!lt){gl.bindFramebuffer(gl.FRAMEBUFFER,FB);gl.viewport(0,0,2048,2048);gl.clear(gl.DEPTH_BUFFER_BIT);gl.useProgram(PD.p);gl.uniformMatrix4fv(PD.u.LP,false,LP);
 for(const[m,x]of all){gl.bindVertexArray(m.a);gl.uniformMatrix4fv(PD.u.Mo,false,x);gl.drawElements(gl.TRIANGLES,m.n,gl.UNSIGNED_SHORT,0)}
 gl.bindFramebuffer(gl.FRAMEBUFFER,null)}
 gl.viewport(0,0,W,H);gl.clearColor(.62,.8,.87,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 // céu
 if(!lt){const q=M(Ry(yaw),Rx(pitch)),t=1/f,I=M(q,new Float32Array([t*as,0,0,0,0,t,0,0,0,0,0,0,t*as*ox*-1,-t*oy,-1,1]));
 gl.disable(gl.DEPTH_TEST);gl.useProgram(PS.p);gl.uniformMatrix4fv(PS.u.I,false,new Float32Array([I[0],I[1],I[2],0,I[4],I[5],I[6],0,0,0,0,0,I[12],I[13],I[14],1]));gl.bindVertexArray(BOX.a);gl.drawArrays(gl.TRIANGLES,0,3);gl.enable(gl.DEPTH_TEST)}
 const pg=lt?P2L:P1,u=pg.u;gl.useProgram(pg.p);gl.bindTexture(gl.TEXTURE_2D,ST);gl.uniform1i(u.sh,0);gl.uniformMatrix4fv(u.LP,false,LP);gl.uniform3f(u.E,0,EYE,0);gl.uniform3fv(u.L,SUN);gl.uniform1f(u.fogOn,1);
 const go=(l,vp)=>{gl.uniformMatrix4fv(u.VP,false,vp);for(const[m,x,k,p]of l){gl.bindVertexArray(m.a);gl.uniformMatrix4fv(u.Mo,false,x);gl.uniform3fv(u.C,k);gl.uniform1i(u.P,p);gl.drawElements(gl.TRIANGLES,m.n,gl.UNSIGNED_SHORT,0)}};
 go(all,VP);
 if(cfg.arma!='nenhuma'&&st!='pause'){gl.clear(gl.DEPTH_BUFFER_BIT);const L2=at(M(Rx(-pitch),Ry(-yaw)),SUN);gl.uniform3fv(u.L,L2);gl.uniform1f(u.fogOn,0);gl.uniform3f(u.E,0,0,0);gl.uniformMatrix4fv(u.LP,false,T(9,9,9));const f2=(oy?.45:1)/Math.tan(.55-.17*(st=='play'?adsA*adsA*(3-2*adsA):0)),P2=new Float32Array(Pj);P2[0]=f2/as;P2[5]=f2;go(gun(),P2)}
}
const txt=(id,v)=>{const e=$(id);if(e.textContent!==v)e.textContent=v};
function hud(dt){
 if(cfg.mode=='gap'){txt('h1',`${s.done}/${cfg.n}`);txt('h2',String(s.hs));txt('h3',nf(gapPts()))}
 else{txt('h1',nf(Math.ceil(s.left)));txt('h2',nf(points()));txt('h3',s.shots?nf(s.hits/s.shots*100)+'%':'–')}
 txt('h4',String(s.streak));txt('count',count>0?String(Math.ceil(count)):'');
 msgT=Math.max(0,msgT-dt);mkT=Math.max(0,mkT-dt);$('msg').style.opacity=Math.min(1,msgT*4);$('mk').style.opacity=Math.min(1,mkT*8);
 const fx=free&&!(cfg.mode=='gap'&&cfg.aim=='fixa'),x=fx?(cur[0]+1)/2*innerWidth:innerWidth/2,y=fx?(1-cur[1])/2*innerHeight:innerHeight/2;
 $('xh').style.opacity=cfg.arma!='nenhuma'?clamp(1-adsA*2,0,1):1;$('xh').style.left=x+'px';$('xh').style.top=y+'px';$('mk').style.left=x+'px';$('mk').style.top=y+'px';
}
const points=()=>to50((s.hits*100-s.miss*50-s.lost*50)*rangeMul(cfg.style,cfg.size,cfg.area,cfg.dur));
const gapPts=()=>Math.min(10000,Math.round(s.pts*30/cfg.n*near({15:.85,30:1,50:1.1},cfg.n)));
let fn=0,ft=0;
function frame(t){
 fn++;if(t-ft>=500){txt('fps',Math.round(fn*1000/(t-ft))+' FPS');fn=0;ft=t}
 const dt=Math.min(.05,(t-last)/1000||0);last=t;
 if(st!='pause')step(dt);
 draw();if(st=='play')hud(dt);
 requestAnimationFrame(frame);
}

/* ---------- entrada ---------- */
async function lock(){
 const el=cv;
 try{let p=el.requestPointerLock({unadjustedMovement:true});if(p)await p;return true}
 catch(e){if(e.name=='NotSupportedError')try{const p=el.requestPointerLock();if(p)await p;return true}catch{}return false}
}
const show=v=>{for(const k of['home','menu','set','pause','res','rank','err'])$('v-'+k).hidden=k!=v;$('panel').hidden=!v;$('hud').hidden=!!v;$('panel').scrollTop=0;document.body.style.cursor=v?'':'none'};
async function enter(fresh){
 audio();const l=lock();if(cfg.fs&&!document.fullscreenElement)document.documentElement.requestFullscreen?.().catch(()=>{});
 const ok=await l;
 if(ok){everLocked=true;free=false}
 else if(everLocked){if(st=='pause')$('ptext').textContent='O navegador pede um instante antes de prender o mouse de novo. Clique outra vez.';return}
 else free=true;
 if(fresh){reset();s.free=free}else count=Math.max(count,1.5);
 const gap=cfg.mode=='gap';txt('l1',gap?'Bonecos':'Segundos');txt('l2',gap?'Headshots':'Pontos');txt('l3',gap?'Pontos':'Precisão');
 $('tiptx').textContent=(gap?cfg.aim=='fixa'?'Não mova o mouse, só clique quando a cabeça cruzar a mira. Um tiro por boneco.':'Segure a mira na altura da cabeça. Um tiro por boneco.':'Clique para atirar.')+(canAds()?' Botão direito usa a mira da arma.':'')+' Esc pausa.'+(free&&!(gap&&cfg.aim=='fixa')?' O mouse não foi preso; a mira segue o cursor.':'');
 msgT=mkT=0;last=performance.now();st='play';show('');
}
function pause(){if(st!='play')return;st='pause';ads=false;adsA=0;if(R&&!R.shot){R=null;tNext=rnd(.35,1.7)}unlock();$('ptext').textContent=cfg.mode=='gap'?`${s.done} de ${cfg.n} bonecos, ${s.hs} headshots.`:`${nf(Math.ceil(s.left))} segundos restantes, ${nf(points())} pontos.`;show('pause')}
const unlock=()=>{if(document.pointerLockElement)document.exitPointerLock()};
function toMenu(){st='menu';targets=[];bits=[];marks=[];R=null;tNext=0;yaw=0;pitch=0;unlock();build();menu();show('menu')}
document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement&&!free)pause()});
addEventListener('blur',pause);document.addEventListener('visibilitychange',()=>document.hidden&&pause());
document.addEventListener('mousemove',e=>{
 if(st!='play')return;
 if(free){cur=[e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2];return}
 if(cfg.mode=='gap'&&cfg.aim=='fixa')return;
 const z=1/zoomNow(),k=GAMES[cfg.game][1]*cfg.sens*Math.PI/180*(1+(z*cfg.adsSens/100-1)*adsA);yaw-=e.movementX*k;pitch=clamp(pitch-e.movementY*k,-1.5,1.5);
});
const press1=e=>{if(free)cur=[e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2];fire()};
// mousedown avisa cada botão, mesmo com o outro já apertado; pointerdown só serve para toque
document.addEventListener('mousedown',e=>{if(st!='play')return;if(e.button==0)press1(e);else if(e.button==2&&canAds())ads=cfg.ads=='alternar'?!ads:true});
document.addEventListener('mouseup',e=>{if(e.button==2&&cfg.ads!='alternar')ads=false});
document.addEventListener('pointerdown',e=>{if(st!='play'||e.pointerType=='mouse')return;e.preventDefault();press1(e)});
addEventListener('contextmenu',e=>{if(st=='play'||e.target==cv)e.preventDefault()});
addEventListener('keydown',e=>{if(e.key=='Escape'&&st=='play'){unlock();pause()}});

/* ---------- menu ---------- */
function press(w,v){for(const b of w.children)b.setAttribute('aria-pressed',b.dataset.v==String(v))}
function menu(){
 $('m-gap').setAttribute('aria-pressed',cfg.mode=='gap');$('m-range').setAttribute('aria-pressed',cfg.mode=='range');
 $('desc').textContent=cfg.mode=='gap'?'O boneco cruza o vão correndo, cada vez numa velocidade. Você não persegue: espera a cabeça chegar na mira e dá um tiro só.':'Esferas surgem em lugares aleatórios do painel. Limpe o máximo antes do tempo acabar; errar tira pontos.';
 $('opts').innerHTML=OPTS[cfg.mode].map(([k,l,o])=>`<div class="opt"><b>${l}</b><div class="seg" id="o_${k}" role="group" aria-label="${l}">${o.map(([v,t])=>`<button data-v="${v}">${t}</button>`).join('')}</div></div>`).join('');
 for(const[k,,o]of OPTS[cfg.mode]){const w=$('o_'+k);press(w,cfg[k]);w.onclick=e=>{const b=e.target.closest('button');if(!b)return;cfg[k]=o.find(x=>String(x[0])==b.dataset.v)[0];press(w,cfg[k]);targets=[];R=null;tNext=0;build();best();save()}}
 best();
}
function best(){const h=hist[keyOf()];$('best').textContent=h?`Seu recorde nesta configuração: ${unit(Math.max(...h.map(Number)))}.`:'Ainda sem recorde nesta configuração.'}
const unit=v=>cfg.mode=='gap'?nf(v)+'% de headshots':nf(v)+' pontos';
for(const m of['gap','range'])$('m-'+m).onclick=()=>{cfg.mode=m;save();toMenu()};
$('start').onclick=$('again1').onclick=$('again2').onclick=()=>enter(true);
$('resume').onclick=()=>enter(false);$('quit1').onclick=$('quit2').onclick=toMenu;

/* ---------- ajustes ---------- */
function xsvg(){const{len:l,gap:g,th:t,xc,dot:d,out}=cfg,r=[];if(l)r.push([g,-t/2,l,t],[-g-l,-t/2,l,t],[-t/2,g,t,l],[-t/2,-g-l,t,l]);if(d||!l)r.push([-t/2-.5,-t/2-.5,t+1,t+1]);
 const q=(a,e,c)=>`<rect x="${a[0]-e}" y="${a[1]-e}" width="${a[2]+2*e}" height="${a[3]+2*e}" fill="${c}"/>`;
 return`<svg aria-hidden="true">${out?r.map(a=>q(a,1,xc=='#111111'?'#fff':'#000')).join(''):''}${r.map(a=>q(a,0,xc)).join('')}</svg>`}
function sync(){
 $('xh').innerHTML=$('xprev').innerHTML=xsvg();press($('xcol'),cfg.xc);press($('tcol'),cfg.tc);press($('o_visual'),cfg.visual);$('fps').hidden=!cfg.showfps;
 $('cm').textContent=nf(360/(GAMES[cfg.game][1]*cfg.sens)/cfg.dpi*2.54,1)+' cm';
 $('o-fov').textContent=cfg.fov+'°';for(const k of['len','gap','th'])$('o-'+k).textContent=cfg[k];$('o-vol').textContent=cfg.vol+'%';$('o-adsSens').textContent=cfg.adsSens+'%';press($('o_ads'),cfg.ads);if(MG)MG.gain.value=cfg.vol/100;save();
}
$('s-game').innerHTML=Object.entries(GAMES).map(([k,v])=>`<option value="${k}">${v[0]}</option>`).join('');
$('s-game').value=cfg.game;$('s-sens').value=cfg.sens;$('s-dpi').value=cfg.dpi;
$('s-game').onchange=e=>{const a=GAMES[cfg.game][1],b=GAMES[e.target.value][1];cfg.game=e.target.value;cfg.sens=+(cfg.sens*a/b).toFixed(3);$('s-sens').value=cfg.sens;sync()};
for(const k of['sens','dpi'])$('s-'+k).oninput=e=>{const v=+e.target.value;if(v>0){cfg[k]=v;sync()}};
for(const k of['fov','len','gap','th','vol','adsSens']){$('s-'+k).value=cfg[k];$('s-'+k).oninput=e=>{cfg[k]=+e.target.value;sync()}}
for(const k of['dot','out','fs','showfps']){$('s-'+k).checked=cfg[k];$('s-'+k).onchange=e=>{cfg[k]=e.target.checked;sync()}}
const NAMES={'#d81e5b':'Magenta','#7b2ff2':'Roxo','#0b7fd6':'Azul','#f0b400':'Amarelo','#12a150':'Verde','#00e5a8':'Verde-água','#ffffff':'Branco','#ff2d55':'Vermelho','#ffe600':'Amarelo','#00c8ff':'Ciano','#111111':'Preto'};
for(const[id,k,l]of[['xcol','xc',XCOL],['tcol','tc',COLORS]]){$(id).innerHTML=l.map(c=>`<button data-v="${c}" style="background:${c}" aria-label="${NAMES[c]}"></button>`).join('');$(id).onclick=e=>{const b=e.target.closest('button');if(b){cfg[k]=b.dataset.v;sync()}}}
// primeiro o jogo, depois as armas dele
if(!gameOf(cfg.arma))cfg.arma='mosin';
const lastGun={};
function guns(){const g=gameOf(cfg.arma);lastGun[g]=cfg.arma;press($('o_jogo'),g);$('o_arma').innerHTML=ARMAS[g][1].map(([v,t])=>`<button data-v="${v}">${t}</button>`).join('');press($('o_arma'),cfg.arma)}
function pick(a){cfg.arma=a;guns();save();if(a!='nenhuma'){audio();bang()}}
$('o_jogo').innerHTML=Object.entries(ARMAS).map(([k,v])=>`<button data-v="${k}">${v[0]}</button>`).join('');guns();
$('o_jogo').onclick=e=>{const b=e.target.closest('button');if(b)pick(lastGun[b.dataset.v]||ARMAS[b.dataset.v][1][0][0])};
$('o_arma').onclick=e=>{const b=e.target.closest('button');if(b){pick(b.dataset.v);$('o_arma').querySelector('[aria-pressed=true]').focus()}};
$('o_ads').onclick=e=>{const b=e.target.closest('button');if(b){cfg.ads=b.dataset.v;sync()}};
$('o_visual').onclick=e=>{const b=e.target.closest('button');if(b){cfg.visual=b.dataset.v;build();sync()}};
$('cfg').onclick=()=>show('set');$('back').onclick=()=>show('menu');

/* ---------- resultado ---------- */
const bars=(n,b)=>`<div class="bars">${n.map((t,i)=>b[i][1]?`<div><span>${t}</span><u style="--w:${b[i][0]/b[i][1]*100}%"></u><em>${b[i][0]} de ${b[i][1]}</em></div>`:'').join('')}</div>`;
const avg=a=>a.reduce((x,y)=>x+y,0)/(a.length||1);
function finish(){
 st='res';unlock();const gap=cfg.mode=='gap',val=gap?Math.round(s.hs/s.done*100):points(),k=keyOf(),h=hist[k]||(hist[k]=[]),old=h.length?Math.max(...h):null;h.push(val);if(h.length>30)h.splice(h.indexOf(Math.min(...h)),1);save();
 $('rt').textContent=old===null?'Primeira marca registrada':val>old?'Novo recorde':val==old?'Recorde igualado':'Fim da rodada';
 $('rb').textContent=gap?val+'%':nf(val);
 $('rs').textContent=(gap?`${s.hs} headshots em ${s.done} bonecos, ${nf(gapPts())} pontos.`:`pontos em ${cfg.dur} segundos.`)+(old!==null&&val<old?` Seu recorde é ${gap?old+'%':nf(old)}.`:'');
 const rows=gap?[['Tiros no corpo',s.body],['Tiros errados',s.miss],['Passaram sem tiro',s.pass],['Melhor sequência',s.best]]:[['Alvos acertados',s.hits],['Precisão',s.shots?nf(s.hits/s.shots*100)+'%':'–'],['Tempo médio por alvo',s.times.length?nf(avg(s.times)*1000)+' ms':'–'],[cfg.style=='reflexo'?'Alvos que sumiram':'Melhor sequência',cfg.style=='reflexo'?s.lost:s.best]];
 $('rl').innerHTML=rows.map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
 let x='';
 if(gap&&s.tim.length){const m=avg(s.tim.map(t=>t[0])),am=Math.abs(m);
  x=`<p><b>${am<8?'Seu tempo está centrado.':`Em média você atira ${nf(am)} ms ${m>0?'cedo':'tarde'}.`}</b></p><div><div class="strip"><i></i>${s.tim.map(([t,ok],i)=>`<s class="${ok?'h':''}" style="left:${50-clamp(t,-200,200)/200*47}%;top:${18+(i*37%62)}%"></s>`).join('')}</div><div class="ends"><span>200 ms cedo</span><span>cabeça na mira</span><span>200 ms tarde</span></div></div><p class="note">Pontos cheios são headshots. ${s.waste?`Disparos sem alvo à vista: ${s.waste}.`:''}</p>
  ${bars(['Lentos','Médios','Rápidos'],s.band)}${vary()?bars(['Perto','Média','Longe'],s.dband):''}`}
 if(!gap&&s.off.length)x=`<p><b>Onde seus tiros caíram em relação ao alvo</b></p><svg viewBox="-150 -80 300 160" style="width:100%;background:var(--deep2);border-radius:8px" role="img" aria-label="Dispersão dos tiros em volta do alvo"><circle r="26" fill="${cfg.tc}"/>${s.off.map(([a,b,ok])=>`<circle cx="${clamp(a*26,-145,145)}" cy="${clamp(-b*26,-75,75)}" r="3" fill="${ok?'#fff':'none'}" stroke="${ok?'#0c3940':'#ff98a9'}" stroke-width="${ok?.8:1.6}"/>`).join('')}</svg><p class="note">Círculos vazios são erros, medidos até o alvo mais próximo.</p>`;
 $('rx').innerHTML=x;targets=[];bits=[];R=null;tNext=.5;yaw=pitch=0;settle();show('res');
}

/* ---------- conta e ranking online (Firebase) ---------- */
// esta configuração é pública por natureza; quem protege os dados é o firestore.rules
const FIRE={apiKey:'AIzaSyDfs-C2ufvocq4PFlBYVgZlKQvHsTFRFvA',authDomain:'myapplication-f5ac310e.firebaseapp.com',projectId:'myapplication-f5ac310e',storageBucket:'myapplication-f5ac310e.firebasestorage.app',messagingSenderId:'797556796932',appId:'1:797556796932:web:512e01ebb7cef985c30f51'};
const ONLINE=['stayflinstons.github.io','localhost'].includes(location.hostname)&&window.top===window; // sem login dentro de iframe de outro site
const COL={gap:'ranking_vao',range:'ranking_alvos'};
let cl=null, me=null, pend=null, rkMode='gap', rkTok=0;
const cloud=()=>cl||(cl=(async()=>{
 const[A,U,D]=await Promise.all(['app','auth','firestore-lite'].map(x=>import(`https://www.gstatic.com/firebasejs/12.7.0/firebase-${x}.js`)));
 const app=A.initializeApp(FIRE),auth=U.getAuth(app),db=D.getFirestore(app);auth.languageCode='pt-BR';await auth.authStateReady();
 return{uid:()=>auth.currentUser?.uid,login:()=>U.signInWithPopup(auth,new U.GoogleAuthProvider()),logout:()=>U.signOut(auth),
  confirm:async()=>{const u=auth.currentUser;if(Date.now()-Date.parse(u.metadata.lastSignInTime)>2*6e4)await U.reauthenticateWithPopup(u,new U.GoogleAuthProvider())}, // o Firebase exige login recente para excluir
  erase:()=>U.deleteUser(auth.currentUser),
  get:async(c,id)=>{const d=await D.getDoc(D.doc(db,c,id));return d.exists()?d.data():null},
  put:(c,id,v)=>D.setDoc(D.doc(db,c,id),c=='jogadores'?v:{...v,quando:D.serverTimestamp()}),
  del:(c,id)=>D.deleteDoc(D.doc(db,c,id)),
  top:async c=>(await D.getDocs(D.query(D.collection(db,c),D.orderBy('pts','desc'),D.limit(20)))).docs.map(d=>({id:d.id,...d.data()})),
  above:async(c,p)=>(await D.getCount(D.query(D.collection(db,c),D.where('pts','>',p)))).data().count};
})().catch(e=>{cl=null;throw e}));
const oops=e=>{console.warn(e);const c=String(e?.code||'');return c.includes('popup-closed')||c.includes('cancelled-popup')?'Login cancelado.':c.includes('popup-blocked')?'O navegador bloqueou a janela de login. Libere pop-ups para este site e tente de novo.':c.includes('permission-denied')?'O banco recusou o pedido. Confira as regras do Firestore.':'Não consegui falar com o servidor. Confira a internet e tente de novo.'};
const note=t=>{$('a-msg').textContent=t||'';$('a-msg').hidden=!t};
const view=v=>!$('v-'+v).hidden;
function who(){ // faixa do menu
 $('who').hidden=!ONLINE;$('w-name').textContent=me?.nick?`Jogando como ${me.nick}`:'Jogando como convidado';$('w-in').hidden=!!me?.nick;
}
function acct(state){
 for(const k of['load','out','nick','in'])$('a-'+k).hidden=k!=state;$('a-retry').hidden=true;$('guest').hidden=state=='nick';
 if(state=='in')$('a-name').textContent=me.nick;
 if(state=='nick'){$('nick').value=me?.nick||'';$('a-cancel').textContent=me?.nick?'Cancelar':'Sair'}
 who();
}
async function whoami(){
 const c=await cloud(),uid=c.uid();me=null;
 if(uid)me={uid,nick:(await c.get('jogadores',uid))?.nick||''};
 acct(!me?'out':me.nick?'in':'nick');
}
async function place(m,p){const c=await cloud();return await c.above(COL[m],p)+1}
async function send(){ // salva a rodada pendente se for melhor que a marca atual
 if(!pend||!me?.nick)return;const p=pend;
 try{
  const c=await cloud(),old=(await c.get(COL[p.m],me.uid))?.pts||0;
  if(p.pts>old)await c.put(COL[p.m],me.uid,{nick:me.nick,pts:p.pts});
  const n=await place(p.m,Math.max(p.pts,old));if(pend!=p)return;pend=null;$('a-retry').hidden=true;
  note(p.pts>old?`Sua melhor marca foi salva. Você está em ${n}º lugar.`:`Sua melhor marca continua sendo ${nf(old)} pontos. Você está em ${n}º lugar.`);
 }catch(e){if(pend==p){note(oops(e));$('a-retry').hidden=false}}
}
async function guard(f){const B=$('acct').querySelectorAll('button');for(const b of B)b.disabled=true;try{await f()}catch(e){if(!$('a-load').hidden)acct('out');note(oops(e))}for(const b of B)b.disabled=false}
const refresh=()=>{if(view('rank'))board();if(view('home')&&me?.nick)toMenu();if(view('res')&&me?.nick){$('a-in').hidden=true;$('r-why').textContent='Ranking online'}};
async function board(){
 const tk=++rkTok,m=rkMode,L=$('rk-list');press($('rk-tab'),m);$('rk-pos').textContent='';$('rk-rule').textContent=m=='gap'?'Cada headshot vale mais se o boneco for rápido, estiver longe ou o vão for estreito.':'Alvos pequenos, área aberta e alvos que somem valem mais. Cada erro desconta.';
 L.replaceChildren();$('rk-info').hidden=false;$('rk-info').textContent='Carregando o ranking…';
 try{
  const c=await cloud(),r=await c.top(COL[m]);if(tk!=rkTok)return;
  $('rk-info').hidden=!!r.length;$('rk-info').textContent='Ninguém pontuou ainda. O primeiro lugar está livre.';
  r.forEach((x,i)=>{const li=document.createElement('li');if(x.id==me?.uid)li.className='me';for(const t of[`${i+1}º`,x.nick,nf(x.pts)+' pontos']){const e=document.createElement('span');e.textContent=t;li.append(e)}L.append(li)});
  if(me&&!r.some(x=>x.id==me.uid)){const mine=await c.get(COL[m],me.uid);if(mine){const n=await place(m,mine.pts);if(tk==rkTok)$('rk-pos').textContent=`Você está em ${n}º lugar, com ${nf(mine.pts)} pontos.`}}
 }catch(e){if(tk==rkTok)$('rk-info').textContent=oops(e)}
}
function openRank(){rkMode=cfg.mode;$('rk-slot').append($('acct'));note('');acct('load');show('rank');guard(whoami).then(board)}
function home(){ // entrada: Google ou convidado; quem já entrou antes vai direto ao menu
 $('h-slot').append($('acct'));note('');acct('load');show('home');guard(whoami).then(refresh);
}
function settle(){ // fim da rodada: com login a marca vai sozinha
 const a=$('acct'),m=cfg.mode;pend=null;note('');$('r-rk').hidden=!ONLINE;if(!ONLINE)return;
 const pts=m=='gap'?gapPts():points(),why=s.free&&m=='range'?'Sem o mouse preso, a rodada não entra no ranking.':pts?'':'Faça pelo menos um ponto para entrar no ranking.';
 $('r-why').textContent=why||(me?.nick?'Ranking online':'Entre com Google para salvar esta rodada no ranking');a.hidden=!!why;$('r-slot').append(a);if(why)return;
 pend={m,pts};if(me?.nick){acct('');note('Salvando sua marca…');send()}else{acct('load');guard(async()=>{await whoami();await send();refresh()})}
}
$('rank').onclick=openRank;$('rk-back').onclick=toMenu;$('w-in').onclick=home;
$('guest').onclick=toMenu;$('a-retry').onclick=()=>{note('Salvando sua marca…');send()};
$('rk-tab').onclick=e=>{const b=e.target.closest('button');if(b){rkMode=b.dataset.v;board()}};
const leave=()=>guard(async()=>{const c=await cloud();await c.logout();note('');await whoami();refresh()});
$('a-login').onclick=()=>guard(async()=>{note('');const c=await cloud();await c.login();await whoami();await send();refresh()});
$('a-exit').onclick=leave;
$('a-edit').onclick=()=>{note('');acct('nick');$('nick').focus()};$('a-cancel').onclick=()=>{note('');if(me?.nick)acct('in');else leave()};
$('a-nick').onsubmit=e=>{e.preventDefault();const n=$('nick').value.trim().replace(/\s+/g,' ');if(n.length<2||n.length>16)return note('Use de 2 a 16 caracteres.');
 guard(async()=>{const c=await cloud();await c.put('jogadores',me.uid,{nick:n});for(const k in COL){const o=await c.get(COL[k],me.uid);if(o)await c.put(COL[k],me.uid,{nick:n,pts:o.pts})}me.nick=n;note('');acct('in');await send();refresh()})};
let sure=0;
$('a-del').onclick=()=>{if(Date.now()-sure>6000){sure=Date.now();$('a-del').textContent='Confirmar: apagar tudo';setTimeout(()=>$('a-del').textContent='Apagar minha conta',6000);return}
 sure=0;$('a-del').textContent='Apagar minha conta';guard(async()=>{const c=await cloud();await c.confirm();for(const k of[COL.gap,COL.range,'jogadores'])await c.del(k,me.uid);await c.erase();await whoami();note('Conta apagada: e-mail, apelido e marcas.');refresh()})};

/* ---------- início ---------- */
if(location.hostname=='localhost')window.__mira={get ads(){return[ads,adsA,yaw,pitch,zoomNow()]},hud,fake(c){cl=Promise.resolve(c)},cloud,gl,set gt(v){gt=v},bang,get R(){return R},get s(){return s},get st(){return st},get targets(){return targets},get count(){return count},cfg,step,fire,draw,vfov,setCur:c=>cur=c};
let ok=!!gl;if(ok)try{initGL()}catch(e){console.error(e);ok=false}
if(ok){sync();build();menu();if(ONLINE)home();else{who();show('menu')}requestAnimationFrame(frame)}else show('err');
}
