// @ts-nocheck
/* 程序化美术：从单文件版移植过来的画法函数。
   这些函数只在启动时用来生成贴图，以后放入素材包后可以逐个替换。 */
const TAU=Math.PI*2;
const INK='#2b1d16';
const G={simT:0,vt:0};
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
let _seed=1;
export function setSeed(s){ _seed=s&0x7fffffff||1; }
function srnd(){ _seed=(_seed*1103515245+12345)&0x7fffffff; return _seed/0x7fffffff; }
function srange(a,b){ return a+srnd()*(b-a); }
export { srnd, srange };
export function ell(c,x,y,rx,ry,rot){
  c.beginPath();
  c.ellipse(x,y,rx,ry,rot||0,0,TAU);
}

export function rr(c,x,y,w,h,r){
  r=Math.min(r,w*0.5,h*0.5);
  c.beginPath();
  c.moveTo(x+r,y);
  c.lineTo(x+w-r,y);
  c.quadraticCurveTo(x+w,y,x+w,y+r);
  c.lineTo(x+w,y+h-r);
  c.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
  c.lineTo(x+r,y+h);
  c.quadraticCurveTo(x,y+h,x,y+h-r);
  c.lineTo(x,y+r);
  c.quadraticCurveTo(x,y,x+r,y);
  c.closePath();
}

export function txt(c,s,x,y,size,color,align,outline,outlineColor){
  c.font='700 '+size+'px "PingFang SC","Hiragino Sans GB","Microsoft YaHei",system-ui,sans-serif';
  c.textAlign=align||'center';
  c.textBaseline='middle';
  if(outline!==false){
    c.lineWidth=Math.max(2,size*0.22);
    c.lineJoin='round';
    c.strokeStyle=outlineColor||INK;
    c.strokeText(s,x,y);
  }
  c.fillStyle=color;
  c.fillText(s,x,y);
}

export const OL='#2a1c14';

export let FL=false;
/* 背景物体用更细、更浅的描边，让塔和角色在前景更突出 */
let OUTC='#2a1c14', OUTW=1;
export function setOutline(col,w){ OUTC=col||'#2a1c14'; OUTW=w||1; }
export function setFL(v){ FL=v; }

export const K=col=>FL?'#ffffff':col;

/* 建筑和守望人用的小工具：多边形、带种子的随机数、统一的细描边 */
export function poly(c, pts) { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); }
function lrng(seed) { let s = seed; return () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; }; }
const LINE = 'rgba(32,24,18,0.85)';
function fillLine(c, fill, lw) { c.fillStyle = fill; c.fill(); if (lw) { c.strokeStyle = LINE; c.lineWidth = lw; c.stroke(); } }

export function half(c,cx,cy,ang,col){
  c.save(); c.translate(cx,cy); c.rotate(ang);
  c.fillStyle=col; c.fillRect(0,-400,400,800);
  c.restore();
}

export function shade(c,path,base,dark,light,cx,cy,lw){
  path(); c.fillStyle=K(base); c.fill();
  if(!FL&&(dark||light)){
    c.save(); path(); c.clip();
    if(dark) half(c,cx+1.5,cy,0.35,dark);
    if(light) half(c,cx-2.5,cy-2,Math.PI+0.35,light);
    c.restore();
  }
  if(lw!==0){ path(); c.strokeStyle=OUTC; c.lineWidth=(lw||1.6)*OUTW; c.stroke(); }
}

export function stroke2(c,w,inner,col){
  c.strokeStyle=OL; c.lineWidth=w; c.stroke();
  c.strokeStyle=col; c.lineWidth=inner; c.stroke();
}

export function hexMix(col,t){
  const n=parseInt(col.slice(1),16);
  let r=n>>16,g=(n>>8)&255,b=n&255;
  const m=t>0?255:0,k=Math.abs(t);
  r=Math.round(r+(m-r)*k); g=Math.round(g+(m-g)*k); b=Math.round(b+(m-b)*k);
  return 'rgb('+r+','+g+','+b+')';
}

export function eyeBall(c,x,y,r,lx,angry){
  c.fillStyle='#f4efe0'; ell(c,x,y,r,r); c.fill();
  c.strokeStyle=OL; c.lineWidth=1.1; c.stroke();
  c.fillStyle='#120c08'; ell(c,x+lx,y+0.2,r*0.48,r*0.55); c.fill();
  c.fillStyle='#fff'; ell(c,x+lx-r*0.2,y-r*0.25,r*0.18,r*0.18); c.fill();
  if(angry){
    c.strokeStyle=OL; c.lineWidth=1.4;
    c.beginPath(); c.moveTo(x-r*1.1,y-r*1.25); c.lineTo(x+r*0.9,y-r*0.7); c.stroke();
  }
}

export function pincer(c,sg,open,base,dark){
  c.save(); c.scale(sg,1);
  const A=()=>{ c.beginPath(); c.moveTo(-7.5,0); c.quadraticCurveTo(-10,-14,-1,-19); c.quadraticCurveTo(1.5,-10,3,-3); c.closePath(); };
  c.save(); c.rotate(-open);
  shade(c,A,base,dark,'rgba(255,215,180,0.35)',-2,-8,1.4);
  c.restore();
  c.save(); c.translate(2,-1); c.rotate(open*1.4);
  const B=()=>{ c.beginPath(); c.moveTo(0.5,-2); c.quadraticCurveTo(6.5,-9,7,-15); c.quadraticCurveTo(10.5,-6,6.5,1.5); c.closePath(); };
  shade(c,B,base,dark,null,4,-6,1.3);
  c.restore();
  const P=()=>{ ell(c,-0.5,1.5,8.2,6.6); };
  shade(c,P,base,dark,'rgba(255,215,180,0.35)',-1,1,1.5);
  c.restore();
}

export function bricks(c,path,x0,y0,w,rows,rh,bw){
  c.save(); path(); c.clip();
  c.strokeStyle='rgba(42,28,20,0.45)'; c.lineWidth=1;
  for(let r=0;r<rows;r++){
    const yy=y0+r*rh;
    c.beginPath(); c.moveTo(x0,yy+rh); c.lineTo(x0+w,yy+rh); c.stroke();
    for(let xx=x0+(r%2?bw/2:0);xx<x0+w;xx+=bw){ c.beginPath(); c.moveTo(xx,yy); c.lineTo(xx,yy+rh); c.stroke(); }
  }
  c.fillStyle='rgba(255,255,255,0.10)';
  for(let xx=x0+2;xx<x0+w;xx+=bw) c.fillRect(xx,y0+1,bw*0.5,1.2);
  c.restore();
}

export function stoneBase(c,w,h){
  c.fillStyle='rgba(20,15,5,0.38)';
  ell(c,3,5,w*0.68,13); c.fill();
  const base=()=>{ c.beginPath(); c.moveTo(-w/2,4); c.lineTo(-w/2+5,-h); c.lineTo(w/2-5,-h); c.lineTo(w/2,4); c.quadraticCurveTo(0,11,-w/2,4); c.closePath(); };
  shade(c,base,'#8f8a7e','rgba(20,20,30,0.30)','rgba(255,250,230,0.20)',0,-h/2,1.8);
  bricks(c,base,-w/2,-h,w,Math.ceil((h+8)/7.5),7.5,11);
  c.save(); base(); c.clip();
  c.fillStyle='rgba(70,110,40,0.5)'; ell(c,-w*0.32,2,7,2.2); c.fill(); ell(c,w*0.28,3,5,1.8); c.fill();
  c.restore();
}

export function banner(c,x,y,h,col,wav,emblem){
  c.strokeStyle=OL; c.lineWidth=2.6;
  c.beginPath(); c.moveTo(x,y); c.lineTo(x,y-h); c.stroke();
  c.strokeStyle='#7a5530'; c.lineWidth=1.3; c.stroke();
  c.fillStyle='#c9a24a'; ell(c,x,y-h-1.5,2.2,2.2); c.fill();
  const top=y-h+2;
  c.beginPath();
  c.moveTo(x,top);
  c.quadraticCurveTo(x+10,top+3+wav*0.4,x+20,top+wav);
  c.lineTo(x+16,top+8+wav*0.6);
  c.lineTo(x+20,top+15+wav);
  c.quadraticCurveTo(x+10,top+12+wav*0.4,x,top+14);
  c.closePath();
  c.fillStyle=col; c.fill();
  c.strokeStyle=OL; c.lineWidth=1.3; c.stroke();
  c.fillStyle='rgba(255,255,255,0.22)'; c.fillRect(x+1,top+1.5,9,2);
  if(emblem){ c.fillStyle='#f0e2b0'; ell(c,x+8.5,top+7.5+wav*0.3,3.2,2.6); c.fill(); }
}

export function foliage(c,clumps,cols){
  c.fillStyle=cols[0];
  for(const k of clumps){ ell(c,k[0],k[1],k[2]+1.8,k[2]*0.92+1.8); c.fill(); }
  c.fillStyle=cols[1];
  for(const k of clumps){ ell(c,k[0],k[1],k[2],k[2]*0.92); c.fill(); }
  c.fillStyle=cols[2];
  for(const k of clumps){ ell(c,k[0]-k[2]*0.18,k[1]-k[2]*0.22,k[2]*0.78,k[2]*0.68); c.fill(); }
  c.fillStyle=cols[3];
  for(const k of clumps){ ell(c,k[0]-k[2]*0.38,k[1]-k[2]*0.45,k[2]*0.42,k[2]*0.34,-0.4); c.fill(); }
  c.fillStyle=cols[4];
  for(const k of clumps){
    for(let i=0;i<3;i++){
      const a=srange(3.4,5.2),d=k[2]*srange(0.3,0.75);
      ell(c,k[0]+Math.cos(a)*d,k[1]+Math.sin(a)*d*0.9,srange(1,2),srange(0.8,1.5)); c.fill();
    }
  }
}

export const LEAF=['#22361a','#3a6a2c','#4f8a38','#6aa646','#93c862'];

export const LEAF2=['#22361a','#365f2b','#4a7c36','#5f9842','#86b95a'];

export function drawTree(c,x,y,s){
  c.save(); c.translate(x,y); c.scale(s,s);
  c.fillStyle='rgba(20,35,10,0.32)';
  ell(c,6,2,28,9); c.fill();
  const trunk=()=>{ c.beginPath(); c.moveTo(-7,2); c.quadraticCurveTo(-4,-6,-4,-24); c.lineTo(4,-24); c.quadraticCurveTo(4,-6,8,2); c.quadraticCurveTo(0,4,-7,2); c.closePath(); };
  shade(c,trunk,'#7a5332','rgba(30,12,4,0.45)','rgba(255,220,170,0.18)',0,-10,1.6);
  c.strokeStyle='rgba(40,20,8,0.45)'; c.lineWidth=0.9;
  c.beginPath(); c.moveTo(-1,-4); c.lineTo(-1.5,-18); c.moveTo(2,-2); c.lineTo(2.2,-12); c.stroke();
  const cl=[[-15,-36,12],[14,-37,12],[0,-50,14],[-7,-29,11],[9,-28,11],[0,-39,15],[-9,-46,10],[10,-47,10]];
  foliage(c,cl,LEAF);
  c.restore();
}

export function drawPine(c,x,y,s){
  c.save(); c.translate(x,y); c.scale(s,s);
  c.fillStyle='rgba(20,35,10,0.32)';
  ell(c,6,2,20,7); c.fill();
  const trunk=()=>{ rr(c,-3.5,-14,7,16,2); };
  shade(c,trunk,'#6b4529','rgba(30,12,4,0.45)',null,0,-6,1.4);
  for(let i=0;i<4;i++){
    const w=22-i*4.5,yb=-10-i*13,yt=yb-22;
    const tri=()=>{ c.beginPath(); c.moveTo(-w,yb); c.quadraticCurveTo(-w*0.4,yb-6,0,yt); c.quadraticCurveTo(w*0.4,yb-6,w,yb); c.quadraticCurveTo(0,yb+4,-w,yb); c.closePath(); };
    shade(c,tri,'#3f7436','rgba(10,30,10,0.38)','rgba(190,240,150,0.18)',0,yb-8,1.5);
    c.fillStyle='rgba(150,210,110,0.35)';
    ell(c,-w*0.45,yb-3,w*0.25,1.6,-0.3); c.fill();
  }
  c.restore();
}

export function drawBush(c,x,y,s){
  c.save(); c.translate(x,y); c.scale(s,s);
  c.fillStyle='rgba(20,35,10,0.3)';
  ell(c,3,1,19,6); c.fill();
  foliage(c,[[-10,-7,9],[9,-8,10],[0,-13,11],[-2,-5,10]],LEAF2);
  if(srnd()<0.6){
    c.fillStyle=srnd()<0.5?'#d84a5a':'#f2d36b';
    for(let i=0;i<4;i++){ ell(c,srange(-12,12),srange(-16,-4),1.6,1.6); c.fill(); }
  }
  c.restore();
}

export function drawRock(c,x,y,s){
  c.save(); c.translate(x,y); c.scale(s,s);
  c.fillStyle='rgba(20,30,10,0.3)';
  ell(c,3,2,17,5); c.fill();
  const body=()=>{ c.beginPath(); c.moveTo(-15,2); c.lineTo(-12,-9); c.lineTo(-3,-15); c.lineTo(9,-12); c.lineTo(15,-3); c.lineTo(14,3); c.quadraticCurveTo(0,6,-15,2); c.closePath(); };
  shade(c,body,'#8f8b80','rgba(30,30,40,0.35)',null,0,-5,1.6);
  c.fillStyle='#b9b4a6';
  c.beginPath(); c.moveTo(-12,-9); c.lineTo(-3,-15); c.lineTo(9,-12); c.lineTo(2,-6); c.lineTo(-8,-4); c.closePath(); c.fill();
  c.strokeStyle='rgba(42,28,20,0.45)'; c.lineWidth=1;
  c.beginPath(); c.moveTo(2,-6); c.lineTo(4,2); c.moveTo(-8,-4); c.lineTo(-10,1); c.stroke();
  c.fillStyle='rgba(255,255,255,0.35)';
  ell(c,-4,-12,3,1.2,-0.3); c.fill();
  c.fillStyle='rgba(90,140,50,0.7)';
  ell(c,-9,0,5,1.8); c.fill(); ell(c,8,1,3,1.4); c.fill();
  c.restore();
}

export function drawFlowers(c,x,y){
  const cols=['#f4d35e','#f28fad','#ffffff','#b48ae8'];
  const col=cols[(srnd()*cols.length)|0];
  for(let i=0;i<5;i++){
    const fx=x+srange(-9,9),fy=y+srange(-5,5);
    c.strokeStyle='#3d6f2c'; c.lineWidth=1;
    c.beginPath(); c.moveTo(fx,fy+5); c.lineTo(fx,fy); c.stroke();
    c.fillStyle='rgba(60,30,20,0.5)';
    ell(c,fx+0.5,fy+0.5,2.2,1.8); c.fill();
    c.fillStyle=col;
    ell(c,fx,fy,2,1.6); c.fill();
    c.fillStyle='#e6a92c';
    ell(c,fx,fy,0.7,0.7); c.fill();
  }
}

export function drawFence(c,x,y,len){
  c.save(); c.translate(x,y);
  c.fillStyle='rgba(20,30,10,0.3)';
  rr(c,-4,0,len*20+10,5,2.5); c.fill();
  for(let i=0;i<=len;i++){
    const px=i*20;
    shade(c,()=>{ c.beginPath(); c.moveTo(px-3,3); c.lineTo(px-3,-14); c.lineTo(px,-18); c.lineTo(px+3,-14); c.lineTo(px+3,3); c.closePath(); },'#9a7448','rgba(30,15,5,0.35)',null,px,-6,1.4);
  }
  for(const ry of [-12,-4]){
    shade(c,()=>{ rr(c,-6,ry,len*20+12,4,1.5); },'#b58d5c','rgba(30,15,5,0.25)','rgba(255,230,190,0.2)',len*10,ry+2,1.3);
  }
  c.restore();
}

export function drawHouse(c, x, y, s, variant) {
  if (variant === undefined) variant = (Math.round(x * 7 + y * 3) % 2 + 2) % 2;
  const R = lrng(Math.round(x * 31 + y * 17));
  c.save(); c.translate(x, y); c.scale(s, s);
  c.fillStyle = 'rgba(12,20,10,0.35)'; ell(c, 10, 2, 58, 12); c.fill();
  const P = (pts) => poly(c, pts);
  // 侧墙（暗面）
  P([[4, 0], [40, -10], [40, -48], [4, -38]]); fillLine(c, '#a89c80', 1.1);
  // 正面墙（亮面）
  P([[-38, 0], [4, 0], [4, -38], [-38, -38]]); fillLine(c, '#d7cbac', 1.1);
  // 山墙三角
  P([[-38, -38], [4, -38], [-17, -66]]); fillLine(c, '#d2c5a5', 1.1);
  // 石头地基
  P([[-38, 0], [4, 0], [4, -9], [-38, -9]]); fillLine(c, '#7c766a', 1);
  P([[4, 0], [40, -10], [40, -19], [4, -9]]); fillLine(c, '#676257', 1);
  c.strokeStyle = 'rgba(40,34,28,0.5)'; c.lineWidth = 0.8;
  for (let i = 0; i < 6; i++) { const xx = -36 + i * 7 + (i % 2) * 2; c.beginPath(); c.moveTo(xx, -9); c.lineTo(xx, 0); c.stroke(); }
  c.beginPath(); c.moveTo(-38, -4.5); c.lineTo(4, -4.5); c.moveTo(4, -4.5); c.lineTo(40, -14.5); c.stroke();
  // 木梁
  c.strokeStyle = '#4a3626'; c.lineWidth = 2.4;
  c.beginPath();
  c.moveTo(-38, -9); c.lineTo(-38, -38); c.moveTo(4, -9); c.lineTo(4, -38);
  c.moveTo(-38, -24); c.lineTo(-27, -24); c.moveTo(-6, -24); c.lineTo(4, -24);
  c.moveTo(-38, -38); c.lineTo(4, -38);
  c.moveTo(-17, -38); c.lineTo(-17, -60);
  c.moveTo(40, -19); c.lineTo(40, -48); c.moveTo(22, -14); c.lineTo(22, -43);
  c.moveTo(4, -24); c.lineTo(40, -34);
  c.stroke();
  // 墙面污渍
  for (let i = 0; i < 6; i++) { c.fillStyle = 'rgba(90,76,56,0.12)'; ell(c, -34 + R() * 70, -12 - R() * 24, 3 + R() * 5, 2 + R() * 3); c.fill(); }
  // 门
  c.beginPath(); c.moveTo(-23, -9); c.lineTo(-23, -26); c.quadraticCurveTo(-16, -32, -9, -26); c.lineTo(-9, -9); c.closePath();
  fillLine(c, '#5a3d26', 1);
  c.strokeStyle = 'rgba(20,12,6,0.6)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(-16, -30); c.lineTo(-16, -9); c.stroke();
  c.fillStyle = '#c9a24a'; ell(c, -12, -17, 0.9, 0.9); c.fill();
  // 侧墙窗（带百叶窗，亮灯）
  P([[16, -24], [28, -27.5], [28, -37.5], [16, -34]]); fillLine(c, '#e8b85a', 1);
  c.strokeStyle = '#3b2a1c'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(22, -25.7); c.lineTo(22, -35.7); c.moveTo(16, -29); c.lineTo(28, -32.5); c.stroke();
  P([[12, -23], [16, -24], [16, -34], [12, -33]]); fillLine(c, '#4f6470', 0.8);
  P([[28, -27.5], [32, -28.6], [32, -38.6], [28, -37.5]]); fillLine(c, '#4f6470', 0.8);
  // 山墙小圆窗
  ell(c, -17, -47, 3.4, 3.4); fillLine(c, '#2e2c2c', 1);
  // 屋顶：深色石板瓦，右侧坡面 + 左侧封檐板
  const roof = [[-17, -70], [21, -81], [46, -47], [8, -36]];
  P(roof); fillLine(c, variant ? '#5a4636' : '#4d5763', 1.2);
  c.save(); P(roof); c.clip();
  for (let k = 1; k < 7; k++) {
    const t = k / 7;
    const ax = -17 + (8 + 17) * t, ay = -70 + (-36 + 70) * t, bx = 21 + (46 - 21) * t, by = -81 + (-47 + 81) * t;
    c.strokeStyle = 'rgba(15,18,22,0.45)'; c.lineWidth = 1; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.10)'; c.beginPath(); c.moveTo(ax, ay + 1.2); c.lineTo(bx, by + 1.2); c.stroke();
    for (let j = 0; j < 7; j++) { const u = (j + (k % 2) * 0.5) / 7; c.strokeStyle = 'rgba(15,18,22,0.3)'; c.lineWidth = 0.7; c.beginPath(); const px = ax + (bx - ax) * u, py = ay + (by - ay) * u; c.moveTo(px, py); c.lineTo(px - 3.6, py - 4.9); c.stroke(); }
  }
  for (let i = 0; i < 5; i++) { c.fillStyle = 'rgba(110,120,70,0.35)'; ell(c, 5 + R() * 30, -50 - R() * 18, 3 + R() * 3, 1.5); c.fill(); }
  c.fillStyle = 'rgba(255,240,210,0.12)'; P([[-17, -70], [21, -81], [24, -76], [-13, -66]]); c.fill();
  c.restore();
  P([[-17, -70], [-42, -36], [-39, -34], [-17, -65]]); fillLine(c, '#5a3d26', 1);
  P([[-17, -70], [8, -36], [11, -38], [-15, -72]]); fillLine(c, '#4a3220', 1);
  // 屋檐下阴影
  c.fillStyle = 'rgba(20,14,8,0.25)'; P([[4, -38], [40, -48], [40, -44], [4, -34]]); c.fill();
  // 石砌烟囱和淡烟
  P([[26, -70], [34, -72], [34, -88], [26, -86]]); fillLine(c, '#7c766a', 1);
  P([[24, -86], [36, -89], [36, -92], [24, -89]]); fillLine(c, '#69645a', 0.9);
  for (let i = 0; i < 4; i++) { c.fillStyle = `rgba(220,220,215,${0.22 - i * 0.04})`; ell(c, 31 + i * 4, -96 - i * 8, 4 + i * 2, 3 + i * 1.5); c.fill(); }
  // 门口的生活细节：木桶、木箱、靠墙的船桨、挂着的渔网
  rr(c, -50, -12, 10, 12, 3); fillLine(c, '#7a5534', 1);
  c.strokeStyle = '#3a3a3a'; c.lineWidth = 1; c.beginPath(); c.moveTo(-50, -9); c.lineTo(-40, -9); c.moveTo(-50, -3); c.lineTo(-40, -3); c.stroke();
  rr(c, 42, -10, 11, 9, 1); fillLine(c, '#8a6a44', 1);
  c.strokeStyle = 'rgba(40,24,10,0.6)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(42, -5.5); c.lineTo(53, -5.5); c.stroke();
  c.strokeStyle = '#6b4a2e'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-41, 0); c.lineTo(-34, -30); c.stroke();
  c.fillStyle = '#6b4a2e'; ell(c, -34.5, -28, 1.8, 4.5, 0.25); c.fill();
  c.strokeStyle = 'rgba(70,60,45,0.55)'; c.lineWidth = 0.6;
  for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(30 + i * 2, -40); c.quadraticCurveTo(31 + i * 2, -30, 28 + i * 2.5, -20); c.stroke(); }
  for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(29, -36 + i * 5); c.lineTo(39, -38 + i * 5); c.stroke(); }
  c.restore();
}

export function drawPlotStatic(c,x,y){
  c.fillStyle='rgba(30,25,10,0.32)';
  ell(c,x+3,y+6,40,20); c.fill();
  c.fillStyle='#8a6a42';
  ell(c,x,y+1,36,24); c.fill();
  c.fillStyle='#a5845a';
  ell(c,x-2,y-1,30,19); c.fill();
  for(let i=0;i<18;i++){
    c.fillStyle=srnd()<0.5?'rgba(70,50,30,0.4)':'rgba(230,210,170,0.4)';
    ell(c,x+srange(-24,24),y+srange(-14,14),srange(1,2.4),srange(0.8,1.6)); c.fill();
  }
  const n=14;
  for(let i=0;i<n;i++){
    const a=i/n*TAU+0.1,sx=x+Math.cos(a)*34,sy=y+Math.sin(a)*22+1;
    const r=srange(5,7);
    shade(c,()=>{ ell(c,sx,sy,r,r*0.75); },sy>y?'#8b867a':'#a39e90','rgba(20,20,30,0.35)','rgba(255,255,240,0.25)',sx,sy,1.3);
  }
  shade(c,()=>{ ell(c,x,y-2,18,11); },'#a8a294','rgba(20,20,30,0.3)','rgba(255,255,240,0.2)',x,y-2,1.4);
  c.strokeStyle='rgba(42,28,20,0.35)'; c.lineWidth=1;
  c.beginPath(); c.moveTo(x-10,y-6); c.lineTo(x-2,y+2); c.lineTo(x+8,y-1); c.stroke();
}

export function drawCrab(c,e){
  const s=e.r/17;
  FL=e.hitFlash>0;
  c.save();
  c.translate(e.x,e.y-e.airY);
  c.scale(e.face<0?-s:s,s);
  const walk=e.walk*6;
  c.lineCap='round'; c.lineJoin='round';
  for(let i=0;i<3;i++){
    for(const sg of [-1,1]){
      const ph=Math.sin(walk+i*1.9+(sg>0?Math.PI:0));
      const bx=sg*8,by=-8+i*3.2;
      const kx=sg*(15+i*1.5),ky=by-6+ph*2.2;
      const fx=sg*(18+i*2.5),fy=1+ph*1.2;
      c.beginPath(); c.moveTo(bx,by); c.lineTo(kx,ky); c.lineTo(fx,fy);
      stroke2(c,4,2.4,K('#b84a35'));
    }
  }
  const body=()=>{ c.beginPath(); c.moveTo(-15,-8); c.quadraticCurveTo(-16,-22,0,-23); c.quadraticCurveTo(16,-22,15,-8); c.quadraticCurveTo(8,-2,0,-2); c.quadraticCurveTo(-8,-2,-15,-8); c.closePath(); };
  shade(c,body,'#d4553c','rgba(70,10,10,0.38)','rgba(255,200,160,0.30)',0,-12,1.7);
  if(!FL){
    c.save(); body(); c.clip();
    c.fillStyle='rgba(120,25,15,0.35)';
    for(const [sx,sy,r] of [[-7,-16,2],[4,-18,1.6],[8,-12,1.4],[-3,-10,1.3],[-10,-11,1.2]]){ ell(c,sx,sy,r,r*0.8); c.fill(); }
    c.strokeStyle='rgba(90,20,10,0.5)'; c.lineWidth=1;
    c.beginPath(); c.moveTo(-12,-6); c.quadraticCurveTo(0,-1,12,-6); c.stroke();
    c.restore();
  }
  c.fillStyle=K('#e8735a'); c.strokeStyle=OL; c.lineWidth=1.2;
  for(const sx of [-12,12]){ c.beginPath(); c.moveTo(sx-2,-16); c.lineTo(sx+(sx<0?-3:3),-21); c.lineTo(sx+2,-17); c.closePath(); c.fill(); c.stroke(); }
  for(const ex of [-4,4]){
    c.beginPath(); c.moveTo(ex,-21); c.lineTo(ex*1.3,-27);
    stroke2(c,2.6,1.3,K('#d4553c'));
    eyeBall(c,ex*1.3,-28.5,2.6,0.8,false);
  }
  const sw=e.swing>0?Math.sin((1-e.swing/0.3)*Math.PI):0;
  for(const [sg,big] of [[-1,0.8],[1,1.0]]){
    c.save();
    c.translate(sg*14,-11);
    c.beginPath(); c.moveTo(0,0); c.lineTo(sg*7,-4);
    stroke2(c,4,2.4,K('#c44e37'));
    c.translate(sg*9,-7);
    c.rotate(-sg*(0.45-sw*0.35));
    c.scale(big,big);
    pincer(c,sg,0.1+sw*0.35,'#e0614a','rgba(70,10,10,0.35)');
    c.restore();
  }
  c.restore();
  FL=false;
}

export function drawLoach(c,e){
  const s=e.r/14;
  FL=e.hitFlash>0;
  c.save();
  c.translate(e.x,e.y-e.airY-4);
  c.rotate(e.ang);
  c.scale(s,e.face<0?-s:s);
  const t=e.walk*9;
  const w=k=>Math.sin(t-k*0.18)*3.2*(0.3+(18-k)/36);
  const top=[],bot=[];
  for(let k=18;k>=-22;k-=4){
    const th=k>10?5.5-(k-10)*0.35:(k>-12?5.5:5.5-(-12-k)*0.45);
    top.push([k,w(k)-th]); bot.push([k,w(k)+th*0.85]);
  }
  const body=()=>{
    c.beginPath();
    c.moveTo(20,w(18));
    top.forEach(p=>c.lineTo(p[0],p[1]));
    c.lineTo(-24,w(-22));
    for(let i=bot.length-1;i>=0;i--) c.lineTo(bot[i][0],bot[i][1]);
    c.closePath();
  };
  c.beginPath(); c.moveTo(-20,w(-20)); c.lineTo(-30,w(-26)-7); c.lineTo(-27,w(-24)); c.lineTo(-30,w(-26)+7); c.closePath();
  c.fillStyle=K('#2f6f62'); c.fill(); c.strokeStyle=OL; c.lineWidth=1.3; c.stroke();
  c.beginPath(); c.moveTo(6,w(6)-5); c.quadraticCurveTo(-4,w(-4)-11,-16,w(-16)-5); c.lineTo(-10,w(-10)-4); c.closePath();
  c.fillStyle=K('#2f6f62'); c.fill(); c.stroke();
  body(); c.fillStyle=K('#4fa891'); c.fill();
  if(!FL){
    c.save(); body(); c.clip();
    c.fillStyle='#b5e6cf';
    c.beginPath(); c.moveTo(20,w(18)+1); bot.forEach(p=>c.lineTo(p[0],p[1]-1.5)); c.lineTo(-24,w(-22)+1); c.lineTo(-24,30); c.lineTo(20,30); c.closePath(); c.fill();
    c.fillStyle='rgba(20,60,50,0.45)';
    for(let k=-16;k<12;k+=6){ ell(c,k,w(k)-2.5,1.6,1.1); c.fill(); }
    c.fillStyle='rgba(255,255,255,0.45)';
    ell(c,6,w(6)-3.6,7,1.1); c.fill();
    c.restore();
  }
  body(); c.strokeStyle=OL; c.lineWidth=1.5; c.stroke();
  c.strokeStyle=OL; c.lineWidth=0.9;
  for(const [dy,ex] of [[1,5],[2.5,3]]){
    c.beginPath(); c.moveTo(19,w(18)+dy); c.quadraticCurveTo(23,w(18)+dy+2,22+ex*0.4,w(18)+dy+ex); c.stroke();
  }
  eyeBall(c,13,w(13)-1.5,2.4,0.6,true);
  c.restore();
  FL=false;
}

export function drawOcto(c,e){
  const s=e.r/20;
  FL=e.hitFlash>0;
  c.save();
  c.translate(e.x,e.y-e.airY);
  c.scale(e.face<0?-s:s,s);
  const t=e.walk*3;
  const bob=Math.sin(t)*1.5;
  c.lineCap='round';
  for(let i=0;i<6;i++){
    const bx=-13+i*5.2,sw=Math.sin(t+i*1.1);
    c.beginPath();
    c.moveTo(bx,-8+bob);
    c.quadraticCurveTo(bx+sw*6,0,bx+sw*4+(i<3?-4:4),5);
    c.quadraticCurveTo(bx+sw*2+(i<3?-8:8),8,bx+(i<3?-7:7),4);
    stroke2(c,5.2,3.4,K(i%2?'#7d4bb5':'#8f58c9'));
    if(!FL){
      c.fillStyle='#e8c8f5';
      ell(c,bx+sw*4+(i<3?-4:4),4.5,0.9,0.9); c.fill();
    }
  }
  c.save(); c.translate(15,-6+bob); c.rotate(0.12);
  c.beginPath(); c.moveTo(0,10); c.lineTo(0,-28);
  stroke2(c,3.6,2,K('#d97a6a'));
  c.fillStyle=K('#d97a6a');
  for(const [bx,by] of [[-3,-22],[3,-18],[-2.5,-14]]){ ell(c,bx,by,1.6,1.6); c.fill(); c.strokeStyle=OL; c.lineWidth=0.9; c.stroke(); }
  if(!FL){
    const pg=0.6+0.4*Math.sin(G.simT*4);
    c.fillStyle='rgba(180,140,255,'+(0.25*pg)+')'; ell(c,0,-31,7,7); c.fill();
  }
  c.fillStyle=K('#e9e2ff'); ell(c,0,-31,3.4,3.4); c.fill(); c.strokeStyle=OL; c.lineWidth=1.1; c.stroke();
  c.restore();
  const head=()=>{ c.beginPath(); c.moveTo(-15,-6+bob); c.quadraticCurveTo(-19,-32+bob,0,-34+bob); c.quadraticCurveTo(19,-32+bob,15,-6+bob); c.quadraticCurveTo(0,-1+bob,-15,-6+bob); c.closePath(); };
  shade(c,head,'#9a62d3','rgba(40,10,70,0.38)','rgba(240,210,255,0.28)',0,-18+bob,1.7);
  if(!FL){
    c.save(); head(); c.clip();
    c.fillStyle='rgba(70,30,120,0.4)';
    for(const [sx,sy,r] of [[-8,-26,2.2],[6,-28,1.8],[-3,-30,1.4],[10,-20,1.5]]){ ell(c,sx,sy+bob,r,r*0.8); c.fill(); }
    c.restore();
  }
  c.fillStyle=K('#4a2a6e');
  c.beginPath(); c.moveTo(-15,-12+bob); c.quadraticCurveTo(0,-20+bob,15,-12+bob); c.lineTo(15,-9+bob); c.quadraticCurveTo(0,-16+bob,-15,-9+bob); c.closePath(); c.fill();
  c.strokeStyle=OL; c.lineWidth=1.1; c.stroke();
  for(let i=0;i<5;i++){
    c.fillStyle=K(i%2?'#f2e6c8':'#e9a6b8');
    ell(c,-8+i*4,-5+bob+Math.abs(i-2)*-0.6,1.8,1.5); c.fill(); c.strokeStyle=OL; c.lineWidth=0.8; c.stroke();
  }
  eyeBall(c,-4,-19+bob,3,0.8,true);
  eyeBall(c,5,-19+bob,3.4,0.8,true);
  c.restore();
  FL=false;
}

export function drawFlyer(c,e){
  const s=e.r/16;
  FL=e.hitFlash>0;
  c.save();
  c.translate(e.x,e.y-e.airY);
  c.scale(e.face<0?-s:s,s);
  const flap=Math.sin(e.walk*14)*0.7;
  for(const sg of [-1,1]){
    c.save();
    c.translate(-1,sg*2-2);
    c.rotate(sg*(0.45+flap)-0.15);
    const wing=()=>{ c.beginPath(); c.moveTo(0,0); c.quadraticCurveTo(-8,sg*16,-24,sg*14); c.quadraticCurveTo(-18,sg*8,-20,sg*3); c.quadraticCurveTo(-10,sg*2,0,0); c.closePath(); };
    wing(); c.fillStyle=FL?'#fff':(sg<0?'rgba(170,225,250,0.92)':'rgba(140,205,240,0.92)'); c.fill();
    c.strokeStyle=OL; c.lineWidth=1.3; c.stroke();
    if(!FL){
      c.strokeStyle='rgba(40,90,130,0.5)'; c.lineWidth=0.8;
      for(let k=1;k<4;k++){ c.beginPath(); c.moveTo(-1,0); c.lineTo(-6-k*5,sg*(5+k*3)); c.stroke(); }
    }
    c.restore();
  }
  c.beginPath(); c.moveTo(-14,-1); c.lineTo(-25,-9); c.lineTo(-21,-1); c.lineTo(-25,7); c.closePath();
  c.fillStyle=K('#2f6f98'); c.fill(); c.strokeStyle=OL; c.lineWidth=1.3; c.stroke();
  const body=()=>{ c.beginPath(); c.moveTo(16,-1); c.quadraticCurveTo(10,-9,-4,-7); c.quadraticCurveTo(-14,-5,-16,-1); c.quadraticCurveTo(-12,5,-2,6); c.quadraticCurveTo(10,6,16,-1); c.closePath(); };
  body(); c.fillStyle=K('#3f93c8'); c.fill();
  if(!FL){
    c.save(); body(); c.clip();
    c.fillStyle='#d9eef7'; c.fillRect(-20,0,40,10);
    c.fillStyle='rgba(20,50,90,0.35)'; c.fillRect(-20,-12,40,6);
    c.strokeStyle='rgba(255,255,255,0.35)'; c.lineWidth=0.8;
    for(let k=-10;k<8;k+=4){ c.beginPath(); c.arc(k,-2,3,-1.2,1.2); c.stroke(); }
    c.restore();
  }
  body(); c.strokeStyle=OL; c.lineWidth=1.5; c.stroke();
  c.strokeStyle=OL; c.lineWidth=1; c.beginPath(); c.moveTo(16,-1); c.lineTo(12,1); c.stroke();
  eyeBall(c,9,-3,2.6,0.7,true);
  c.restore();
  FL=false;
}

export function drawTurtle(c,e){
  const s=e.r/22;
  FL=e.hitFlash>0;
  c.save();
  c.translate(e.x,e.y);
  c.scale(e.face<0?-s:s,s);
  const bob=Math.sin(e.walk*5)*1.2;
  for(let i=0;i<4;i++){
    const lx=-14+(i%2)*24+(i>1?4:0);
    const st=Math.sin(e.walk*5+i*1.6)*3;
    shade(c,()=>{ ell(c,lx+st,7,6,5); },'#7fa86a','rgba(20,40,10,0.35)',null,lx+st,7,1.4);
    c.fillStyle=K('#e8e0c8');
    for(const k of [-3,0,3]){ ell(c,lx+st+k,10.5,1,0.8); c.fill(); }
  }
  shade(c,()=>{ ell(c,24,-4+bob,8,7); },'#8fb87a','rgba(20,40,10,0.35)','rgba(230,255,200,0.25)',24,-4+bob,1.5);
  eyeBall(c,27,-6+bob,2.6,0.6,true);
  c.strokeStyle=OL; c.lineWidth=1; c.beginPath(); c.moveTo(26,-1+bob); c.lineTo(31,-2+bob); c.stroke();
  const shell=()=>{ c.beginPath(); c.moveTo(-23,4+bob); c.quadraticCurveTo(-23,-27+bob,0,-27+bob); c.quadraticCurveTo(21,-27+bob,21,4+bob); c.closePath(); };
  shade(c,shell,'#6f7b80','rgba(10,15,25,0.42)','rgba(230,240,250,0.3)',0,-12+bob,1.8);
  if(!FL){
    c.save(); shell(); c.clip();
    c.strokeStyle='rgba(30,30,40,0.6)'; c.lineWidth=1.3;
    c.beginPath();
    c.moveTo(-12,4+bob); c.lineTo(-9,-12+bob); c.lineTo(-14,-24+bob);
    c.moveTo(-9,-12+bob); c.lineTo(8,-12+bob); c.lineTo(12,-24+bob);
    c.moveTo(8,-12+bob); c.lineTo(12,4+bob);
    c.moveTo(-1,-12+bob); c.lineTo(-1,-27+bob);
    c.stroke();
    c.fillStyle='#d9dde0';
    for(const [rx,ry] of [[-16,-4],[-4,-6],[10,-5],[-6,-19],[5,-20],[16,-14],[-17,-16]]){ ell(c,rx,ry+bob,1.3,1.3); c.fill(); }
    c.fillStyle='rgba(180,90,40,0.45)';
    ell(c,-12,-8+bob,4,2); c.fill(); ell(c,12,-18+bob,3,1.6); c.fill();
    c.restore();
  }
  shade(c,()=>{ rr(c,-25,0+bob,48,7,3.5); },'#4f585c','rgba(0,0,0,0.3)','rgba(255,255,255,0.18)',0,3+bob,1.6);
  c.fillStyle=K('#c9a24a');
  ell(c,-1,-28+bob,3,3); c.fill(); c.strokeStyle=OL; c.lineWidth=1.1; c.stroke();
  c.restore();
  FL=false;
}

export function drawBoss(c,e){
  const s=e.r/40;
  FL=e.hitFlash>0&&e.invuln<=0;
  c.save();
  c.translate(e.x,e.y-e.airY);
  c.scale(e.face<0?-s:s,s);
  const bob=Math.sin(e.walk*3)*2;
  const spiral=(cx,cy,R)=>{
    const sh=()=>{ c.beginPath(); c.moveTo(cx-R,cy+R*0.55); c.quadraticCurveTo(cx-R*1.12,cy-R*0.9,cx-R*0.05,cy-R); c.quadraticCurveTo(cx+R*1.05,cy-R*0.95,cx+R*0.95,cy+R*0.1); c.quadraticCurveTo(cx+R*0.7,cy+R*0.75,cx-R,cy+R*0.55); c.closePath(); };
    shade(c,sh,'#c08a52','rgba(60,25,5,0.42)','rgba(255,235,200,0.3)',cx,cy,2.2);
    if(!FL){
      c.save(); sh(); c.clip();
      c.strokeStyle='rgba(70,35,10,0.55)'; c.lineWidth=2.4;
      c.beginPath();
      for(let a=0;a<TAU*2.2;a+=0.15){
        const r=R*0.95*(1-a/(TAU*2.4));
        const x=cx+R*0.1+Math.cos(a+2.2)*r,y=cy-R*0.05+Math.sin(a+2.2)*r*0.85;
        if(a===0) c.moveTo(x,y); else c.lineTo(x,y);
      }
      c.stroke();
      c.fillStyle='#e8dcc4';
      for(const [bx,by] of [[-0.6,0.2],[-0.3,-0.6],[0.5,-0.5],[0.7,0.15]]){
        ell(c,cx+bx*R,cy+by*R,4,3); c.fill(); c.strokeStyle=OL; c.lineWidth=1; c.stroke();
        c.fillStyle='#7a6a58'; ell(c,cx+bx*R,cy+by*R-0.6,1.4,1); c.fill(); c.fillStyle='#e8dcc4';
      }
      c.restore();
    }
  };
  if(e.shell>0){
    c.save();
    c.rotate(Math.sin(G.simT*7)*0.06);
    spiral(-2,-22,34);
    c.fillStyle='#1d140e'; ell(c,22,-6,8,10); c.fill();
    eyeBall(c,22,-8,2.6,0.6,true);
    c.restore();
    c.restore();
    FL=false;
    return;
  }
  for(let i=0;i<3;i++){
    for(const sg of [-1,1]){
      const ph=Math.sin(e.walk*6+i*1.9+(sg>0?Math.PI:0));
      const bx=8+sg*6,by=-4+i*5;
      c.beginPath(); c.moveTo(bx,by); c.lineTo(bx+sg*12+i*3,by-6+ph*3); c.lineTo(bx+sg*16+i*4,10+ph*2);
      stroke2(c,6,4,K('#b8402c'));
    }
  }
  spiral(-14,-22+bob,32);
  const body=()=>{ c.beginPath(); c.moveTo(0,-2+bob); c.quadraticCurveTo(-2,-26+bob,16,-28+bob); c.quadraticCurveTo(34,-26+bob,34,-6+bob); c.quadraticCurveTo(30,4+bob,14,4+bob); c.quadraticCurveTo(2,4+bob,0,-2+bob); c.closePath(); };
  shade(c,body,'#d24a34','rgba(70,10,10,0.4)','rgba(255,200,170,0.3)',16,-12+bob,2);
  const helm=()=>{ c.beginPath(); c.moveTo(6,-24+bob); c.quadraticCurveTo(10,-40+bob,22,-40+bob); c.quadraticCurveTo(34,-38+bob,32,-24+bob); c.closePath(); };
  shade(c,helm,'#7d878c','rgba(10,15,25,0.4)','rgba(240,245,250,0.35)',20,-32+bob,1.7);
  if(!FL){
    c.fillStyle='rgba(170,80,40,0.5)'; ell(c,12,-30+bob,3,1.6); c.fill();
    c.fillStyle='#d9dde0'; for(const rx of [9,16,23,29]){ ell(c,rx,-25.5+bob,1.1,1.1); c.fill(); }
  }
  c.beginPath(); c.moveTo(20,-40+bob); c.quadraticCurveTo(8,-56+bob,-6,-50+bob); c.quadraticCurveTo(6,-48+bob,16,-38+bob); c.closePath();
  c.fillStyle=K('#2c5a8a'); c.fill(); c.strokeStyle=OL; c.lineWidth=1.3; c.stroke();
  eyeBall(c,26,-17+bob,4.2,1,true);
  eyeBall(c,17,-16+bob,3.4,1,true);
  c.strokeStyle=OL; c.lineWidth=1.6; c.beginPath(); c.moveTo(20,-6+bob); c.quadraticCurveTo(26,-9+bob,31,-6+bob); c.stroke();
  const sw=e.swing>0?Math.sin((1-e.swing/0.3)*Math.PI):0;
  c.save();
  c.translate(30,0+bob);
  c.rotate(0.15-sw*0.5);
  c.beginPath(); c.moveTo(0,0); c.lineTo(10,4);
  stroke2(c,7,5,K('#c44e37'));
  c.translate(16,4);
  c.rotate(1.25);
  c.scale(1.7,1.7);
  pincer(c,1,0.15+sw*0.4,'#e0614a','rgba(70,10,10,0.38)');
  c.restore();
  c.save();
  c.translate(8,0+bob);
  c.rotate(-0.5);
  c.scale(1.05,1.05);
  pincer(c,-1,0.1,'#d85840','rgba(70,10,10,0.38)');
  c.restore();
  c.restore();
  FL=false;
}

export function drawGuardBody(c,g){
  const lvl=g.lvl;
  FL=g.hitFlash>0;
  const s=1.05+lvl*0.05;
  c.save();
  c.scale(s,s);
  const bob=g.moving?Math.abs(Math.sin(g.walk*3))*1.6:Math.sin(g.walk)*0.6;
  const st=g.moving?Math.sin(g.walk*3)*2.4:0;
  const sw=g.swing>0?Math.sin((1-g.swing/0.3)*Math.PI):0;
  c.lineCap='round';
  for(const [lx,k] of [[-3,st],[3,-st]]){
    c.fillStyle=K('#3c3a44'); rr(c,lx-2.2+k*0.4,-11,4.4,10,1.5); c.fill(); c.strokeStyle=OL; c.lineWidth=1.3; c.stroke();
    c.fillStyle=K('#4a3326'); rr(c,lx-2.6+k*0.6,-2,5.6,3,1.2); c.fill(); c.stroke();
  }
  c.save();
  c.translate(5,-17+bob);
  c.rotate(-0.2+sw*1.2);
  c.translate(sw*4,0);
  c.beginPath(); c.moveTo(0,10); c.lineTo(0,-22);
  stroke2(c,3.6,2,K('#8b6a42'));
  c.fillStyle=K('#c9ced3');
  c.beginPath(); c.moveTo(-2.4,-21); c.lineTo(0,-30); c.lineTo(2.4,-21); c.closePath(); c.fill();
  c.strokeStyle=OL; c.lineWidth=1.1; c.stroke();
  if(!FL){ c.fillStyle='rgba(255,255,255,0.6)'; c.fillRect(-0.8,-28,0.9,6); }
  c.restore();
  const torso=()=>{ c.beginPath(); c.moveTo(-6,-22+bob); c.lineTo(6,-22+bob); c.lineTo(7,-10); c.lineTo(-7,-10); c.closePath(); };
  shade(c,torso,'#36618a','rgba(10,20,40,0.35)','rgba(255,255,255,0.18)',0,-16,1.5);
  if(!FL){
    c.fillStyle='#d8b04a'; c.fillRect(-1,-22+bob,2,12-bob);
    c.fillStyle='#5a3a22'; rr(c,-7,-13,14,2.6,1); c.fill(); c.strokeStyle=OL; c.lineWidth=1; c.stroke();
    c.fillStyle='#c9a24a'; rr(c,-1.6,-13.3,3.2,3.2,0.8); c.fill();
  }
  if(lvl>=2){
    shade(c,()=>{ ell(c,-5,-21+bob,3.6,2.6); },'#9aa3aa','rgba(20,30,40,0.35)','rgba(255,255,255,0.35)',-5,-21+bob,1.1);
  }
  c.fillStyle=K('#e2b48c'); ell(c,0.5,-25.5+bob,4.2,4.4); c.fill(); c.strokeStyle=OL; c.lineWidth=1.3; c.stroke();
  if(!FL){ c.fillStyle='rgba(120,60,30,0.3)'; ell(c,2,-24.5+bob,2.4,3); c.fill(); }
  c.fillStyle='#1d140e'; ell(c,2.6,-25.6+bob,0.7,0.9); c.fill();
  const helm=()=>{ c.beginPath(); c.ellipse(0.5,-27.5+bob,5.2,4.4,0,Math.PI,TAU); c.closePath(); };
  shade(c,helm,lvl>=3?'#b8bec4':'#9aa3aa','rgba(20,30,40,0.35)','rgba(255,255,255,0.35)',0.5,-29+bob,1.3);
  c.fillStyle=K('#7f888f'); ell(c,0.5,-27.6+bob,8,1.8); c.fill(); c.strokeStyle=OL; c.lineWidth=1.2; c.stroke();
  if(!FL){ c.fillStyle='rgba(255,255,255,0.55)'; ell(c,-2,-30.5+bob,1.6,0.8,-0.4); c.fill(); }
  if(lvl>=3){
    c.beginPath(); c.moveTo(0.5,-31.5+bob); c.quadraticCurveTo(-6,-38+bob,-9,-33+bob); c.quadraticCurveTo(-5,-34+bob,0.5,-30+bob);
    c.fillStyle=K('#b8323a'); c.fill(); c.strokeStyle=OL; c.lineWidth=1; c.stroke();
  }
  c.save();
  c.translate(-6,-17+bob);
  c.rotate(0.08-sw*0.15);
  const k=lvl>=3?1.18:1;
  c.scale(k,k);
  const sh=()=>{ c.beginPath(); c.moveTo(-6,-7); c.lineTo(6,-7); c.lineTo(6,1); c.quadraticCurveTo(5,7,0,10); c.quadraticCurveTo(-5,7,-6,1); c.closePath(); };
  shade(c,sh,'#8a5a32','rgba(30,15,5,0.35)','rgba(255,230,180,0.25)',0,0,1.5);
  if(!FL){
    c.save(); sh(); c.clip(); c.fillStyle='#36618a'; c.fillRect(-1.6,-8,3.2,20); c.fillRect(-7,-2.5,14,3.2); c.restore();
    c.strokeStyle=lvl>=2?'#e8c050':'#a88a4a'; c.lineWidth=1.3; sh(); c.stroke();
    c.fillStyle='#d8dde0'; ell(c,0,-1,1.6,1.6); c.fill();
  }
  c.restore();
  c.restore();
  FL=false;
}

/* 卫兵哨所：1 级石木岗哨小屋，2 级加木制瞭望台，3 级石砌小要塞（旗帜在游戏里单独画，会飘动） */
function stoneWall(c, pts, base, rows, R, dark) {
  poly(c, pts); c.fillStyle = base; c.fill();
  c.save(); poly(c, pts); c.clip();
  const ys = pts.map(p => p[1]), xs = pts.map(p => p[0]);
  const y0 = Math.min(...ys), y1 = Math.max(...ys), x0 = Math.min(...xs), x1 = Math.max(...xs);
  const rh = (y1 - y0) / rows;
  for (let r = 0; r <= rows + 2; r++) {
    const y = y1 - r * rh;
    for (let x = x0 - 8 + (r % 2) * 5; x < x1 + 8; x += 10) {
      c.fillStyle = `rgba(${R() < 0.5 ? '40,34,28' : '255,250,235'},${0.05 + R() * 0.09})`;
      c.fillRect(x, y - rh, 10, rh);
    }
  }
  c.strokeStyle = 'rgba(40,34,28,0.42)'; c.lineWidth = 0.8;
  for (let r = 0; r <= rows + 2; r++) {
    const y = y1 - r * rh;
    c.beginPath(); c.moveTo(x0 - 10, y); c.lineTo(x1 + 10, y); c.stroke();
    for (let x = x0 - 8 + (r % 2) * 5; x < x1 + 8; x += 10) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - rh); c.stroke(); }
  }
  if (dark) { c.fillStyle = dark; c.fillRect(x0 - 10, y0 - 10, x1 - x0 + 20, y1 - y0 + 20); }
  c.restore();
  poly(c, pts); c.strokeStyle = LINE; c.lineWidth = 1.1; c.stroke();
}
function slateRoof(c, pts, col, rows, R) {
  poly(c, pts); fillLine(c, col, 1.2);
  c.save(); poly(c, pts); c.clip();
  const [a, b, cc, d] = pts;
  for (let k = 1; k < rows; k++) {
    const t = k / rows;
    const ax = a[0] + (d[0] - a[0]) * t, ay = a[1] + (d[1] - a[1]) * t, bx = b[0] + (cc[0] - b[0]) * t, by = b[1] + (cc[1] - b[1]) * t;
    c.strokeStyle = 'rgba(15,18,22,0.45)'; c.lineWidth = 1; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.10)'; c.beginPath(); c.moveTo(ax, ay + 1.1); c.lineTo(bx, by + 1.1); c.stroke();
  }
  for (let i = 0; i < 4; i++) { c.fillStyle = 'rgba(110,120,70,0.3)'; ell(c, a[0] + (cc[0] - a[0]) * R(), a[1] + (cc[1] - a[1]) * R(), 2.5, 1.2); c.fill(); }
  c.fillStyle = 'rgba(255,240,210,0.12)'; poly(c, [a, b, [b[0] + (cc[0] - b[0]) * 0.12, b[1] + (cc[1] - b[1]) * 0.12], [a[0] + (d[0] - a[0]) * 0.12, a[1] + (d[1] - a[1]) * 0.12]]); c.fill();
  c.restore();
}
function heater(c, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s);
  poly(c, [[-6, -7], [6, -7], [6, 1], [0, 8], [-6, 1]]); fillLine(c, '#2c5a8a', 1);
  c.fillStyle = '#d8b04a'; c.fillRect(-1, -6, 2, 12); c.fillRect(-5, -2.5, 10, 2);
  poly(c, [[-6, -7], [6, -7], [6, 1], [0, 8], [-6, 1]]); c.strokeStyle = '#d8b04a'; c.lineWidth = 1; c.stroke();
  c.restore();
}
function torch(c, x, y) {
  c.strokeStyle = '#2b2b2e'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 2.5, y - 5); c.stroke();
  const g = c.createRadialGradient(x + 2.5, y - 8, 0.5, x + 2.5, y - 8, 10); g.addColorStop(0, 'rgba(255,200,100,0.5)'); g.addColorStop(1, 'rgba(255,200,100,0)');
  c.fillStyle = g; ell(c, x + 2.5, y - 8, 10, 10); c.fill();
  c.fillStyle = '#ffb347'; c.beginPath(); c.moveTo(x + 0.5, y - 6); c.quadraticCurveTo(x + 2.5, y - 13, x + 4.5, y - 6); c.closePath(); c.fill();
  c.fillStyle = '#fff1b0'; ell(c, x + 2.5, y - 7.5, 0.9, 1.6); c.fill();
}
function spearRack(c, x, y) {
  c.strokeStyle = '#4a3220'; c.lineWidth = 1.4;
  c.beginPath(); c.moveTo(x - 6, y); c.lineTo(x - 6, y - 12); c.moveTo(x + 6, y); c.lineTo(x + 6, y - 12); c.moveTo(x - 8, y - 9); c.lineTo(x + 8, y - 9); c.stroke();
  for (const dx of [-4, 0, 4]) {
    c.strokeStyle = '#7a5530'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(x + dx, y); c.lineTo(x + dx + 1.5, y - 26); c.stroke();
    c.fillStyle = '#b8bec4'; poly(c, [[x + dx + 0.3, y - 26], [x + dx + 1.5, y - 31], [x + dx + 2.7, y - 26]]); c.fill();
  }
}
function guardHut(c, R, lit) {
  // 石头底座
  poly(c, [[-36, 4], [-36, -3], [36, -3], [36, 4], [30, 8], [-30, 8]]); fillLine(c, '#837d70', 1);
  // 侧墙（暗面）：下半石头，上半木板
  stoneWall(c, [[6, -2], [32, -10], [32, -22], [6, -14]], '#8a8476', 3, R, 'rgba(20,20,30,0.22)');
  poly(c, [[6, -14], [32, -22], [32, -40], [6, -32]]); fillLine(c, '#6b4a2e', 1);
  c.strokeStyle = 'rgba(25,14,6,0.55)'; c.lineWidth = 0.8;
  for (let i = 1; i < 6; i++) { const x = 6 + i * 26 / 6; c.beginPath(); c.moveTo(x, -14 - (x - 6) * 8 / 26); c.lineTo(x, -32 - (x - 6) * 8 / 26); c.stroke(); }
  c.fillStyle = 'rgba(20,12,6,0.25)'; poly(c, [[6, -14], [32, -22], [32, -40], [6, -32]]); c.fill();
  // 侧墙箭孔
  rr(c, 18, -31, 2.4, 9, 1); c.fillStyle = '#1b1612'; c.fill();
  // 正面：下半石头，上半木板
  stoneWall(c, [[-30, -2], [6, -2], [6, -14], [-30, -14]], '#9a9384', 3, R);
  poly(c, [[-30, -14], [6, -14], [6, -32], [-30, -32]]); fillLine(c, '#80592f', 1);
  c.strokeStyle = 'rgba(30,16,6,0.55)'; c.lineWidth = 0.8;
  for (let i = 1; i < 7; i++) { const x = -30 + i * 36 / 7; c.beginPath(); c.moveTo(x, -14); c.lineTo(x, -32); c.stroke(); }
  c.fillStyle = 'rgba(255,230,190,0.10)'; c.fillRect(-30, -32, 18, 18);
  // 山墙
  poly(c, [[-31, -32], [7, -32], [-12, -52]]); fillLine(c, '#80592f', 1);
  c.strokeStyle = 'rgba(30,16,6,0.55)'; c.lineWidth = 0.8;
  for (let i = 1; i < 6; i++) { const x = -31 + i * 38 / 6; const top = -32 - (20 * (1 - Math.abs(x + 12) / 19)); c.beginPath(); c.moveTo(x, -32); c.lineTo(x, Math.min(-32, top)); c.stroke(); }
  heater(c, -12, -40, 0.75);
  // 门：石拱 + 厚木门 + 铁箍
  c.beginPath(); c.moveTo(-20, -2); c.lineTo(-20, -17); c.quadraticCurveTo(-12, -26, -4, -17); c.lineTo(-4, -2); c.closePath(); fillLine(c, '#8f897b', 1);
  c.beginPath(); c.moveTo(-17, -2); c.lineTo(-17, -16); c.quadraticCurveTo(-12, -22, -7, -16); c.lineTo(-7, -2); c.closePath(); fillLine(c, '#4a3220', 1);
  c.fillStyle = '#2b2b2e'; c.fillRect(-17, -14, 10, 1.3); c.fillRect(-17, -7, 10, 1.3);
  if (lit) { rr(c, -27, -28, 7, 7, 1); fillLine(c, '#e8b85a', 0.9); c.strokeStyle = '#3b2a1c'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(-23.5, -28); c.lineTo(-23.5, -21); c.stroke(); }
  torch(c, 0, -16);
  // 屋顶
  slateRoof(c, [[-12, -56], [16, -64], [37, -36], [9, -28]], '#4d5763', 6, R);
  poly(c, [[-12, -56], [-34, -30], [-31, -28], [-12, -51]]); fillLine(c, '#4a3220', 1);
  poly(c, [[-12, -56], [9, -28], [12, -30], [-10, -58]]); fillLine(c, '#3b2818', 1);
  c.fillStyle = 'rgba(20,14,8,0.25)'; poly(c, [[6, -32], [32, -40], [32, -36], [6, -28]]); c.fill();
}
export function guardPostBody(c, lvl) {
  const R = lrng(900 + lvl);
  c.fillStyle = 'rgba(12,20,10,0.35)'; ell(c, 6, 6, 50, 13); c.fill();
  if (lvl === 1) {
    guardHut(c, R, false);
    spearRack(c, -38, 6);
    return;
  }
  if (lvl === 2) {
    // 左侧木制瞭望台
    const px = -40;
    c.strokeStyle = LINE; c.lineWidth = 3.4;
    for (const x of [px - 9, px + 9]) { c.beginPath(); c.moveTo(x, 6); c.lineTo(x, -62); c.stroke(); }
    c.strokeStyle = '#6b4a2e'; c.lineWidth = 2;
    for (const x of [px - 9, px + 9]) { c.beginPath(); c.moveTo(x, 6); c.lineTo(x, -62); c.stroke(); }
    c.strokeStyle = '#5a3d26'; c.lineWidth = 1.4;
    c.beginPath(); c.moveTo(px - 9, -8); c.lineTo(px + 9, -34); c.moveTo(px + 9, -8); c.lineTo(px - 9, -34); c.moveTo(px - 9, -36); c.lineTo(px + 9, -58); c.moveTo(px + 9, -36); c.lineTo(px - 9, -58); c.stroke();
    guardHut(c, R, true);
    poly(c, [[px - 14, -60], [px + 14, -60], [px + 14, -66], [px - 14, -66]]); fillLine(c, '#80592f', 1);
    c.strokeStyle = '#4a3220'; c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(px - 13, -66); c.lineTo(px - 13, -75); c.lineTo(px + 13, -75); c.lineTo(px + 13, -66); c.stroke();
    for (const x of [-6, 0, 6]) { c.beginPath(); c.moveTo(px + x, -66); c.lineTo(px + x, -75); c.stroke(); }
    poly(c, [[px - 16, -77], [px, -88], [px + 16, -77], [px + 13, -75], [px - 13, -75]]); fillLine(c, '#8a3a2b', 1);
    c.fillStyle = 'rgba(255,230,200,0.15)'; poly(c, [[px - 16, -77], [px, -88], [px, -76]]); c.fill();
    spearRack(c, 42, 6);
    heater(c, 40, -18, 0.6);
    return;
  }
  // 3 级：石砌小要塞
  const tx = -36;
  // 主堡侧墙和正面
  stoneWall(c, [[12, 0], [36, -8], [36, -52], [12, -44]], '#8a8476', 9, R, 'rgba(20,20,30,0.22)');
  stoneWall(c, [[-26, 0], [12, 0], [12, -44], [-26, -44]], '#a29b8b', 9, R);
  // 城垛
  for (let i = 0; i < 5; i++) { const x = -26 + i * 8; rr(c, x, -50, 5, 6, 0.5); fillLine(c, '#a29b8b', 0.9); }
  for (let i = 0; i < 3; i++) { const x = 14 + i * 8; poly(c, [[x, -46 - (x - 12) / 3], [x + 5, -47.6 - (x - 12) / 3], [x + 5, -53.6 - (x - 12) / 3], [x, -52 - (x - 12) / 3]]); fillLine(c, '#8a8476', 0.9); }
  // 城门 + 铁闸
  c.beginPath(); c.moveTo(-16, 0); c.lineTo(-16, -18); c.quadraticCurveTo(-7, -30, 2, -18); c.lineTo(2, 0); c.closePath(); fillLine(c, '#1d1814', 1.1);
  c.save(); c.beginPath(); c.moveTo(-16, 0); c.lineTo(-16, -18); c.quadraticCurveTo(-7, -30, 2, -18); c.lineTo(2, 0); c.closePath(); c.clip();
  c.strokeStyle = '#4a4e52'; c.lineWidth = 1.2;
  for (let x = -14; x < 2; x += 3.5) { c.beginPath(); c.moveTo(x, -28); c.lineTo(x, -3); c.stroke(); }
  for (let y = -24; y < -2; y += 4) { c.beginPath(); c.moveTo(-17, y); c.lineTo(3, y); c.stroke(); }
  c.restore();
  // 门洞石拱
  c.strokeStyle = 'rgba(40,34,28,0.6)'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(-16, -18); c.quadraticCurveTo(-7, -30, 2, -18); c.stroke();
  // 挂毯旗
  poly(c, [[-12, -42], [-2, -42], [-2, -32], [-7, -29], [-12, -32]]); fillLine(c, '#2c5a8a', 0.9);
  c.fillStyle = '#d8b04a'; c.fillRect(-7.6, -40, 1.2, 8); c.fillRect(-10, -37, 6, 1.2);
  torch(c, -21, -16); torch(c, 5, -16);
  // 侧墙箭孔
  for (const [x, y] of [[20, -30], [29, -33]]) { rr(c, x, y, 2.2, 8, 1); c.fillStyle = '#1b1612'; c.fill(); }
  // 角楼：圆塔 + 锥形石板顶
  const tw = () => { c.beginPath(); c.moveTo(tx - 11, 2); c.lineTo(tx - 11, -64); c.lineTo(tx + 11, -64); c.lineTo(tx + 11, 2); c.quadraticCurveTo(tx, 6, tx - 11, 2); c.closePath(); };
  tw(); c.fillStyle = '#9a9384'; c.fill();
  c.save(); tw(); c.clip();
  for (let r = 0; r < 10; r++) { const y = 2 - r * 6.8; c.strokeStyle = 'rgba(40,34,28,0.42)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(tx - 12, y); c.lineTo(tx + 12, y); c.stroke(); for (let x = tx - 11 + (r % 2) * 4; x < tx + 11; x += 8) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 6.8); c.stroke(); } }
  const tg = c.createLinearGradient(tx - 11, 0, tx + 11, 0); tg.addColorStop(0, 'rgba(255,245,220,0.18)'); tg.addColorStop(0.5, 'rgba(0,0,0,0)'); tg.addColorStop(1, 'rgba(20,20,30,0.35)');
  c.fillStyle = tg; c.fillRect(tx - 12, -66, 24, 72);
  c.restore();
  tw(); c.strokeStyle = LINE; c.lineWidth = 1.1; c.stroke();
  for (const y of [-22, -44]) { rr(c, tx - 1.2, y, 2.4, 8, 1); c.fillStyle = '#1b1612'; c.fill(); }
  rr(c, tx - 13, -68, 26, 5, 1); fillLine(c, '#8a8476', 1);
  poly(c, [[tx - 14, -68], [tx, -92], [tx + 14, -68]]); fillLine(c, '#4d5763', 1.1);
  c.save(); poly(c, [[tx - 14, -68], [tx, -92], [tx + 14, -68]]); c.clip();
  for (let k = 1; k < 5; k++) { c.strokeStyle = 'rgba(15,18,22,0.45)'; c.lineWidth = 1; c.beginPath(); c.moveTo(tx - 14, -68 - k * 5); c.lineTo(tx + 14, -68 - k * 5); c.stroke(); }
  c.fillStyle = 'rgba(20,20,30,0.3)'; poly(c, [[tx, -92], [tx + 14, -68], [tx + 3, -68]]); c.fill();
  c.restore();
  spearRack(c, 44, 6);
}

export function harpoonBody(c,lvl){
  const bh=18+(lvl-1)*4;
  stoneBase(c,68,bh);
  const H=36+lvl*6;
  const top=-bh-H;
  const body=()=>{ c.beginPath(); c.moveTo(-24,-bh); c.lineTo(-20,top); c.lineTo(20,top); c.lineTo(24,-bh); c.closePath(); };
  shade(c,body,'#9b6b3e','rgba(40,20,5,0.38)','rgba(255,220,170,0.18)',0,(top-bh)/2,1.8);
  c.save(); body(); c.clip();
  c.strokeStyle='rgba(42,28,20,0.5)'; c.lineWidth=1;
  for(let k=-3;k<=3;k++){ c.beginPath(); c.moveTo(k*7,-bh); c.lineTo(k*6.2,top); c.stroke(); }
  c.strokeStyle='rgba(255,230,190,0.15)';
  for(let k=-3;k<=3;k++){ c.beginPath(); c.moveTo(k*7+1.5,-bh-2); c.lineTo(k*6.2+1.5,top+2); c.stroke(); }
  c.restore();
  const bands=lvl>=2?[-bh-8,top+10,(top-bh)/2]:[-bh-8,top+10];
  for(const by of bands){
    c.fillStyle=lvl>=3?'#b08a3a':'#4b4f55';
    rr(c,-24,by-2.2,48,4.4,1.5); c.fill(); c.strokeStyle=OL; c.lineWidth=1.2; c.stroke();
    c.fillStyle=lvl>=3?'#ffe08a':'#b8bec4';
    for(const rx of [-17,-6,6,17]){ ell(c,rx,by,1.1,1.1); c.fill(); }
  }
  c.fillStyle='#24160e'; rr(c,-3,top+H*0.3,6,12,3); c.fill();
  c.fillStyle='rgba(255,200,120,0.5)'; rr(c,-1.5,top+H*0.3+2,3,4,1.5); c.fill();
  if(lvl>=2){
    const sy=top+H*0.62;
    const sh=()=>{ c.beginPath(); c.moveTo(-7,sy-7); c.lineTo(7,sy-7); c.lineTo(7,sy); c.quadraticCurveTo(6,sy+6,0,sy+9); c.quadraticCurveTo(-6,sy+6,-7,sy); c.closePath(); };
    shade(c,sh,'#2f7d78','rgba(0,20,20,0.35)','rgba(255,255,255,0.2)',0,sy,1.3);
    c.fillStyle='#e9d9a8'; ell(c,0.5,sy,3.4,1.9); c.fill();
    c.beginPath(); c.moveTo(-2.5,sy); c.lineTo(-5,sy-2.4); c.lineTo(-5,sy+2.4); c.closePath(); c.fill();
  }
  c.fillStyle='#6e4a2a'; rr(c,-30,top-6,60,9,2); c.fill(); c.strokeStyle=OL; c.lineWidth=1.6; c.stroke();
  c.fillStyle='rgba(255,220,170,0.25)'; c.fillRect(-28,top-5,56,2);
  if(lvl>=3){ c.fillStyle='#d8b04a'; c.fillRect(-30,top+1,60,2); }
  for(let i=0;i<lvl;i++){
    const hx=-14+i*14+(lvl===1?14:0);
    c.fillStyle='#e2b48c'; ell(c,hx,top-15,3.6,3.6); c.fill(); c.strokeStyle=OL; c.lineWidth=1.1; c.stroke();
    shade(c,()=>{ c.beginPath(); c.ellipse(hx,top-16.5,4.4,3.6,0,Math.PI,TAU); c.closePath(); },'#9aa3aa','rgba(20,30,40,0.35)','rgba(255,255,255,0.3)',hx,top-18,1.1);
  }
  for(let k=0;k<5;k++){
    const kx=-27+k*12.5;
    c.fillStyle=k%2?'#a8763f':'#94653a'; rr(c,kx,top-17,8,12,1.5); c.fill(); c.strokeStyle=OL; c.lineWidth=1.3; c.stroke();
    c.fillStyle='rgba(255,230,180,0.25)'; c.fillRect(kx+1.2,top-16,2,10);
    if(lvl>=3){ c.fillStyle='#d8b04a'; rr(c,kx-0.5,top-18.5,9,3,1); c.fill(); c.strokeStyle=OL; c.lineWidth=0.9; c.stroke(); }
  }
}

export function fireworkBack(c,lvl){
  c.fillStyle='rgba(20,15,5,0.38)';
  ell(c,3,5,44,14); c.fill();
  c.fillStyle='#5e5a52';
  ell(c,0,-10,34,14); c.fill(); c.strokeStyle=OL; c.lineWidth=1.6; c.stroke();
  c.fillStyle='#4a3a2a';
  ell(c,0,-9,28,10); c.fill();
  if(lvl>=2){
    c.save(); c.translate(-20,-14);
    c.fillStyle='#6b4a2e'; rr(c,-8,-20,16,22,2); c.fill(); c.strokeStyle=OL; c.lineWidth=1.3; c.stroke();
    const cols=['#d94b3a','#3a7bd9','#e8c23a','#7ac043'];
    for(let i=0;i<2+lvl;i++){
      const rx=-5+i*(10/(1+lvl)),col=cols[i%4];
      c.fillStyle=col; rr(c,rx-1.6,-30,3.2,14,1); c.fill(); c.strokeStyle=OL; c.lineWidth=0.9; c.stroke();
      c.beginPath(); c.moveTo(rx-2,-30); c.lineTo(rx,-35); c.lineTo(rx+2,-30); c.closePath(); c.fillStyle='#f4ecd8'; c.fill(); c.stroke();
    }
    c.restore();
  }
}

export function fireworkFront(c,lvl){
  const wall=()=>{ c.beginPath(); c.moveTo(-34,-10); c.quadraticCurveTo(0,6,34,-10); c.lineTo(34,0); c.quadraticCurveTo(0,16,-34,0); c.closePath(); };
  shade(c,wall,'#8f8a7e','rgba(20,20,30,0.30)','rgba(255,250,230,0.2)',0,-2,1.8);
  c.save(); wall(); c.clip();
  c.strokeStyle='rgba(42,28,20,0.45)'; c.lineWidth=1;
  for(let k=-6;k<=6;k++){ c.beginPath(); c.moveTo(k*6,-12); c.lineTo(k*6,16); c.stroke(); }
  c.beginPath(); c.moveTo(-34,-5); c.quadraticCurveTo(0,11,34,-5); c.stroke();
  c.restore();
  if(lvl>=2){
    for(const sx of [-26,26]){
      shade(c,()=>{ ell(c,sx,-4,6,4); },'#c2a26e','rgba(60,40,10,0.35)','rgba(255,240,200,0.25)',sx,-4,1.2);
    }
  }
}

export function drawHeart(c,x,y,s,col){
  c.save();
  c.translate(x,y);
  c.scale(s/16,s/16);
  c.beginPath();
  c.moveTo(0,10);
  c.bezierCurveTo(-13,1,-11,-11,-4.5,-11);
  c.bezierCurveTo(-1.5,-11,0,-8,0,-6.5);
  c.bezierCurveTo(0,-8,1.5,-11,4.5,-11);
  c.bezierCurveTo(11,-11,13,1,0,10);
  c.closePath();
  c.fillStyle=col||'#ee5a6a';
  c.fill();
  c.strokeStyle=INK; c.lineWidth=3; c.stroke();
  c.fillStyle='rgba(255,255,255,0.45)';
  ell(c,-4.5,-5,2.8,2); c.fill();
  c.restore();
}

export function drawCoinIcon(c,x,y,r){
  c.save();
  c.translate(x,y);
  c.fillStyle='#f2b63c';
  ell(c,0,0,r,r); c.fill();
  c.strokeStyle=INK; c.lineWidth=3; c.stroke();
  c.fillStyle='#ffd76e';
  ell(c,0,0,r*0.66,r*0.66); c.fill();
  c.fillStyle='#e09a20';
  c.beginPath();
  for(let i=0;i<5;i++){
    const a=-Math.PI/2+i*TAU/5;
    const b=a+TAU/10;
    c.lineTo(Math.cos(a)*r*0.5,Math.sin(a)*r*0.5);
    c.lineTo(Math.cos(b)*r*0.22,Math.sin(b)*r*0.22);
  }
  c.closePath(); c.fill();
  c.restore();
}

export function panel(c,x,y,w,h,col){
  col=col||'#4a3424';
  const R=Math.min(12,h*0.3);
  c.fillStyle='rgba(10,6,2,0.38)';
  rr(c,x+2,y+5,w,h,R); c.fill();
  const rim=c.createLinearGradient(0,y,0,y+h);
  rim.addColorStop(0,'#f0d488'); rim.addColorStop(0.5,'#c79a45'); rim.addColorStop(1,'#8a6324');
  c.fillStyle=rim;
  rr(c,x,y,w,h,R); c.fill();
  c.strokeStyle=OL; c.lineWidth=2.4; c.stroke();
  const ig=c.createLinearGradient(0,y+4,0,y+h-4);
  ig.addColorStop(0,hexMix(col,0.12)); ig.addColorStop(1,hexMix(col,-0.25));
  c.fillStyle=ig;
  rr(c,x+4,y+4,w-8,h-8,R-3); c.fill();
  c.save(); rr(c,x+4,y+4,w-8,h-8,R-3); c.clip();
  c.strokeStyle='rgba(0,0,0,0.16)'; c.lineWidth=1;
  for(let yy=y+4+(h-8)/3;yy<y+h-6;yy+=(h-8)/3){ c.beginPath(); c.moveTo(x,yy); c.lineTo(x+w,yy); c.stroke(); }
  c.fillStyle='rgba(255,255,255,0.09)';
  c.fillRect(x,y+4,w,(h-8)*0.32);
  c.restore();
  c.strokeStyle='rgba(0,0,0,0.45)'; c.lineWidth=1.4;
  rr(c,x+4,y+4,w-8,h-8,R-3); c.stroke();
}

export function roundBtn(c,x,y,r,col,pressed){
  const dy=pressed?2:0;
  c.fillStyle='rgba(10,6,2,0.4)';
  ell(c,x+2,y+5,r+4,r+4); c.fill();
  const rim=c.createLinearGradient(0,y-r,0,y+r);
  rim.addColorStop(0,'#f0d488'); rim.addColorStop(0.5,'#c79a45'); rim.addColorStop(1,'#7f5a1e');
  c.fillStyle=rim;
  ell(c,x,y+dy,r+3.5,r+3.5); c.fill();
  c.strokeStyle=OL; c.lineWidth=2.4; c.stroke();
  const ig=c.createRadialGradient(x-r*0.35,y+dy-r*0.4,r*0.1,x,y+dy,r);
  ig.addColorStop(0,hexMix(col,0.3)); ig.addColorStop(0.7,col); ig.addColorStop(1,hexMix(col,-0.35));
  c.fillStyle=ig;
  ell(c,x,y+dy,r,r); c.fill();
  c.strokeStyle='rgba(0,0,0,0.45)'; c.lineWidth=1.4; c.stroke();
  c.fillStyle='rgba(255,255,255,0.22)';
  ell(c,x-r*0.2,y+dy-r*0.48,r*0.58,r*0.28); c.fill();
}

export function parchment(c,x,y,w,h,R){
  c.fillStyle='rgba(10,6,2,0.35)';
  rr(c,x+3,y+6,w,h,R); c.fill();
  const g=c.createLinearGradient(0,y,0,y+h);
  g.addColorStop(0,'#fbf1d6'); g.addColorStop(1,'#ead6aa');
  c.fillStyle=g;
  rr(c,x,y,w,h,R); c.fill();
  c.strokeStyle=OL; c.lineWidth=2.4; c.stroke();
  c.strokeStyle='rgba(150,110,50,0.45)'; c.lineWidth=1.4;
  rr(c,x+5,y+5,w-10,h-10,Math.max(2,R-4)); c.stroke();
}

export function drawKeeperFace(c,cx,cy,r){
  c.save();
  ell(c,cx,cy,r,r); c.clip();
  const bg=c.createLinearGradient(0,cy-r,0,cy+r);
  bg.addColorStop(0,'#8fc3d6'); bg.addColorStop(1,'#3f7590');
  c.fillStyle=bg; c.fillRect(cx-r,cy-r,r*2,r*2);
  c.fillStyle='rgba(255,250,220,0.35)';
  c.beginPath(); c.moveTo(cx-r,cy-r*0.2); c.lineTo(cx+r,cy-r*0.9); c.lineTo(cx+r,cy-r*0.5); c.lineTo(cx-r,cy+r*0.15); c.closePath(); c.fill();
  const k=r/46;
  c.translate(cx,cy+4*k); c.scale(k,k);
  shade(c,()=>{ c.beginPath(); c.moveTo(-40,60); c.quadraticCurveTo(-36,22,0,20); c.quadraticCurveTo(36,22,40,60); c.closePath(); },'#b08a2e','rgba(60,36,0,0.4)','rgba(255,240,190,0.22)',0,40,2);
  c.strokeStyle='rgba(120,70,0,0.6)'; c.lineWidth=2; c.beginPath(); c.moveTo(0,22); c.lineTo(0,60); c.stroke();
  shade(c,()=>{ ell(c,0,-4,19,21); },'#e2b48c','rgba(120,60,30,0.3)','rgba(255,240,220,0.3)',0,-4,2);
  shade(c,()=>{ c.beginPath(); c.moveTo(-17,2); c.quadraticCurveTo(-18,28,0,32); c.quadraticCurveTo(18,28,17,2); c.quadraticCurveTo(10,10,0,9); c.quadraticCurveTo(-10,10,-17,2); c.closePath(); },'#dcd8d0','rgba(60,60,70,0.25)','rgba(255,255,255,0.3)',0,18,1.8);
  c.fillStyle='#b9b2a6';
  c.beginPath(); c.moveTo(-12,7); c.quadraticCurveTo(-6,3,0,6); c.quadraticCurveTo(6,3,12,7); c.quadraticCurveTo(6,10,0,8); c.quadraticCurveTo(-6,10,-12,7); c.fill();
  c.strokeStyle=OL; c.lineWidth=1.3; c.stroke();
  c.fillStyle='rgba(200,90,60,0.4)'; ell(c,0,1,4,3.2); c.fill();
  c.strokeStyle=OL; c.lineWidth=1.6;
  ell(c,0,0,3.6,4); c.stroke();
  for(const ex of [-7.5,7.5]){
    c.fillStyle='#1d140e'; ell(c,ex,-6,1.9,2.3); c.fill();
    c.fillStyle='#fff'; ell(c,ex-0.6,-6.8,0.6,0.6); c.fill();
    c.strokeStyle='#8a8478'; c.lineWidth=2.4;
    c.beginPath(); c.moveTo(ex-4,-11); c.lineTo(ex+4,-11.5); c.stroke();
  }
  shade(c,()=>{ c.beginPath(); c.moveTo(-18,-12); c.quadraticCurveTo(-17,-34,0,-35); c.quadraticCurveTo(17,-34,18,-12); c.closePath(); },'#8a6a22','rgba(50,30,0,0.4)','rgba(255,240,190,0.25)',0,-24,2);
  shade(c,()=>{ c.beginPath(); c.moveTo(-30,-10); c.quadraticCurveTo(0,-22,30,-12); c.quadraticCurveTo(26,-6,0,-11); c.quadraticCurveTo(-24,-5,-30,-10); c.closePath(); },'#76591c','rgba(50,30,0,0.35)',null,0,-12,2);
  c.restore();
}

export function menuIconDraw(c,kind,x,y,size){
  c.save();
  c.translate(x,y);
  if(kind==='guard'){
    c.fillStyle='#4d6b7a';
    c.strokeStyle=INK; c.lineWidth=2.2;
    rr(c,-8,-2,16,15,5); c.fill(); c.stroke();
    c.fillStyle='#e9c9a0';
    ell(c,0,-8,7,6.4); c.fill(); c.stroke();
    c.fillStyle='#b9c6cc';
    c.beginPath(); c.arc(0,-9,7,Math.PI,TAU); c.closePath(); c.fill(); c.stroke();
    c.fillStyle='#c9a24a';
    rr(c,-13,2,8,12,3); c.fill(); c.stroke();
  }else if(kind==='harpoon'){
    c.strokeStyle=INK; c.lineWidth=2;
    c.fillStyle='#8a6b3e';
    rr(c,-3,-4,6,18,2); c.fill(); c.stroke();
    c.fillStyle='#c9a24a';
    c.beginPath(); c.moveTo(-14,-8); c.quadraticCurveTo(0,-20,14,-8); c.lineTo(10,-4); c.quadraticCurveTo(0,-14,-10,-4); c.closePath();
    c.fill(); c.stroke();
    c.strokeStyle='#3a2a1a'; c.lineWidth=1.5;
    c.beginPath(); c.moveTo(-13,-7); c.lineTo(13,-7); c.stroke();
    c.fillStyle='#d8d2c0';
    c.beginPath(); c.moveTo(9,-12); c.lineTo(16,-7); c.lineTo(9,-2); c.closePath(); c.fill(); c.stroke();
  }else if(kind==='firework'){
    c.fillStyle='#8a6b3e';
    c.strokeStyle=INK; c.lineWidth=2;
    rr(c,-12,4,24,10,3); c.fill(); c.stroke();
    c.save();
    c.rotate(-0.6);
    c.fillStyle='#e2725b';
    rr(c,-6,-16,12,20,5); c.fill(); c.stroke();
    c.fillStyle='#c9a24a';
    rr(c,-7,-18,14,6,3); c.fill(); c.stroke();
    c.restore();
  }else if(kind==='up'){
    c.strokeStyle='#ffffff'; c.lineWidth=5; c.lineCap='round';
    c.beginPath(); c.moveTo(0,10); c.lineTo(0,-8); c.stroke();
    c.beginPath(); c.moveTo(-10,0); c.lineTo(0,-11); c.lineTo(10,0); c.stroke();
  }else if(kind==='sell'){
    c.fillStyle='#f2b63c';
    c.strokeStyle=INK; c.lineWidth=2.2;
    ell(c,0,0,11,11); c.fill(); c.stroke();
    txt(c,'$',0,1,16,'#7a4a12','center',false);
  }else if(kind==='rally'){
    c.strokeStyle=INK; c.lineWidth=2.4;
    c.fillStyle='#8a6b3e';
    c.beginPath(); c.moveTo(0,10); c.lineTo(0,-12); c.stroke();
    c.fillStyle='#7fd0a0';
    c.beginPath(); c.moveTo(0,-12); c.lineTo(14,-8); c.lineTo(0,-3); c.closePath();
    c.fill(); c.stroke();
    c.strokeStyle='#ffe066'; c.lineWidth=2;
    c.beginPath(); c.arc(0,10,6,0,TAU); c.stroke();
  }
  c.restore();
}

export function bigTitle(c,s,x,y,size,c1,c2){
  c.save();
  c.font='900 '+size+'px "PingFang SC","Hiragino Sans GB","Microsoft YaHei",system-ui,sans-serif';
  c.textAlign='center'; c.textBaseline='middle'; c.lineJoin='round';
  c.fillStyle='rgba(10,6,2,0.5)';
  c.fillText(s,x+3,y+7);
  c.strokeStyle=OL; c.lineWidth=size*0.2; c.strokeText(s,x,y);
  c.strokeStyle='#8a5a1a'; c.lineWidth=size*0.09; c.strokeText(s,x,y);
  const g=c.createLinearGradient(0,y-size*0.5,0,y+size*0.5);
  g.addColorStop(0,c1||'#fff4b8'); g.addColorStop(0.5,c2||'#ffd34a'); g.addColorStop(1,'#e8932a');
  c.fillStyle=g; c.fillText(s,x,y);
  c.restore();
}


export function drawJetty(c,x,y,rot){
  c.save();
  c.translate(x,y); c.rotate(rot);
  c.fillStyle='rgba(10,30,50,0.35)';
  c.fillRect(4,-14,118,32);
  for(let i=0;i<7;i++){
    const px=14+i*16;
    for(const py of [-13,13]){
      c.fillStyle='#4f3520'; rr(c,px-3,py-3,6,10,2); c.fill(); c.strokeStyle=OL; c.lineWidth=1.2; c.stroke();
    }
  }
  for(let i=0;i<9;i++){
    const px=4+i*13;
    shade(c,()=>{ rr(c,px,-15,12,30,1.5); },i%2?'#a57a4a':'#977042','rgba(30,15,5,0.3)','rgba(255,230,190,0.15)',px+6,0,1.3);
    c.strokeStyle='rgba(40,20,8,0.4)'; c.lineWidth=0.8;
    c.beginPath(); c.moveTo(px+4,-12); c.lineTo(px+4,12); c.stroke();
  }
  c.strokeStyle=OL; c.lineWidth=2.4;
  c.beginPath(); c.moveTo(118,-13); c.lineTo(118,-24); c.stroke();
  c.strokeStyle='#e9dcc0'; c.lineWidth=1.2;
  c.beginPath(); c.moveTo(118,-22); c.quadraticCurveTo(100,-12,84,-20); c.stroke();
  c.restore();
}

export function drawHeroBody(c, h) {
  const bob = h.moving ? Math.abs(Math.sin(h.walk * 3)) * 1.4 : Math.sin(h.walk) * 0.5;
  const st = h.moving ? Math.sin(h.walk * 3) * 3 : 0;
  const sw = h.swing > 0 ? Math.sin((1 - h.swing / 0.3) * Math.PI) : 0;
  c.save();
  c.scale(1.38, 1.38);
  c.lineJoin = 'round'; c.lineCap = 'round';
  // 船钩长杖（在身后）
  c.save(); c.translate(-6, -26 + bob); c.rotate(-0.12);
  c.strokeStyle = LINE; c.lineWidth = 2.6; c.beginPath(); c.moveTo(0, 26); c.lineTo(0, -22); c.stroke();
  c.strokeStyle = '#6e4e30'; c.lineWidth = 1.5; c.stroke();
  c.strokeStyle = '#8c9298'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(0, -22); c.lineTo(0, -27); c.quadraticCurveTo(3.5, -28, 3, -23.5); c.stroke();
  c.restore();
  // 腿和高筒靴
  for (const [lx, k] of [[-2.6, st], [2.6, -st]]) {
    c.save(); c.translate(lx, -12);
    c.rotate(k * 0.06);
    rr(c, -2.2, 0, 4.4, 6, 1.2); fillLine(c, '#2f3540', 0.9);
    rr(c, -2.6, 5, 5.6, 7, 1.4); fillLine(c, '#3b2a1e', 0.9);
    rr(c, -2.8, 10.5, 7, 2, 0.8); fillLine(c, '#2a1d14', 0.8);
    c.restore();
  }
  // 后臂
  c.save(); c.translate(-5, -27 + bob); c.rotate(0.2);
  rr(c, -2, 0, 4, 11, 2); fillLine(c, '#94711f', 0.9);
  ell(c, 0, 12, 1.8, 1.8); fillLine(c, '#d6a983', 0.8);
  c.restore();
  // 长款油布雨衣
  const coat = () => { c.beginPath(); c.moveTo(-6, -31 + bob); c.lineTo(6, -31 + bob); c.lineTo(8.5, -16 + bob * 0.5); c.lineTo(9.5, -9); c.lineTo(-9.5, -9); c.lineTo(-8.5, -16 + bob * 0.5); c.closePath(); };
  coat(); c.fillStyle = '#b08a2e'; c.fill();
  c.save(); coat(); c.clip();
  const cg = c.createLinearGradient(-9, 0, 9, 0);
  cg.addColorStop(0, 'rgba(255,240,190,0.22)'); cg.addColorStop(0.45, 'rgba(0,0,0,0)'); cg.addColorStop(1, 'rgba(40,24,0,0.35)');
  c.fillStyle = cg; c.fillRect(-12, -34, 24, 28);
  c.strokeStyle = 'rgba(70,46,8,0.6)'; c.lineWidth = 0.8;
  c.beginPath(); c.moveTo(1.5, -29 + bob); c.lineTo(2.5, -9); c.moveTo(-5, -14); c.lineTo(-6, -9); c.moveTo(6, -13); c.lineTo(7, -9); c.stroke();
  c.fillStyle = 'rgba(60,40,10,0.18)'; c.fillRect(-12, -12, 24, 3);
  c.restore();
  coat(); c.strokeStyle = LINE; c.lineWidth = 1; c.stroke();
  // 腰带和小包
  rr(c, -8.6, -20.5 + bob * 0.6, 17.2, 2.6, 0.8); fillLine(c, '#3e2a1a', 0.7);
  rr(c, -0.8, -20.8 + bob * 0.6, 2.8, 3.2, 0.5); fillLine(c, '#b89a4a', 0.5);
  rr(c, -8, -19 + bob * 0.6, 4.5, 4.5, 1); fillLine(c, '#5a3d26', 0.7);
  // 立起的衣领
  c.beginPath(); c.moveTo(-5.5, -31 + bob); c.lineTo(-3.5, -35 + bob); c.lineTo(0.5, -31 + bob); c.lineTo(4.5, -35 + bob); c.lineTo(6, -31 + bob); c.closePath();
  fillLine(c, '#94711f', 0.9);
  // 头：脸、大白胡子、眉毛
  ell(c, 0.8, -38 + bob, 4, 4.3); fillLine(c, '#d6a983', 1);
  c.fillStyle = 'rgba(150,70,50,0.35)'; ell(c, 3.4, -37.4 + bob, 1.6, 1.2); c.fill();
  c.beginPath(); c.moveTo(-3, -37 + bob); c.quadraticCurveTo(-4, -30 + bob, 0, -28.5 + bob); c.quadraticCurveTo(4.5, -28.8 + bob, 5, -34 + bob); c.quadraticCurveTo(2.5, -35.5 + bob, 0, -34 + bob); c.closePath();
  fillLine(c, '#e8e4dc', 0.9);
  c.strokeStyle = 'rgba(150,150,150,0.6)'; c.lineWidth = 0.6;
  for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-1.5 + i * 1.4, -33.5 + bob); c.lineTo(-1.8 + i * 1.4, -30 + bob); c.stroke(); }
  c.fillStyle = '#d8d4cc'; ell(c, 3.4, -35.4 + bob, 2.4, 0.9, -0.2); c.fill();
  c.fillStyle = '#1d140e'; ell(c, 3.2, -39 + bob, 0.6, 0.7); c.fill();
  c.strokeStyle = '#e8e4dc'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(1.6, -40.6 + bob); c.lineTo(4.6, -40.2 + bob); c.stroke();
  ell(c, 4.6, -37.4 + bob, 1.1, 1); fillLine(c, '#c99878', 0.6);
  // 防水帽：小一些，帽檐后长前短
  c.beginPath(); c.moveTo(-3.6, -40.5 + bob); c.quadraticCurveTo(-3, -45.5 + bob, 1, -45.6 + bob); c.quadraticCurveTo(5, -45.3 + bob, 5, -41 + bob); c.closePath();
  fillLine(c, '#8a6a22', 1);
  c.beginPath(); c.moveTo(-7.5, -38 + bob); c.quadraticCurveTo(-4, -41.2 + bob, 1, -41 + bob); c.quadraticCurveTo(5, -41.2 + bob, 6.8, -40.4 + bob); c.quadraticCurveTo(4, -39.4 + bob, 0, -39.6 + bob); c.quadraticCurveTo(-4, -39 + bob, -7.5, -38 + bob); c.closePath();
  fillLine(c, '#76591c', 0.9);
  c.fillStyle = 'rgba(255,240,190,0.22)'; ell(c, -0.5, -44.4 + bob, 2.2, 0.8, -0.2); c.fill();
  // 前臂提着马灯（攻击时挥动）
  c.save(); c.translate(5, -28 + bob); c.rotate(-0.3 + sw * 1.4);
  rr(c, -2, 0, 4, 10, 2); fillLine(c, '#a7832a', 0.9);
  ell(c, 0, 10.6, 1.8, 1.8); fillLine(c, '#d6a983', 0.8);
  c.translate(0.4, 12);
  c.strokeStyle = '#2b2b2e'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 2.5); c.stroke();
  const gl = c.createRadialGradient(0, 7, 0.5, 0, 7, 12);
  gl.addColorStop(0, `rgba(255,215,120,${0.45 + sw * 0.3})`); gl.addColorStop(1, 'rgba(255,215,120,0)');
  c.fillStyle = gl; ell(c, 0, 7, 12, 12); c.fill();
  rr(c, -3, 2.5, 6, 8.5, 1.4); fillLine(c, '#3b4248', 0.9);
  rr(c, -2, 3.8, 4, 6, 1); c.fillStyle = '#ffe08a'; c.fill();
  c.fillStyle = '#fff6d0'; ell(c, -0.3, 6.6, 0.8, 1.6); c.fill();
  rr(c, -3.6, 1.8, 7.2, 1.6, 0.6); fillLine(c, '#2b3034', 0.6);
  c.restore();
  c.restore();
}

export function drawBallista(c,lvl){
  const sc=0.9+lvl*0.1;
  c.save(); c.scale(sc,sc);
  c.fillStyle='#5a3a20'; rr(c,-8,-3,30,6,2); c.fill(); c.strokeStyle=OL; c.lineWidth=1.4; c.stroke();
  c.strokeStyle=OL; c.lineWidth=4; c.beginPath(); c.moveTo(14,-15); c.quadraticCurveTo(6,0,14,15); c.stroke();
  c.strokeStyle=lvl>=3?'#e0b75a':'#c49a52'; c.lineWidth=2.4; c.stroke();
  c.strokeStyle='#e8dcc0'; c.lineWidth=0.9; c.beginPath(); c.moveTo(14,-15); c.lineTo(-4,0); c.lineTo(14,15); c.stroke();
  c.fillStyle='#cfd5da'; c.beginPath(); c.moveTo(22,-3.2); c.lineTo(32,0); c.lineTo(22,3.2); c.closePath(); c.fill();
  c.strokeStyle=OL; c.lineWidth=1.1; c.stroke();
  c.restore();
}
export function drawMortarBarrel(c,lvl){
  const bl=24+lvl*2;
  const barrel=()=>{ c.beginPath(); c.moveTo(-6,-7); c.lineTo(bl,-8.5); c.lineTo(bl,8.5); c.lineTo(-6,7); c.quadraticCurveTo(-11,0,-6,-7); c.closePath(); };
  shade(c,barrel,lvl>=3?'#c9963f':'#a8783a','rgba(40,20,0,0.38)','rgba(255,240,200,0.3)',bl/2,0,1.6);
  for(const bx of [4,bl-6]){
    c.fillStyle=lvl>=3?'#ffe08a':'#6b5032'; c.fillRect(bx,-8.3,3,16.6);
    c.strokeStyle=OL; c.lineWidth=1; c.strokeRect(bx,-8.3,3,16.6);
  }
  c.fillStyle='#1d140e'; ell(c,bl,0,3,8.5); c.fill(); c.strokeStyle=OL; c.lineWidth=1.3; c.stroke();
  c.fillStyle='rgba(255,180,80,0.2)'; ell(c,bl,0,1.6,5); c.fill();
}
export function drawMortarCarriages(c,lvl){
  const mortars=lvl>=3?[[-2,0],[16,4]]:[[4,0]];
  for(const m of mortars){
    c.fillStyle='#5a3a20'; rr(c,m[0]-10,-14+m[1]-2,20,8,2); c.fill(); c.strokeStyle=OL; c.lineWidth=1.3; c.stroke();
  }
}
export function drawHarpoonBolt(c){
  c.beginPath(); c.moveTo(-14,0); c.lineTo(8,0);
  stroke2(c,3.6,2,'#8b6a42');
  c.fillStyle='#e9e2d0'; c.strokeStyle=OL; c.lineWidth=1;
  c.beginPath(); c.moveTo(-14,0); c.lineTo(-19,-3.5); c.lineTo(-12,0); c.lineTo(-19,3.5); c.closePath(); c.fill(); c.stroke();
  c.fillStyle='#cfd5da';
  c.beginPath(); c.moveTo(16,0); c.lineTo(6,-3.6); c.lineTo(8,0); c.lineTo(6,3.6); c.closePath(); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(9,-1); c.lineTo(5,-5.5); c.lineTo(7,-1); c.closePath(); c.fill(); c.stroke();
}
export function drawRocket(c,col){
  c.fillStyle='rgba(255,200,90,0.35)';
  ell(c,-12,0,9,4); c.fill();
  shade(c,()=>{ rr(c,-9,-3.6,14,7.2,2); },col,'rgba(0,0,0,0.3)','rgba(255,255,255,0.3)',-2,0,1.3);
  c.fillStyle='#f4ecd8';
  c.beginPath(); c.moveTo(5,-3.6); c.lineTo(11,0); c.lineTo(5,3.6); c.closePath(); c.fill();
  c.strokeStyle=OL; c.lineWidth=1.2; c.stroke();
  c.fillStyle='#ffe08a'; ell(c,-10,0,2.4,2.4); c.fill();
}
export function drawGull(c,fl){
  const wing=()=>{ c.beginPath(); c.moveTo(-24,-2+fl*0.3); c.quadraticCurveTo(-12,-18-fl,-2,-4); c.quadraticCurveTo(0,0,2,-4); c.quadraticCurveTo(12,-18+fl,24,-2-fl*0.3); c.quadraticCurveTo(12,-10,2,2); c.quadraticCurveTo(0,4,-2,2); c.quadraticCurveTo(-12,-10,-24,-2+fl*0.3); c.closePath(); };
  shade(c,wing,'#ffffff','rgba(60,80,100,0.25)',null,0,-6,1.8);
  c.fillStyle='#2a3a44';
  c.beginPath(); c.moveTo(-24,-2+fl*0.3); c.quadraticCurveTo(-20,-6,-17,-6); c.lineTo(-19,-1); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(24,-2-fl*0.3); c.quadraticCurveTo(20,-6,17,-6); c.lineTo(19,-1); c.closePath(); c.fill();
  c.fillStyle='#ffb347';
  c.beginPath(); c.moveTo(1,1); c.lineTo(9,4); c.lineTo(1,6); c.closePath(); c.fill(); c.strokeStyle=OL; c.lineWidth=1; c.stroke();
}


export function drawLighthouseStatic(c) {
  const R = lrng(4321);
  const cx = 300, top = 170, bot = 274;
  const wTop = 25, wBot = 38;
  const wAt = y => wTop + (wBot - wTop) * (y - top) / (bot - top);
  // 地面阴影
  c.fillStyle = 'rgba(12,20,10,0.35)'; ell(c, cx + 14, 300, 100, 20); c.fill();
  // 岩石台基：几块大石头叠在一起
  const rocks = [[-62, 294, 26, 16], [62, 296, 28, 15], [-40, 287, 30, 20], [38, 287, 32, 20], [0, 298, 42, 14], [-74, 302, 16, 9], [76, 304, 18, 9]];
  for (const [ox, oy, rx, ry] of rocks) {
    const x = cx + ox, y = oy;
    poly(c, [[x - rx, y + ry * 0.4], [x - rx * 0.8, y - ry * 0.6], [x - rx * 0.2, y - ry], [x + rx * 0.6, y - ry * 0.8], [x + rx, y - ry * 0.1], [x + rx * 0.8, y + ry * 0.6], [x - rx * 0.3, y + ry * 0.8]]);
    fillLine(c, '#7a7468', 1.1);
    poly(c, [[x - rx * 0.8, y - ry * 0.6], [x - rx * 0.2, y - ry], [x + rx * 0.6, y - ry * 0.8], [x + rx * 0.2, y - ry * 0.2], [x - rx * 0.5, y - ry * 0.1]]);
    c.fillStyle = '#9a9384'; c.fill();
    c.fillStyle = 'rgba(30,28,30,0.28)'; poly(c, [[x + rx, y - ry * 0.1], [x + rx * 0.8, y + ry * 0.6], [x - rx * 0.3, y + ry * 0.8], [x + rx * 0.3, y + ry * 0.1]]); c.fill();
    c.strokeStyle = 'rgba(40,34,28,0.4)'; c.lineWidth = 0.8;
    c.beginPath(); c.moveTo(x - rx * 0.3, y - ry * 0.5); c.lineTo(x, y + ry * 0.2); c.stroke();
  }
  // 青苔和草
  c.fillStyle = 'rgba(78,104,46,0.75)';
  for (const [ox, oy, r] of [[-54, 291, 8], [50, 293, 9], [-20, 302, 7], [24, 304, 6], [-76, 305, 5], [78, 307, 6]]) { ell(c, cx + ox, oy, r, r * 0.4); c.fill(); }
  c.strokeStyle = 'rgba(60,88,36,0.85)'; c.lineWidth = 1;
  for (let i = 0; i < 36; i++) { const x = cx + (R() - 0.5) * 165, y = 298 + R() * 12; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (R() - 0.5) * 3, y - 3 - R() * 4); c.stroke(); }
  // 塔基石台
  poly(c, [[cx - 50, bot + 6], [cx - 46, bot - 6], [cx + 46, bot - 6], [cx + 50, bot + 6], [cx + 46, bot + 12], [cx - 46, bot + 12]]);
  fillLine(c, '#8f897b', 1.2);
  c.fillStyle = 'rgba(255,245,220,0.18)'; c.fillRect(cx - 46, bot - 6, 92, 3);
  c.strokeStyle = 'rgba(40,34,28,0.45)'; c.lineWidth = 0.8;
  for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(cx + i * 14, bot - 6); c.lineTo(cx + i * 14 + 1, bot + 12); c.stroke(); }

  // 塔身：砖石砌成，圆柱形明暗
  const body = () => poly(c, [[cx - wBot, bot], [cx - wTop, top], [cx + wTop, top], [cx + wBot, bot]]);
  body(); c.fillStyle = '#cdc5b2'; c.fill();
  c.save(); body(); c.clip();
  // 红色顶带
  c.fillStyle = '#8b3a2b'; c.fillRect(cx - 50, top, 100, 26);
  c.fillStyle = '#8b3a2b'; c.fillRect(cx - 50, top + 66, 100, 10);
  // 石块
  for (let y = top, row = 0; y < bot; y += 8, row++) {
    const w = wAt(y + 4);
    for (let x = cx - w - 10 + (row % 2) * 6; x < cx + w; x += 12) {
      const t = R();
      c.fillStyle = `rgba(${t < 0.5 ? '60,50,40' : '255,250,235'},${0.05 + R() * 0.08})`;
      c.fillRect(x, y, 12, 8);
    }
    c.strokeStyle = 'rgba(70,58,46,0.35)'; c.lineWidth = 0.8;
    c.beginPath(); c.moveTo(cx - 60, y); c.lineTo(cx + 60, y); c.stroke();
    for (let x = cx - w - 10 + (row % 2) * 6; x < cx + w; x += 12) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 8); c.stroke(); }
  }
  // 圆柱明暗：左亮右暗
  const g = c.createLinearGradient(cx - wBot, 0, cx + wBot, 0);
  g.addColorStop(0, 'rgba(255,240,210,0.10)'); g.addColorStop(0.28, 'rgba(255,240,210,0.22)'); g.addColorStop(0.55, 'rgba(0,0,0,0)'); g.addColorStop(0.8, 'rgba(25,25,40,0.28)'); g.addColorStop(1, 'rgba(15,15,30,0.48)');
  c.fillStyle = g; c.fillRect(cx - 60, top, 120, bot - top);
  // 风化水渍和底部青苔
  for (let i = 0; i < 9; i++) {
    const x = cx - 26 + R() * 52, y0 = top + 26 + R() * 30, len = 20 + R() * 50;
    const sg = c.createLinearGradient(0, y0, 0, y0 + len);
    sg.addColorStop(0, 'rgba(60,52,44,0.22)'); sg.addColorStop(1, 'rgba(60,52,44,0)');
    c.fillStyle = sg; c.fillRect(x, y0, 2 + R() * 3, len);
  }
  const mg = c.createLinearGradient(0, bot - 26, 0, bot);
  mg.addColorStop(0, 'rgba(70,96,44,0)'); mg.addColorStop(1, 'rgba(70,96,44,0.55)');
  c.fillStyle = mg; c.fillRect(cx - 60, bot - 26, 120, 26);
  c.restore();
  body(); c.strokeStyle = LINE; c.lineWidth = 1.3; c.stroke();

  // 拱形窗
  const win = (x, y, lit) => {
    rr(c, x - 5.5, y - 2, 11, 3, 1); fillLine(c, '#a39b8a', 0.8);
    c.beginPath(); c.moveTo(x - 4, y - 2); c.lineTo(x - 4, y - 12); c.arc(x, y - 12, 4, Math.PI, 0); c.lineTo(x + 4, y - 2); c.closePath();
    c.fillStyle = lit ? '#e8b85a' : '#2a2a30'; c.fill();
    if (lit) { c.fillStyle = 'rgba(255,240,180,0.8)'; c.fillRect(x - 2.5, y - 13, 2, 9); }
    c.strokeStyle = LINE; c.lineWidth = 1; c.stroke();
    c.strokeStyle = 'rgba(40,30,22,0.8)'; c.beginPath(); c.moveTo(x, y - 16); c.lineTo(x, y - 2); c.moveTo(x - 4, y - 9); c.lineTo(x + 4, y - 9); c.stroke();
  };
  win(cx + 5, top + 40, true);
  win(cx - 7, top + 54, false);
  // 拱门
  const dy = bot - 2;
  c.beginPath(); c.moveTo(cx - 13, dy); c.lineTo(cx - 13, dy - 20); c.arc(cx, dy - 20, 13, Math.PI, 0); c.lineTo(cx + 13, dy); c.closePath();
  fillLine(c, '#8a8273', 1.1);
  for (let k = 0; k < 7; k++) { const a = Math.PI + k * Math.PI / 6; c.strokeStyle = 'rgba(40,34,28,0.55)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(cx + Math.cos(a) * 9, dy - 20 + Math.sin(a) * 9); c.lineTo(cx + Math.cos(a) * 13, dy - 20 + Math.sin(a) * 13); c.stroke(); }
  c.beginPath(); c.moveTo(cx - 9, dy); c.lineTo(cx - 9, dy - 20); c.arc(cx, dy - 20, 9, Math.PI, 0); c.lineTo(cx + 9, dy); c.closePath();
  fillLine(c, '#4b3220', 1);
  c.strokeStyle = 'rgba(20,12,6,0.6)'; c.lineWidth = 0.8;
  for (const x of [-4.5, 0, 4.5]) { c.beginPath(); c.moveTo(cx + x, dy - 28); c.lineTo(cx + x, dy); c.stroke(); }
  c.fillStyle = '#2b2b2e'; c.fillRect(cx - 9, dy - 22, 18, 1.6); c.fillRect(cx - 9, dy - 9, 18, 1.6);
  c.fillStyle = '#c9a24a'; ell(c, cx + 5.5, dy - 13, 1.1, 1.1); c.fill();
  // 门边的小提灯
  c.strokeStyle = '#2b2b2e'; c.lineWidth = 1; c.beginPath(); c.moveTo(cx + 16, dy - 30); c.lineTo(cx + 20, dy - 30); c.lineTo(cx + 20, dy - 27); c.stroke();
  const lg = c.createRadialGradient(cx + 20, dy - 23, 1, cx + 20, dy - 23, 12); lg.addColorStop(0, 'rgba(255,210,120,0.55)'); lg.addColorStop(1, 'rgba(255,210,120,0)');
  c.fillStyle = lg; ell(c, cx + 20, dy - 23, 12, 12); c.fill();
  rr(c, cx + 17.5, dy - 27, 5, 7, 1); fillLine(c, '#f2c066', 0.9);
  // 石阶
  for (let k = 0; k < 3; k++) {
    const y = bot + 3 + k * 5, w = 16 + k * 4;
    rr(c, cx - w, y, w * 2, 5, 1); fillLine(c, k % 2 ? '#8f897b' : '#9c9586', 0.9);
  }

  // 环形平台：石雕托架 + 平台 + 铁栏杆
  for (let i = -2; i <= 2; i++) {
    const x = cx + i * 11;
    poly(c, [[x - 4, top + 4], [x + 4, top + 4], [x + 2, top + 13], [x - 2, top + 13]]);
    fillLine(c, i > 0 ? '#9d9585' : '#b9b19f', 0.9);
  }
  rr(c, cx - 36, top - 4, 72, 9, 2); fillLine(c, '#a39b8a', 1.2);
  c.fillStyle = 'rgba(255,245,220,0.25)'; c.fillRect(cx - 34, top - 3, 68, 2);
  c.fillStyle = 'rgba(20,20,30,0.25)'; c.fillRect(cx + 9, top - 3, 25, 7);
  // 灯室：铁框玻璃，中间是发光的透镜（灯光中心在 y=146）
  const lt = 126, lb = top - 4, lw2 = 17;
  const glass = c.createRadialGradient(cx, 146, 2, cx, 146, 24);
  glass.addColorStop(0, '#fffbe6'); glass.addColorStop(0.35, '#ffe08a'); glass.addColorStop(1, '#b8782e');
  rr(c, cx - lw2, lt, lw2 * 2, lb - lt, 2); c.fillStyle = glass; c.fill();
  c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(cx - lw2 + 3, lt + 3, 3, lb - lt - 6);
  c.strokeStyle = '#2a2f33'; c.lineWidth = 2;
  for (const x of [-lw2, -6, 6, lw2]) { c.beginPath(); c.moveTo(cx + x, lt); c.lineTo(cx + x, lb); c.stroke(); }
  c.lineWidth = 1.4; c.beginPath(); c.moveTo(cx - lw2, 146); c.lineTo(cx + lw2, 146); c.stroke();
  rr(c, cx - lw2, lt, lw2 * 2, lb - lt, 2); c.strokeStyle = LINE; c.lineWidth = 1.2; c.stroke();
  // 栏杆（在灯室前面）
  c.strokeStyle = '#2a2f33'; c.lineWidth = 1.3;
  c.beginPath(); c.moveTo(cx - 34, top - 14); c.lineTo(cx + 34, top - 14); c.stroke();
  c.lineWidth = 1;
  for (let i = -6; i <= 6; i++) { c.beginPath(); c.moveTo(cx + i * 5.6, top - 14); c.lineTo(cx + i * 5.6, top - 4); c.stroke(); }
  // 铜绿穹顶
  rr(c, cx - 21, lt - 5, 42, 6, 2); fillLine(c, '#3b4a48', 1.1);
  const dome = () => { c.beginPath(); c.moveTo(cx - 19, lt - 5); c.quadraticCurveTo(cx - 18, lt - 28, cx, lt - 31); c.quadraticCurveTo(cx + 18, lt - 28, cx + 19, lt - 5); c.closePath(); };
  dome(); c.fillStyle = '#4f7f70'; c.fill();
  c.save(); dome(); c.clip();
  const dg = c.createLinearGradient(cx - 22, 0, cx + 22, 0);
  dg.addColorStop(0, 'rgba(200,240,220,0.25)'); dg.addColorStop(0.45, 'rgba(0,0,0,0)'); dg.addColorStop(1, 'rgba(10,25,25,0.45)');
  c.fillStyle = dg; c.fillRect(cx - 30, lt - 40, 60, 40);
  c.strokeStyle = 'rgba(25,45,40,0.5)'; c.lineWidth = 0.9;
  for (const x of [-12, 0, 12]) { c.beginPath(); c.moveTo(cx + x * 1.6, lt - 5); c.quadraticCurveTo(cx + x * 1.2, lt - 22, cx + x * 0.2, lt - 33); c.stroke(); }
  c.restore();
  dome(); c.strokeStyle = LINE; c.lineWidth = 1.2; c.stroke();
  c.fillStyle = '#3b4a48'; ell(c, cx, lt - 35, 4, 4); c.fill(); c.strokeStyle = LINE; c.lineWidth = 1; c.stroke();
  // 避雷针和风向标
  c.strokeStyle = '#2a2f33'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(cx, lt - 39); c.lineTo(cx, lt - 58); c.stroke();
  c.fillStyle = '#2a2f33'; poly(c, [[cx, lt - 54], [cx + 11, lt - 52], [cx + 8, lt - 50], [cx, lt - 50]]); c.fill();
  c.lineWidth = 0.9; c.beginPath(); c.moveTo(cx - 5, lt - 46); c.lineTo(cx + 5, lt - 46); c.stroke();
}

/* 水母（会给周围敌人回血）、锤头鲨（冲撞卫兵） */
export function drawJelly(c, e) {
  const s = e.r / 18;
  FL = e.hitFlash > 0;
  c.save(); c.translate(e.x, e.y - e.airY); c.scale(e.face < 0 ? -s : s, s);
  const t = e.walk * 4;
  const pulse = Math.sin(t) * 0.12;
  const bob = -8 + Math.sin(t) * 2.5;
  // 触须：半透明飘带
  c.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const bx = -10 + i * 5, sw = Math.sin(t * 1.2 + i * 0.9);
    c.beginPath(); c.moveTo(bx, bob + 2);
    c.quadraticCurveTo(bx + sw * 5, bob + 12, bx + sw * 3 - 2, bob + 22);
    c.strokeStyle = FL ? '#fff' : 'rgba(200,120,220,0.75)'; c.lineWidth = 2.2; c.stroke();
    c.strokeStyle = FL ? '#fff' : 'rgba(250,210,255,0.6)'; c.lineWidth = 0.8; c.stroke();
  }
  // 伞盖
  const w = 15 * (1 + pulse), h = 14 * (1 - pulse * 0.6);
  const bell = () => { c.beginPath(); c.moveTo(-w, bob + 2); c.quadraticCurveTo(-w * 1.05, bob - h * 1.1, 0, bob - h * 1.15); c.quadraticCurveTo(w * 1.05, bob - h * 1.1, w, bob + 2); c.quadraticCurveTo(w * 0.5, bob + 5, 0, bob + 3); c.quadraticCurveTo(-w * 0.5, bob + 5, -w, bob + 2); c.closePath(); };
  bell(); c.fillStyle = FL ? '#fff' : 'rgba(190,110,215,0.85)'; c.fill();
  if (!FL) {
    c.save(); bell(); c.clip();
    const g = c.createRadialGradient(-4, bob - h * 0.7, 1, 0, bob - h * 0.3, w * 1.2);
    g.addColorStop(0, 'rgba(255,230,255,0.8)'); g.addColorStop(0.5, 'rgba(220,150,240,0.2)'); g.addColorStop(1, 'rgba(90,30,120,0.45)');
    c.fillStyle = g; c.fillRect(-w - 2, bob - h * 1.3, w * 2 + 4, h * 1.5 + 6);
    // 内部发光的器官，暗示治疗能力
    c.fillStyle = 'rgba(170,255,190,0.85)'; ell(c, 0, bob - h * 0.45, 4.5, 3); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.8)'; ell(c, -1.2, bob - h * 0.55, 1.4, 0.9); c.fill();
    c.fillStyle = 'rgba(120,40,140,0.4)'; for (const [x, y] of [[-8, -0.4], [8, -0.4], [-4, -0.85], [5, -0.9]]) { ell(c, x, bob + h * y, 1.6, 1.2); c.fill(); }
    c.restore();
  }
  bell(); c.strokeStyle = 'rgba(60,20,70,0.9)'; c.lineWidth = 1.3; c.stroke();
  // 裙边波纹
  c.strokeStyle = FL ? '#fff' : 'rgba(250,200,255,0.9)'; c.lineWidth = 1.2;
  c.beginPath(); for (let i = 0; i <= 8; i++) { const x = -w + i * w / 4; const y = bob + 3 + (i % 2 ? 2 : 0); if (!i) c.moveTo(x, y); else c.lineTo(x, y); } c.stroke();
  eyeBall(c, -4, bob - h * 0.25, 2, 0.4, false); eyeBall(c, 4.5, bob - h * 0.25, 2, 0.4, false);
  c.restore();
  FL = false;
}
export function drawShark(c, e) {
  const s = e.r / 21;
  FL = e.hitFlash > 0;
  c.save(); c.translate(e.x, e.y - e.airY); c.scale(e.face < 0 ? -s : s, s);
  const t = e.walk * 7;
  const st = Math.sin(t) * 3, bob = Math.abs(Math.sin(t)) * 1.5;
  const sw = e.swing > 0 ? Math.sin((1 - e.swing / 0.3) * Math.PI) : 0;
  c.lineJoin = 'round'; c.lineCap = 'round';
  // 两条粗短腿（鲨鱼兵在陆地上用鳍走路）
  for (const [lx, k] of [[-8, st], [6, -st]]) {
    c.beginPath(); c.moveTo(lx, -8); c.quadraticCurveTo(lx + k, -2, lx + k * 1.4 + 3, 1); c.lineTo(lx + k * 1.4 - 4, 1); c.closePath();
    c.fillStyle = K('#5c7484'); c.fill(); c.strokeStyle = OL; c.lineWidth = 1.2; c.stroke();
  }
  // 尾巴
  c.beginPath(); c.moveTo(-18, -16 - bob); c.lineTo(-32, -28 - bob + st * 0.5); c.lineTo(-27, -15 - bob); c.lineTo(-32, -5 - bob - st * 0.5); c.closePath();
  c.fillStyle = K('#4f6676'); c.fill(); c.strokeStyle = OL; c.lineWidth = 1.3; c.stroke();
  // 身体
  const body = () => { c.beginPath(); c.moveTo(-20, -16 - bob); c.quadraticCurveTo(-14, -30 - bob, 6, -28 - bob); c.quadraticCurveTo(20, -26 - bob, 22, -16 - bob); c.quadraticCurveTo(18, -6 - bob, 2, -6 - bob); c.quadraticCurveTo(-14, -6 - bob, -20, -16 - bob); c.closePath(); };
  body(); c.fillStyle = K('#6d8696'); c.fill();
  if (!FL) {
    c.save(); body(); c.clip();
    c.fillStyle = '#d9e2e4'; c.beginPath(); c.moveTo(-20, -13 - bob); c.quadraticCurveTo(0, -12 - bob, 22, -15 - bob); c.lineTo(22, 0); c.lineTo(-20, 0); c.closePath(); c.fill();
    c.fillStyle = 'rgba(20,30,40,0.25)'; c.fillRect(-22, -34 - bob, 46, 7);
    c.strokeStyle = 'rgba(30,40,50,0.5)'; c.lineWidth = 1; for (const x of [2, 5, 8]) { c.beginPath(); c.moveTo(x, -22 - bob); c.quadraticCurveTo(x + 1.5, -19 - bob, x, -16 - bob); c.stroke(); }
    c.restore();
  }
  body(); c.strokeStyle = OL; c.lineWidth = 1.6; c.stroke();
  // 背鳍
  c.beginPath(); c.moveTo(-6, -28 - bob); c.quadraticCurveTo(-4, -40 - bob, 4, -42 - bob); c.quadraticCurveTo(2, -34 - bob, 6, -28 - bob); c.closePath();
  c.fillStyle = K('#55707f'); c.fill(); c.strokeStyle = OL; c.lineWidth = 1.3; c.stroke();
  // 锤头
  c.save(); c.translate(20, -18 - bob); c.rotate(-0.1 - sw * 0.25);
  const head = () => { c.beginPath(); c.moveTo(-2, -5); c.lineTo(4, -12); c.quadraticCurveTo(9, -14, 9, -9); c.lineTo(8, 9); c.quadraticCurveTo(8, 13, 4, 12); c.lineTo(-2, 5); c.closePath(); };
  head(); c.fillStyle = K('#6d8696'); c.fill(); c.strokeStyle = OL; c.lineWidth = 1.4; c.stroke();
  eyeBall(c, 6.5, -10, 2.4, 0.5, true);
  c.strokeStyle = OL; c.lineWidth = 1.1; c.beginPath(); c.moveTo(1, 3); c.lineTo(6, 4); c.stroke();
  c.fillStyle = '#f4efe0'; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(1.5 + i * 1.6, 3.2); c.lineTo(2.3 + i * 1.6, 5); c.lineTo(3.1 + i * 1.6, 3.4); c.closePath(); c.fill(); }
  c.restore();
  // 铁护肩和锁链：说明它是“兵”
  c.beginPath(); c.moveTo(-2, -28 - bob); c.quadraticCurveTo(8, -30 - bob, 12, -24 - bob); c.lineTo(8, -20 - bob); c.quadraticCurveTo(3, -24 - bob, -3, -23 - bob); c.closePath();
  c.fillStyle = K('#8a9096'); c.fill(); c.strokeStyle = OL; c.lineWidth = 1.1; c.stroke();
  c.fillStyle = K('#c9a24a'); ell(c, 5, -26 - bob, 1.2, 1.2); c.fill();
  // 胸鳍
  c.save(); c.translate(6, -12 - bob); c.rotate(0.5 + sw * 0.8);
  c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(6, 4, 4, 11); c.quadraticCurveTo(0, 6, -3, 2); c.closePath();
  c.fillStyle = K('#5c7484'); c.fill(); c.strokeStyle = OL; c.lineWidth = 1.1; c.stroke();
  c.restore();
  c.restore();
  FL = false;
}
