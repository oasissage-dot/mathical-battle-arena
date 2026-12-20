"use client";
import { useEffect,useState,useRef } from "react";
import { creatures,items,isItemRestricted,levels,randomQuestion,offense,effects,MAX_HP,START_TOKENS,BAG_CAPACITY,QUESTION_SECONDS,type Question } from "./game";
import { BattleAudio } from "./audio";
type Player={name:string;creature:number;hp:number;tokens:number;bag:string[]};
type Phase="choose"|"answer"|"retry"|"attack"|"defend"|"resolved"|"finished";
import {fetchBattles,saveBattle,type Battle} from "./backend";
const itemById=(id:string)=>items.find(x=>x.id===id)!;
const initial=(name:string,creature:number):Player=>({name,creature,hp:MAX_HP,tokens:START_TOKENS,bag:[]});
const PENDING="mathical-supabase-pending-v1";
function pending():Battle[]{try{return JSON.parse(localStorage.getItem(PENDING)||"[]")}catch{return []}}
function storePending(list:Battle[]){try{localStorage.setItem(PENDING,JSON.stringify(list))}catch{}}
function Portrait({index,kind=""}:{index:number;kind?:string}){
 const c=creatures[index];
 return <div className={"portrait "+kind} style={{"--accent":c.color,"--sprite-x":(index%4)*100/3+"%","--sprite-y":Math.floor(index/4)*50+"%"} as React.CSSProperties}><span className="emoji-fallback">{c.icon}</span><div className="creature-art"/></div>
}
function ItemIcon({id}:{id:string}){return <span className="item-icon">{itemById(id).icon}</span>}
export default function Arena(){
 const [screen,setScreen]=useState<"setup"|"battle"|"history">("setup");
 const [names,setNames]=useState(["",""]);
 const [selected,setSelected]=useState([0,7]);
 const [chooser,setChooser]=useState(0);
 const [players,setPlayers]=useState<Player[]>([initial("",0),initial("",7)]);
 const [active,setActive]=useState(0);const enemy=1-active;
 const [turn,setTurn]=useState(1);const [phase,setPhase]=useState<Phase>("choose");
 const [q,setQ]=useState<Question|null>(null);
 const [sold,setSold]=useState<Record<string,string>>({});
 const [muted,setMuted]=useState(false);const audio=useRef<BattleAudio|null>(null);
 const [answer,setAnswer]=useState("");const [bought,setBought]=useState(false);
 const [attackUsed,setAttackUsed]=useState(false);const [attackItem,setAttackItem]=useState<string|null>(null);
 const [logs,setLogs]=useState<string[]>([]);const [notice,setNotice]=useState("");
 const [shop,setShop]=useState(false);const [rules,setRules]=useState(false);
 const [winner,setWinner]=useState(-2);const [records,setRecords]=useState<Battle[]>([]);
 const [saveStatus,setSaveStatus]=useState("");const [historyStatus,setHistoryStatus]=useState("");
 const lastQuestion=useRef<string>("");
 const deadline=useRef(0);
 const [timeLeft,setTimeLeft]=useState(QUESTION_SECONDS);
 const saving=useRef(false);
 const activePlayer=players[active],defender=players[enemy];
 const base=q?levels[q.level].damage:0;
 const availableItems=items.length-Object.keys(sold).length;
 const restrictedItem=creatures[activePlayer.creature].restrictedItem;
 const eligibleItems=items.filter(it=>!sold[it.id]&&!isItemRestricted(activePlayer.creature,it.id)).length;
 const canOpenShop=screen==="battle"&&(phase==="choose"||phase==="answer");
 const canBuy=canOpenShop&&!bought&&activePlayer.tokens>0&&activePlayer.bag.length<BAG_CAPACITY&&eligibleItems>0;
 function addLog(line:string){setLogs(old=>[line,...old].slice(0,80))}
 async function loadHistory(){
  setHistoryStatus("Loading battle history…");
  try{
   const data=await fetchBattles();const local=pending();
   setRecords([...local.filter(x=>!data.some(y=>y.id===x.id)),...data].sort((a,b)=>b.createdAt-a.createdAt));
   setHistoryStatus("");
  }catch{setRecords(old=>[...pending(),...old.filter(x=>!pending().some(y=>x.id===y.id))]);setHistoryStatus("The online history is unavailable. Unsynced battles on this device are shown.")}
 }
 async function syncPending(){
  if(saving.current)return;saving.current=true;
  let queue=pending();
  for(const record of queue){
   try{await saveBattle(record);storePending(pending().filter(x=>x.id!==record.id))}
   catch{break;}
  }
  saving.current=false;
  if(pending().length===0)setSaveStatus("Battle saved");
  else setSaveStatus("Saved on this device · online sync pending");
  await loadHistory();
 }
 useEffect(()=>{void syncPending();return()=>{audio.current?.dispose();audio.current=null;}},[]);
 function beginAnswer(){
  deadline.current=Date.now()+QUESTION_SECONDS*1000;
  setTimeLeft(QUESTION_SECONDS);setPhase("answer");
 }
 function stopAnswer(){deadline.current=0;}
 function expireQuestion(){
  if(!deadline.current||Date.now()<deadline.current)return;
  stopAnswer();setTimeLeft(0);
  const message="Time is up! "+activePlayer.name+" missed the question. The answer was "+q?.answer+". No damage dealt.";
  addLog(message);nextTurn(message);
 }
 useEffect(()=>{
  if(screen!=="battle"||phase!=="answer")return;
  const tick=()=>{if(!deadline.current)return;const remaining=Math.max(0,deadline.current-Date.now());setTimeLeft(Math.ceil(remaining/1000));if(remaining===0)expireQuestion()};
  tick();const interval=setInterval(tick,100);
  return()=>clearInterval(interval);
 },[screen,phase,turn,q]);
 function toggleAudio(){const next=!muted;setMuted(next);audio.current?.setMuted(next);}
 function start(){
  const clean=names.map(x=>x.trim());
  if(clean.some(x=>!x)){setNotice("Enter both player nicknames to start.");return}
  if(clean[0].toLowerCase()===clean[1].toLowerCase()){setNotice("Please use two different nicknames.");return}
  if(selected[0]===selected[1]){setNotice("Choose a different creature for each player.");return}
  stopAnswer();
  audio.current??=new BattleAudio();audio.current.start(muted);setSold({});setPlayers(clean.map((x,i)=>initial(x,selected[i])));setActive(0);setTurn(1);setPhase("choose");setQ(null);setAnswer("");setBought(false);setAttackUsed(false);setAttackItem(null);setLogs([]);setWinner(-2);setShop(false);setNotice("");setSaveStatus("");lastQuestion.current="";setScreen("battle");
 }
 function purchase(id:string){
  if(!canBuy||sold[id]||isItemRestricted(activePlayer.creature,id)||!items.some(item=>item.id===id))return;
  setSold(old=>({...old,[id]:activePlayer.name}));audio.current?.play("purchase");
  setPlayers(p=>p.map((v,i)=>i===active?{...v,tokens:v.tokens-1,bag:[...v.bag,id]}:v));setBought(true);
  addLog(activePlayer.name+" bought "+itemById(id).name+".");setNotice("Purchased! You can keep it for a later question.");setShop(false)
 }
 function getQuestion(){
  if(phase!=="choose")return;
  audio.current?.play("question");let next=randomQuestion();for(let i=0;i<10&&lastQuestion.current===next.a+next.op+next.b;i++)next=randomQuestion();
  lastQuestion.current=next.a+next.op+next.b;setQ(next);setAnswer("");setNotice("");beginAnswer();setShop(false)
 }
 function consume(index:number,id:string){
  setPlayers(p=>p.map((v,i)=>{if(i!==index)return v;const bag=[...v.bag];const pos=bag.indexOf(id);if(pos>=0)bag.splice(pos,1);return {...v,bag}}))
 }
 function check(e:React.FormEvent){
  e.preventDefault();if(phase!=="answer"||!q||!deadline.current)return;
  if(Date.now()>=deadline.current){expireQuestion();return}
  if(answer.trim()==="")return;
  stopAnswer();
  if(Number(answer)===q.answer){
   addLog(activePlayer.name+" answered correctly: "+q.a+" "+q.op+" "+q.b+" = "+q.answer+".");
   setNotice("Correct! Your attack starts at "+base+" damage.");setShop(false);
   if(attackUsed){setAttackItem(null);setPhase("defend")}else setPhase("attack");
  } else if(!attackUsed&&activePlayer.bag.includes("time")){
   setNotice("Not quite! Use Time Reversal to try again, or end the turn.");setPhase("retry");setShop(false)
  }else miss();
 }
 function miss(){stopAnswer();setNotice("Not quite. The answer was "+q?.answer+". No damage this turn.");addLog(activePlayer.name+" missed the question. No damage.");setPhase("resolved");setShop(false)}
 function retry(){if(phase!=="retry"||!activePlayer.bag.includes("time"))return;consume(active,"time");setAttackUsed(true);setAnswer("");setNotice("Time Reversal used! Try the same question again.");beginAnswer();addLog(activePlayer.name+" used Time Reversal.")}
 function chooseAttack(id:string|null){
  if(phase!=="attack")return;
  if(id){if(!activePlayer.bag.includes(id)||itemById(id).role!=="Attack")return;consume(active,id);addLog(activePlayer.name+" used "+itemById(id).name+".")}
  setAttackUsed(!!id);setAttackItem(id);setPhase("defend");setNotice(defender.name+", choose one defense item or take the attack.");
 }
 async function finish(next:Player[],win:number){
  setWinner(win);setPhase("finished");audio.current?.stop();
  const rec:Battle={id:crypto.randomUUID(),playerOne:next[0].name,playerTwo:next[1].name,creatureOne:creatures[next[0].creature].name,creatureTwo:creatures[next[1].creature].name,hpOne:next[0].hp,hpTwo:next[1].hp,winner:win,turns:turn,createdAt:Date.now()};
  setRecords(old=>[rec,...old]);storePending([...pending(),rec]);setSaveStatus("Saving battle…");await syncPending()
 }
 function resolve(id:string|null){
  if(phase!=="defend")return;
  if(id&&(!defender.bag.includes(id)||itemById(id).role!=="Defense"))return;
  const f=effects(base,attackItem,id);audio.current?.play("attack");
  const next=players.map((p,i)=>{const bag=[...p.bag];if(i===enemy&&id){bag.splice(bag.indexOf(id),1)}return {...p,bag,hp:i===enemy?Math.max(0,Math.min(MAX_HP,p.hp+f.heal)-f.incoming):Math.max(0,p.hp-f.reflect)}});
  if(id)addLog(defender.name+" used "+itemById(id).name+".");
  const message=activePlayer.name+" dealt "+f.incoming+" damage to "+defender.name+(f.reflect?"; "+f.reflect+" was reflected":"")+(f.heal?"; "+Math.min(f.heal,MAX_HP-defender.hp)+" HP healed":"")+".";
  setPlayers(next);addLog(message);setNotice(message);
  if(next.some(p=>p.hp===0)){void finish(next,next[0].hp===0&&next[1].hp===0?-1:next[0].hp>0?0:1)}
  else setPhase("resolved");
 }
 function nextTurn(message=""){stopAnswer();setActive(enemy);setTurn(t=>t+1);setPhase("choose");setBought(false);setAttackUsed(false);setAttackItem(null);setQ(null);setAnswer("");setNotice(message);setShop(false)}
 function showHistory(){stopAnswer();audio.current?.stop();setScreen("history");void loadHistory()}
 function reset(){if(screen==="battle"&&phase!=="finished"&&!confirm("Leave this battle? The unfinished result will not be saved."))return;stopAnswer();audio.current?.stop();setScreen("setup");setNotice("");setShop(false)}
 const isBattle=screen==="battle";
 const rank=Object.values(records.reduce<Record<string,{name:string;wins:number;played:number}>>((acc,b)=>{
 [b.playerOne,b.playerTwo].forEach((name,i)=>{const key=name.toLowerCase();acc[key]??={name,wins:0,played:0};acc[key].played++;if(b.winner===i)acc[key].wins++});return acc
 },Object.create(null))).sort((a,b)=>b.wins-a.wins||a.name.localeCompare(b.name));
 function choices(owner:number,role:string,onPick:(s:string)=>void){
  const ids=Array.from(new Set(players[owner].bag.filter(id=>itemById(id).role===role)));
  return <div className="choice-list">{ids.length?ids.map(id=><button className="item-choice" key={id} onClick={()=>onPick(id)}><ItemIcon id={id}/><span><strong>{itemById(id).name}</strong><small>{itemById(id).description}</small></span><b>×{players[owner].bag.filter(x=>x===id).length}</b></button>):<p className="muted">No {role.toLowerCase()} items in your bag.</p>}</div>
 }
 return <main>
 <header className="topbar"><button className="brand" onClick={reset}><span className="brand-mark">✦</span><span>Mathical <strong>Battle Arena</strong></span></button><nav><button className={screen==="setup"?"nav-active":""} onClick={reset}>Play</button><button className={screen==="history"?"nav-active":""} onClick={()=>{if(isBattle&&phase!=="finished"&&!confirm("Leave this battle? Unsaved progress will be lost."))return;showHistory()}}>Battle history</button><button onClick={()=>setRules(true)}>How to play</button></nav></header>
 {screen==="setup"&&<div className="shell setup">
  <section className="welcome"><div className="eyebrow"><span className="spark">✦</span> TWO-PLAYER MATHS DUEL</div><h1>Choose your <em>champions.</em></h1><p>Pick a creature, solve maths problems, and outsmart your opponent with magical items.</p></section>
  <div className="setup-grid"><section className="panel players-setup"><h2>Battle setup</h2><p className="muted">Enter a nickname and choose a different creature for each player. Nicknames and completed battle results appear on the public leaderboard.</p>
  {[0,1].map(i=><div key={i} className={"setup-player "+(chooser===i?"selected-player":"")}><div className="player-label"><span className={"player-dot p"+i}/> Player {i+1}</div><label className="sr-only" htmlFor={"name"+i}>Player {i+1} nickname</label><input id={"name"+i} value={names[i]} maxLength={30} autoComplete="off" onChange={e=>setNames(n=>n.map((v,j)=>i===j?e.target.value:v))}/><button className="chosen" onClick={()=>setChooser(i)}><Portrait index={selected[i]} kind="mini"/><span><strong>{creatures[selected[i]].name}</strong><small>{creatures[selected[i]].element} · {MAX_HP} HP</small><small className="restriction-note">Cannot buy: {itemById(creatures[selected[i]].restrictedItem).name}</small></span><span className="edit">Choose</span></button></div>)}
  {notice&&<p className="alert" role="alert">{notice}</p>}
  <button className="primary wide" onClick={start}>⚔ Start battle</button>
  <p className="setup-note">Both players start with {MAX_HP} HP and {START_TOKENS} tokens.</p>
  </section><section className="panel roster"><div className="roster-head"><div><h2>Creature collection</h2><p className="muted">Choose for {names[chooser].trim()||"Player "+(chooser+1)}</p></div><div className="seg">{[0,1].map(i=><button key={i} className={chooser===i?"active":""} onClick={()=>setChooser(i)}>P{i+1}</button>)}</div></div><div className="creature-grid">{creatures.map((c,i)=><button key={c.name} className={"creature-card "+(selected[chooser]===i?"picked":"")+(selected[1-chooser]===i?" taken":"")} style={{"--accent":c.color} as React.CSSProperties} disabled={selected[1-chooser]===i} title={selected[1-chooser]===i?"Already chosen by the other player":undefined} onClick={()=>setSelected(s=>s[1-chooser]===i?s:s.map((v,j)=>j===chooser?i:v))}><Portrait index={i}/><div className="creature-label"><span>{c.name}</span><small>{c.element}</small></div>{selected[chooser]===i&&<span className="checkmark">✓</span>}{selected[1-chooser]===i&&<span className="taken-label">P{2-chooser} selected</span>}</button>)}</div></section></div>
 </div>}
 {isBattle&&<div className="shell battle-shell">
  <div className="battle-top"><div><div className="eyebrow">TURN {turn}</div><h1>{phase==="finished"?"Battle complete":activePlayer.name+"'s turn"}</h1></div><div className="battle-tools"><button className="outline audio-toggle" onClick={toggleAudio} aria-pressed={!muted} aria-label={muted?"Unmute music and sounds":"Mute music and sounds"}>{muted?"🔇 Sound off":"🔊 Sound on"}</button><button className="outline" onClick={()=>setRules(true)}>Rules</button></div></div>
  <div className="battle-grid">
  {players.map((p,i)=><article key={i} className={"fighter panel "+(i===active&&phase!=="finished"?"active-fighter":"")} style={{"--accent":creatures[p.creature].color} as React.CSSProperties}><div className="fighter-header"><div><div className="player-label"><span className={"player-dot p"+i}/> {p.name}</div><h2>{creatures[p.creature].name}</h2></div><span className="turn-tag">{phase==="finished"?(winner===i?"WINNER":winner===-1?"DRAW":""):(i===active?"ATTACKER":"DEFENDER")}</span></div><Portrait index={p.creature} kind={i===1?"large mirrored":"large"}/><div className="hp-label"><strong>HP</strong><strong>{p.hp} / {MAX_HP}</strong></div><div className="hp-track"><div style={{width:(p.hp/MAX_HP*100)+"%",background:p.hp<=50?"#f87171":p.hp<=100?"#fbbf24":"#63dfa1"}}/></div><div className="resources"><span>🪙 <b>{p.tokens}</b> tokens</span><span>🎒 <b>{p.bag.length}</b>/{BAG_CAPACITY} items</span></div><div className="bag">{Array.from({length:BAG_CAPACITY},(_,j)=>p.bag[j]?<div key={j} className="bag-slot filled" title={itemById(p.bag[j]).name+": "+itemById(p.bag[j]).description}><ItemIcon id={p.bag[j]}/><small>{itemById(p.bag[j]).name}</small></div>:<div key={j} className="bag-slot"><span>+</span><small>Empty</small></div>)}</div></article>)}
  <section className="panel action-panel">
    {phase==="finished"?<><div className="victory">🏆</div><h2>{winner===-1?"It's a draw!":players[winner].name+" wins!"}</h2><p>{winner===-1?"Both creatures ran out of HP.":creatures[players[winner].creature].name+" is the champion!"}</p><p className="save-status" role="status">{saveStatus||"Saving battle…"}</p>{saveStatus.includes("pending")&&<button className="outline wide" onClick={()=>void syncPending()}>Retry online save</button>}<button className="primary wide" onClick={reset}>Play again</button><button className="outline wide" onClick={showHistory}>Battle history</button></>:
    <><div className="step-label">{phase==="choose"?"YOUR NEXT CHALLENGE":phase==="answer"?"SOLVE THE QUESTION":phase==="retry"?"SECOND CHANCE":phase==="attack"?"BOOST YOUR ATTACK":phase==="defend"?"DEFEND THE ATTACK":"TURN RESULT"}</div>
    {phase==="choose"&&<><h2>Random challenge</h2><p className="muted">Draw an addition or subtraction question. The difficulty and damage are randomly chosen.</p><div className="levels">{levels.map((l,i)=><div key={l.name} className={"level level"+i+" challenge-level"}><span><b>{l.name}</b><small>{l.range}</small></span><strong>{l.damage}<small> DMG</small></strong></div>)}</div><button className="primary wide" onClick={getQuestion}>🎲 Get random question</button></>}
    {phase==="answer"&&q&&<><div className={"question-timer"+(timeLeft<=5?" urgent":"")} role="timer" aria-label={timeLeft+" seconds remaining"}><div className="timer-top"><span>Time left</span><strong>{timeLeft}s</strong></div><div className="timer-track"><div style={{width:(timeLeft/QUESTION_SECONDS*100)+"%"}}/></div></div><div className="question">{q.a} {q.op} {q.b} = ?</div><div className={"damage-chip "+(q.level===1?"hard-chip":"easy-chip")}>{levels[q.level].name} · ⚔ {base} base damage</div><form onSubmit={check}><label htmlFor="answer" className="sr-only">Your answer</label><input id="answer" autoFocus type="number" step="1" inputMode="numeric" placeholder="Your answer" value={answer} onChange={e=>setAnswer(e.target.value)}/><button className="primary wide" disabled={!answer.trim()}>Check answer</button></form></>}
    {phase==="retry"&&<><h2>Try again?</h2><button className="item-choice wide" onClick={retry}><ItemIcon id="time"/><span><strong>Use Time Reversal</strong><small>Try the same question again</small></span></button><button className="outline wide" onClick={miss}>Skip and end turn</button></>}
    {phase==="attack"&&<><h2>{base} damage!</h2><p className="muted">{activePlayer.name} may use one attack item.</p>{choices(active,"Attack",chooseAttack)}<button className="primary wide" onClick={()=>chooseAttack(null)}>Attack without item</button></>}
    {phase==="defend"&&<><h2>{offense(base,attackItem)} incoming damage</h2><p className="muted">{defender.name} may use one defense item.</p>{choices(enemy,"Defense",resolve)}<button className="primary wide" onClick={()=>resolve(null)}>Take damage</button></>}
    {phase==="resolved"&&<><div className="result-icon">✦</div><h2>Turn complete</h2><p>Pass the turn to {defender.name}.</p><button className="primary wide" onClick={()=>nextTurn()}>Next turn</button></>}
    {notice&&<p className="notice" role="status">{notice}</p>}
    {canOpenShop&&<button className="shop-button wide" onClick={()=>setShop(true)}>🪙 {bought?"View shop · Item already purchased":activePlayer.tokens===0?"View shop · No tokens left":activePlayer.bag.length===BAG_CAPACITY?"View shop · Bag full":availableItems===0?"View shop · Sold out":eligibleItems===0?"View shop · No eligible items":"Visit item shop · "+eligibleItems+" available to you"}</button>}
    </>}
  </section>
  </div><section className="panel battle-log"><h2>Battle log</h2>{logs.length?<ul>{logs.map((line,i)=><li key={i}>{line}</li>)}</ul>:<p className="muted">Your battle actions will appear here.</p>}</section>
 </div>}
 {screen==="history"&&<div className="shell"><div className="battle-top"><div><div className="eyebrow">BATTLE RECORDS</div><h1>Hall of champions</h1></div><button className="primary" onClick={reset}>New battle</button></div>{historyStatus&&<p className="notice" role="status">{historyStatus}</p>}<section className="panel leaderboard"><div className="roster-head"><div><h2>Leaderboard</h2><p className="muted">Based on the latest 100 completed battles.</p></div><button className="outline" onClick={()=>void syncPending()}>Refresh</button></div>{rank.length?<div className="rank-list">{rank.map((p,i)=><div key={p.name} className="rank-row"><span className="rank-num">{i+1}</span><strong>{p.name}</strong><span>{p.wins} wins</span><small>{p.played} played</small></div>)}</div>:<p className="muted">No completed battles yet. Play your first duel!</p>}</section><section className="panel history"><h2>Recent battles</h2>{records.length?<div className="history-scroll"><table><thead><tr><th>Players</th><th>Winner</th><th>HP remaining</th><th>Turns</th><th>Date</th></tr></thead><tbody>{records.map(b=><tr key={b.id}><td><strong>{b.playerOne} vs {b.playerTwo}</strong><small>{b.creatureOne} vs {b.creatureTwo}</small></td><td>{b.winner===-1?"Draw":"🏆 "+(b.winner===0?b.playerOne:b.playerTwo)}</td><td>{b.hpOne} · {b.hpTwo}</td><td>{b.turns}</td><td>{new Date(b.createdAt).toLocaleDateString("en-SG")}</td></tr>)}</tbody></table></div>:<p className="muted">Completed battle results will appear here.</p>}</section></div>}
 {shop&&<div className="modal-backdrop" onClick={()=>setShop(false)}><section className="modal panel" role="dialog" aria-modal="true" aria-label="Item shop" onClick={e=>e.stopPropagation()}><div className="roster-head"><div><h2>Magical item shop</h2><p className="muted">{activePlayer.name} · 🪙 {activePlayer.tokens} tokens · {activePlayer.bag.length}/{BAG_CAPACITY} items</p></div><button className="close" onClick={()=>setShop(false)} aria-label="Close shop">×</button></div><p>Each item costs one token. Buy at most one item this turn. Items are shared and cannot be bought again during this battle.</p><p className="shop-restriction">{creatures[activePlayer.creature].name} cannot buy {itemById(restrictedItem).name}.</p><p className="shop-count" role="status">{availableItems} of {items.length} items remaining · {eligibleItems} available to your creature</p><div className="shop-grid">{items.map(it=>{const restricted=isItemRestricted(activePlayer.creature,it.id);return <article key={it.id} className={"shop-item"+(sold[it.id]?" sold-out":"")+(restricted?" restricted":"")}><ItemIcon id={it.id}/><div><div className="item-role">{it.role}</div><strong>{it.name}</strong><p>{it.description}</p>{sold[it.id]&&<p className="sold-label">Bought by {sold[it.id]}</p>}</div><button className="outline buy" aria-label={restricted?it.name+": Cannot pick this item":sold[it.id]?it.name+" sold out":"Buy "+it.name+" for one token"} onClick={()=>purchase(it.id)} disabled={!canBuy||!!sold[it.id]||restricted}>{restricted?"Cannot pick this item":sold[it.id]?"Sold out":"🪙 1"}</button></article>})}</div></section></div>}
 {rules&&<div className="modal-backdrop" onClick={()=>setRules(false)}><section className="modal panel rules" role="dialog" aria-modal="true" aria-label="How to play" onClick={e=>e.stopPropagation()}><div className="roster-head"><h2>How to play</h2><button className="close" onClick={()=>setRules(false)} aria-label="Close rules">×</button></div><ol><li>Both players choose different creatures, each with {MAX_HP} HP and receive {START_TOKENS} tokens.</li><li>Take turns drawing a random addition or subtraction question. Both levels use operands and answers within 100. Easy (20 damage) requires no regrouping, such as 34 + 4 or 87 − 23. Hard (40 damage) requires carrying or borrowing, such as 47 + 25 or 90 − 31.</li><li>Each question has {QUESTION_SECONDS} seconds to submit an answer. If time runs out, no damage is dealt and the next player takes over immediately. Correct answers deal base damage; wrong answers deal zero. Time Reversal can give you one retry with a fresh {QUESTION_SECONDS}-second timer after an incorrect answer submitted on time.</li><li>On your turn, you can buy one item for one token before answering. Keep unused tokens and up to {BAG_CAPACITY} items. There is one shared pool of 12 items: once purchased, an item stays sold out for the entire battle. Each creature is unable to buy one unique item. The shop marks it “Cannot pick this item.” No extra tokens are earned.</li><li>After a correct answer, the attacker may use one attack item (unless they used Time Reversal). Then the defender may use one defense item. Each used item is consumed.</li><li>First player to reduce the opponent to 0 HP wins. If reflected damage knocks out both creatures, the battle is a draw.</li></ol><p>All creatures have equal stats, but each creature has a different restricted item. Damage modifiers can raise or lower base damage, and HP never exceeds {MAX_HP}.</p><button className="primary wide" onClick={()=>setRules(false)}>Got it</button></section></div>}
 </main>
}
