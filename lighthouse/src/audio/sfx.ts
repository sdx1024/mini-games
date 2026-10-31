// @ts-nocheck
import { assetUrl, hasInline } from '../util/assets';
/* 合成音效和背景音乐（Web Audio），以后可以替换成真实录音文件 */
export const AU: any = {
  ctx:null,master:null,musicGain:null,ready:false,noiseBuf:null,
  sfxOn:true,musicOn:true,step:0,nextT:0,
  init(){
    if(this.ctx){
      if(this.ctx.state==='suspended'){ try{this.ctx.resume();}catch(e){} }
      return;
    }
    try{
      const AC=window.AudioContext||window.webkitAudioContext;
      if(!AC) return;
      this.ctx=new AC();
      this.master=this.ctx.createGain();
      this.master.gain.value=0.55;
      this.master.connect(this.ctx.destination);
      this.musicGain=this.ctx.createGain();
      this.musicGain.gain.value=0.14;
      this.musicGain.connect(this.master);
      const n=Math.floor(this.ctx.sampleRate*1.0);
      const buf=this.ctx.createBuffer(1,n,this.ctx.sampleRate);
      const d=buf.getChannelData(0);
      for(let i=0;i<n;i++) d[i]=Math.random()*2-1;
      this.noiseBuf=buf;
      this.ready=true;
      this.nextT=this.ctx.currentTime+0.2;
      this.decodePending();
      this.applyMusic();
    }catch(e){}
  },
  tone(f1,f2,dur,type,vol,delay){
    if(!this.ready||!this.sfxOn) return;
    try{
      const t0=this.ctx.currentTime+(delay||0);
      const o=this.ctx.createOscillator(),g=this.ctx.createGain();
      o.type=type||'sine';
      o.frequency.setValueAtTime(Math.max(20,f1),t0);
      if(f2) o.frequency.exponentialRampToValueAtTime(Math.max(20,f2),t0+dur);
      g.gain.setValueAtTime(0.0001,t0);
      g.gain.linearRampToValueAtTime(vol,t0+Math.min(0.02,dur*0.35));
      g.gain.exponentialRampToValueAtTime(0.0001,t0+dur);
      o.connect(g);g.connect(this.master);
      o.start(t0);o.stop(t0+dur+0.06);
    }catch(e){}
  },
  noise(dur,vol,f1,f2,type,delay){
    if(!this.ready||!this.sfxOn) return;
    try{
      const t0=this.ctx.currentTime+(delay||0);
      const s=this.ctx.createBufferSource();
      s.buffer=this.noiseBuf;
      const bq=this.ctx.createBiquadFilter();
      bq.type=type||'bandpass';
      bq.frequency.setValueAtTime(Math.max(40,f1),t0);
      if(f2) bq.frequency.exponentialRampToValueAtTime(Math.max(40,f2),t0+dur);
      bq.Q.value=1.2;
      const g=this.ctx.createGain();
      g.gain.setValueAtTime(vol,t0);
      g.gain.exponentialRampToValueAtTime(0.0001,t0+dur);
      s.connect(bq);bq.connect(g);g.connect(this.master);
      s.start(t0);s.stop(t0+dur+0.06);
    }catch(e){}
  },
  bow(){ this.tone(900,320,0.11,'triangle',0.10); this.noise(0.05,0.05,2400,900,'bandpass'); },
  cannon(){ this.noise(0.32,0.26,420,70,'lowpass'); this.tone(130,48,0.30,'sine',0.20); },
  crackle(){ for(let i=0;i<4;i++) this.noise(0.06,0.05,1800+i*500,600,'bandpass',i*0.045); },
  clang(){ this.tone(1350,880,0.12,'square',0.055); this.noise(0.06,0.05,3000,1200,'bandpass'); },
  snap(){ this.tone(720,220,0.07,'square',0.09); },
  bite(){ this.tone(640,200,0.08,'square',0.08); },
  coin(){ this.tone(1250,1750,0.08,'triangle',0.09); this.tone(1750,2100,0.07,'triangle',0.06,0.05); },
  hammer(){ this.noise(0.09,0.20,700,220,'lowpass'); this.tone(240,150,0.09,'triangle',0.10); },
  upgrade(){ [523,659,784,1046].forEach((f,i)=>this.tone(f,f,0.16,'triangle',0.09,i*0.07)); },
  horn(){ this.tone(196,294,0.55,'sawtooth',0.09); this.tone(294,392,0.55,'triangle',0.06,0.04); },
  roar(){ this.noise(0.95,0.30,260,50,'lowpass'); this.tone(96,38,0.95,'sawtooth',0.14); },
  gull(){ this.tone(1500,950,0.10,'sine',0.06); this.tone(1700,1100,0.10,'sine',0.05,0.1); },
  beam(){ this.tone(520,1560,0.35,'sine',0.10); this.tone(780,1560,0.35,'triangle',0.06,0.03); },
  win(){ [523,659,784,1046,1318].forEach((f,i)=>this.tone(f,f,0.35,'triangle',0.10,i*0.14)); },
  lose(){ [440,392,330,262].forEach((f,i)=>this.tone(f,f*0.9,0.42,'sawtooth',0.09,i*0.17)); },
  boomBig(){ this.noise(0.5,0.32,600,60,'lowpass'); this.tone(160,40,0.5,'sine',0.22); },
  scheduleMusic(){
    if(this.trackOk) return;
    if(!this.ready||!this.musicOn||!this.ctx||this.ctx.state!=='running') return;
    const stepDur=0.27;
    if(this.nextT<this.ctx.currentTime) this.nextT=this.ctx.currentTime+0.05;
    let guard=0;
    while(this.nextT<this.ctx.currentTime+0.35&&guard<8){
      this.playStep(this.step,this.nextT);
      this.step=(this.step+1)%64;
      this.nextT+=stepDur;
      guard++;
    }
  },
  mTone(f,t,dur,type,vol,attack){
    const o=this.ctx.createOscillator(),g=this.ctx.createGain();
    o.type=type;
    o.frequency.setValueAtTime(f,t);
    g.gain.setValueAtTime(0.0001,t);
    g.gain.linearRampToValueAtTime(vol,t+(attack||0.03));
    g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
    o.connect(g);g.connect(this.musicGain);
    o.start(t);o.stop(t+dur+0.05);
  },
  mNoise(t,dur,vol,freq,type){
    const s=this.ctx.createBufferSource();
    s.buffer=this.noiseBuf;
    const bq=this.ctx.createBiquadFilter();
    bq.type=type;
    bq.frequency.value=freq;
    const g=this.ctx.createGain();
    g.gain.setValueAtTime(vol,t);
    g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
    s.connect(bq);bq.connect(g);g.connect(this.musicGain);
    s.start(t);s.stop(t+dur+0.05);
  },
  playStep(i,t){
    try{
      const MEL=[62,0,66,0,69,0,66,0, 64,0,67,0,71,0,67,0, 62,0,66,0,69,0,74,0, 71,0,69,0,66,0,62,0,
                 71,0,74,0,71,0,67,0, 66,0,69,0,74,0,69,0, 69,0,73,0,76,0,73,0, 74,0,69,0,66,0,62,0];
      const CH=[[50,54,57],[52,55,59],[50,54,57],[45,49,52],[43,47,50],[50,54,57],[45,49,52],[50,54,57]];
      const ROOT=[38,40,38,33,43,38,33,38];
      const hz=n=>440*Math.pow(2,(n-69)/12);
      const bar=Math.floor(i/8),s=i%8;
      const hot=this.intensity>0.5;
      const m=MEL[i];
      if(m>0) this.mTone(hz(m),t,0.32,'triangle',hot?0.085:0.07);
      if(hot&&m>0&&s%4===0) this.mTone(hz(m+12),t,0.18,'sine',0.025);
      if(s===0) CH[bar].forEach(n=>this.mTone(hz(n),t,2.1,'triangle',0.022,0.25));
      if(s===0||s===4) this.mTone(hz(ROOT[bar]+(s===4?12:0)),t,s===0?1.0:0.6,'sine',0.13,0.04);
      if(hot){
        if(s%4===0){
          const o=this.ctx.createOscillator(),g=this.ctx.createGain();
          o.frequency.setValueAtTime(150,t);
          o.frequency.exponentialRampToValueAtTime(45,t+0.16);
          g.gain.setValueAtTime(0.26,t);
          g.gain.exponentialRampToValueAtTime(0.0001,t+0.18);
          o.connect(g);g.connect(this.musicGain);
          o.start(t);o.stop(t+0.22);
        }
        if(s===2||s===6) this.mNoise(t,0.12,0.09,1800,'bandpass');
        if(s%2===1) this.mNoise(t,0.035,0.035,7000,'highpass');
      }else if(s===0){
        this.mNoise(t,0.25,0.03,500,'lowpass');
      }
    }catch(e){}
  },
  intensity:0
};

/* ---------- 真实录音（来自 OpenGameArt，作者和协议见 CREDITS.md） ----------
   有录音的音效播放录音，加载失败或没有录音的继续用上面的合成音。 */
const SAMPLE_MAP = {
  snap: ['click'], bite: ['bite'], coin: ['coin'], hammer: ['hammer1', 'hammer2'], clang: ['clang1', 'clang2', 'clang3'],
  bow: ['swing'], roar: ['roar'], beam: ['beam'], crackle: ['crackle'], boomBig: ['boom'], upgrade: ['upgrade'], win: ['win'], lose: ['lose']
};
const SAMPLE_VOL = { snap: 0.45, bite: 0.5, coin: 0.3, hammer: 0.6, clang: 0.3, bow: 0.35, roar: 0.8, beam: 0.55, crackle: 0.4, boomBig: 0.75, upgrade: 0.45, win: 0.7, lose: 0.6 };
const SAMPLE_GAP = { coin: 0.06, clang: 0.07, bow: 0.05, crackle: 0.08, snap: 0.03, bite: 0.08 };
const MUSIC_VOL = 0.42;

function audioExt() {
  if (hasInline) return 'm4a';
  try {
    const a = document.createElement('audio');
    if (a.canPlayType('audio/ogg; codecs="vorbis"')) return 'ogg';
  } catch (e) { /* 取不到时用 m4a */ }
  return 'm4a';
}

Object.assign(AU, {
  raw: {}, buffers: {}, lastPlay: {}, fetched: false,
  tracks: {}, track: null, wantTrack: null, trackOk: false,
  fetchSamples() {
    if (this.fetched || typeof fetch === 'undefined') return;
    this.fetched = true;
    const ext = audioExt();
    const names = new Set();
    Object.values(SAMPLE_MAP).forEach(l => l.forEach(n => names.add(n)));
    names.forEach(n => {
      fetch(assetUrl('audio/sfx/' + n + '.' + ext)).then(r => (r.ok ? r.arrayBuffer() : null)).then(ab => {
        if (!ab) return;
        this.raw[n] = ab;
        this.decodePending();
      }).catch(() => {});
    });
  },
  decodePending() {
    if (!this.ctx) return;
    for (const n in this.raw) {
      const ab = this.raw[n];
      if (!ab) continue;
      this.raw[n] = null;
      try { this.ctx.decodeAudioData(ab, b => { this.buffers[n] = b; }, () => {}); } catch (e) { /* 解码失败就用合成音 */ }
    }
  },
  playSample(name) {
    const list = SAMPLE_MAP[name].filter(k => this.buffers[k]);
    if (!list.length) return false;
    const now = this.ctx.currentTime;
    if (SAMPLE_GAP[name] && now - (this.lastPlay[name] || -1) < SAMPLE_GAP[name]) return true;
    this.lastPlay[name] = now;
    try {
      const src = this.ctx.createBufferSource();
      src.buffer = this.buffers[list[(Math.random() * list.length) | 0]];
      src.playbackRate.value = 0.94 + Math.random() * 0.12;
      const g = this.ctx.createGain();
      g.gain.value = SAMPLE_VOL[name] || 0.5;
      src.connect(g); g.connect(this.master);
      src.start();
    } catch (e) { return false; }
    return true;
  },
  /* 背景音乐：长音频用 audio 元素边下边播，省内存 */
  setTrack(name) {
    this.wantTrack = name;
    this.applyMusic();
  },
  applyMusic() {
    if (typeof document === 'undefined') return;
    for (const k in this.tracks) if (k !== this.wantTrack || !this.musicOn) this.tracks[k].pause();
    if (!this.wantTrack || !this.musicOn || !this.ready) return;
    let el = this.tracks[this.wantTrack];
    if (!el) {
      el = new Audio(assetUrl('audio/music/' + this.wantTrack + '.' + audioExt()));
      el.loop = true;
      el.preload = 'auto';
      el.volume = MUSIC_VOL;
      el.addEventListener('playing', () => { this.trackOk = true; });
      el.addEventListener('error', () => { this.trackOk = false; });
      this.tracks[this.wantTrack] = el;
    }
    if (document.hidden) return;
    const p = el.play();
    if (p && p.catch) p.catch(() => {});
  }
});

for (const name in SAMPLE_MAP) {
  const synth = AU[name] ? AU[name].bind(AU) : () => {};
  AU[name] = function () {
    if (!this.ready || !this.sfxOn) return;
    if (!this.playSample(name)) synth();
  };
}

if (typeof document !== 'undefined') {
  AU.fetchSamples();
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { for (const k in AU.tracks) AU.tracks[k].pause(); }
    else AU.applyMusic();
  });
}
