// Character voices are short, hand-tuned oscillator syllables. No external audio assets.
const VOICES={
 '???':{hz:72,wave:'sawtooth',length:.12,volume:.05,slide:1.08},
 Alder:{hz:230,wave:'triangle',length:.08,volume:.075,slide:.91},
 Clicky:{hz:460,wave:'square',length:.024,volume:.026,slide:.32},
 'Paper Man':{hz:150,wave:'sawtooth',length:.058,volume:.025,slide:1.25},Stranger:{hz:83,wave:'triangle',length:.09,volume:.09,slide:.82},Mallow:{hz:385,wave:'sine',length:.06,volume:.06,slide:1.22},Tilda:{hz:265,wave:'square',length:.035,volume:.018,slide:1.08},Yips:{hz:690,wave:'square',length:.042,volume:.022,slide:1.16},Bram:{hz:105,wave:'triangle',length:.07,volume:.105,slide:.72},Witch:{hz:310,wave:'sawtooth',length:.065,volume:.024,slide:1.43},Wolf:{hz:125,wave:'sawtooth',length:.095,volume:.04,slide:.42},Narrator:{hz:430,wave:'sine',length:.035,volume:.045,slide:.96}};
export class Voices{
 constructor(){this.ctx=null;this.enabled=true;this.last=0;this.syllable=0;}
 unlock(){try{if(!this.ctx)this.ctx=new (window.AudioContext||window.webkitAudioContext)();if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{});}catch{this.enabled=false;}}
 cue(kind,variant=0){
  if(!this.enabled||!this.ctx)return;
  const start=this.ctx.currentTime;
  const notes=kind==='laugh'?[190,153,178,130,152,103]:[kind==='key'?265+variant*67:162+variant*29];
  notes.forEach((hz,i)=>this.tone({hz,wave:kind==='key'?'square':'sawtooth',
   length:kind==='laugh'?.115:kind==='key'?.045:.1,volume:kind==='laugh'?.055:.035,slide:.47},start+i*.16,hz));
 }
 tone(v,t,hz){
  const c=this.ctx,o=c.createOscillator(),g=c.createGain();
  o.type=v.wave;o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(hz*v.slide,t+v.length);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v.volume,t+.004);
  g.gain.exponentialRampToValueAtTime(.0001,t+v.length);
  o.connect(g).connect(c.destination);o.start(t);o.stop(t+v.length+.01);
 }
 speak(speaker,char){if(!this.enabled||!this.ctx||!/[\p{L}\p{N}!?]/u.test(char))return;const c=this.ctx,t=c.currentTime;if(t-this.last<.046)return;this.last=t;const fallback={hz:180+(Array.from(speaker).reduce((n,s)=>n+s.charCodeAt(0),0)%290),wave:'triangle',length:.05,volume:.05,slide:1.1};const v=VOICES[speaker]||fallback;this.tone(v,t,v.hz*(1+Math.sin(this.syllable++*2.4)*.085));}
}
