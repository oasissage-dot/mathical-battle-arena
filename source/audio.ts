// Original, synthesized arcade melody and effects. No recordings or external assets.
type Effect="question"|"purchase"|"attack";
type Wave=OscillatorType;
const MELODY=[76,79,81,79,76,72,74,76, 74,77,79,81,79,77,74,72, 72,76,79,81,84,81,79,76, 74,77,76,74,72,74,76,0];
const BASS=[45,45,45,45,48,48,48,48,43,43,43,43,47,47,47,47,41,41,41,41,45,45,45,45,43,43,43,43,47,47,47,47];
export class BattleAudio {
 private ctx:AudioContext|null=null;
 private master:GainNode|null=null;
 private music:GainNode|null=null;
 private effects:GainNode|null=null;
 private timer:ReturnType<typeof setInterval>|null=null;
 private index=0;private next=0;private muted=false;
 private ensure(){
  if(this.ctx)return this.ctx;
  try{
   if(typeof AudioContext==="undefined")return null;
   const ctx=new AudioContext(),master=ctx.createGain(),music=ctx.createGain(),effects=ctx.createGain();
   master.gain.value=this.muted?0:.52;music.gain.value=0;effects.gain.value=.32;
   music.connect(master);effects.connect(master);master.connect(ctx.destination);
   this.ctx=ctx;this.master=master;this.music=music;this.effects=effects;
   return ctx;
  }catch{return null;}
 }
 private tone(note:number,when:number,duration:number,volume:number,wave:Wave,bus:GainNode,slide?:number){
  const ctx=this.ctx;if(!ctx||note===0)return;
  try{
   const osc=ctx.createOscillator(),envelope=ctx.createGain();
   const hz=(midi:number)=>440*Math.pow(2,(midi-69)/12);
   osc.type=wave;osc.frequency.setValueAtTime(hz(note),when);
   if(slide!==undefined)osc.frequency.exponentialRampToValueAtTime(hz(slide),when+duration*.8);
   envelope.gain.setValueAtTime(.0001,when);
   envelope.gain.exponentialRampToValueAtTime(Math.max(.0001,volume),when+.012);
   envelope.gain.exponentialRampToValueAtTime(.0001,when+duration);
   osc.connect(envelope);envelope.connect(bus);osc.start(when);osc.stop(when+duration+.025);
   osc.onended=()=>{osc.disconnect();envelope.disconnect()};
  }catch{/* Audio is optional; never block a battle. */}
 }
 private tick(){
  const c=this.ctx,bus=this.music;if(!c||!bus||c.state!=="running")return;
  if(this.next<c.currentTime)this.next=c.currentTime+.035;
  const step=.27;
  while(this.next<c.currentTime+.16){
   const i=this.index%MELODY.length,t=this.next;
   this.tone(MELODY[i],t,.22,.11,"triangle",bus);
   if(i%2===0)this.tone(BASS[i],t,.36,.09,"sine",bus);
   if(i%4===2)this.tone(BASS[i]+12,t,.16,.035,"triangle",bus);
   if(i%8===0)this.tone(MELODY[i]-12,t,.58,.037,"sine",bus);
   this.next+=step;this.index++;
  }
 }
 start(muted:boolean){
  this.muted=muted;
  const c=this.ensure();if(!c)return;
  void c.resume().catch(()=>{});
  this.setMuted(muted);
  if(this.timer!==null)return;
  this.music?.gain.setTargetAtTime(.38,c.currentTime,.05);
  this.index=0;this.next=c.currentTime+.04;
  this.tick();this.timer=setInterval(()=>this.tick(),90);
 }
 stop(){
  if(this.timer!==null){clearInterval(this.timer);this.timer=null;}
  if(this.ctx)this.music?.gain.setTargetAtTime(0,this.ctx.currentTime,.04);
 }
 setMuted(muted:boolean){
  this.muted=muted;
  if(this.ctx&&this.master){
   if(!muted)void this.ctx.resume().catch(()=>{});
   this.master.gain.setTargetAtTime(muted?0:.52,this.ctx.currentTime,.025);
  }
 }
 play(kind:Effect){
  const c=this.ctx,bus=this.effects;if(!c||!bus||this.muted)return;
  void c.resume().catch(()=>{});
  const t=c.currentTime+.012;
  if(kind==="question"){
   this.tone(81,t,.11,.22,"triangle",bus);
   this.tone(88,t+.085,.18,.14,"sine",bus);
  }else if(kind==="purchase"){
   this.tone(72,t,.18,.22,"triangle",bus);
   this.tone(76,t+.09,.18,.20,"triangle",bus);
   this.tone(79,t+.18,.25,.23,"triangle",bus);
   this.tone(84,t+.27,.37,.17,"sine",bus);
  }else{
   this.tone(58,t,.16,.24,"sawtooth",bus,35);
   this.tone(42,t+.025,.31,.34,"triangle",bus,27);
   this.tone(74,t+.02,.13,.10,"square",bus,53);
  }
 }
 dispose(){
  this.stop();if(this.ctx)void this.ctx.close().catch(()=>{});this.ctx=null;
 }
}
