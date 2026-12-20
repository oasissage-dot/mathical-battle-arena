export const creatures=[
 {name:"Lunabelle",element:"Fairy",icon:"🦊",color:"#f2a3d7",restrictedItem:"rainbow"},
 {name:"Frostwing",element:"Ice",icon:"🐉",color:"#90dfff",restrictedItem:"blaze"},
 {name:"Flareclaw",element:"Fire",icon:"🦁",color:"#ff9b66",restrictedItem:"frost"},
 {name:"Leafbloom",element:"Nature",icon:"🐰",color:"#7cd6a3",restrictedItem:"power"},
 {name:"Voltstrike",element:"Lightning",icon:"🐆",color:"#f7d36b",restrictedItem:"shield"},
 {name:"Aquafinn",element:"Water",icon:"🐬",color:"#49cde1",restrictedItem:"thunder"},
 {name:"Shadowfang",element:"Shadow",icon:"🐺",color:"#b69aff",restrictedItem:"wand"},
 {name:"Starshine",element:"Light",icon:"🦄",color:"#ffdcf2",restrictedItem:"void"},
 {name:"Terrabear",element:"Earth",icon:"🐻",color:"#d3a177",restrictedItem:"time"},
 {name:"Skyfeather",element:"Wind",icon:"🦅",color:"#81e0d9",restrictedItem:"mirror"},
 {name:"Mysticat",element:"Psychic",icon:"🐱",color:"#c9a5ff",restrictedItem:"purity"},
 {name:"Steelosaur",element:"Metal",icon:"🦕",color:"#b7cbd8",restrictedItem:"life"}
] as const;
export const items=[
 {id:"power",name:"Power Crystal",icon:"💎",role:"Attack",description:"Double your damage."},
 {id:"blaze",name:"Blazing Orb",icon:"🔥",role:"Attack",description:"Add 20 damage."},
 {id:"thunder",name:"Thunder Bolt",icon:"⚡",role:"Attack",description:"Increase damage by 50% (rounded down)."},
 {id:"rainbow",name:"Rainbow Prism",icon:"🌈",role:"Attack",description:"Prevent your opponent from using a defense item this turn."},
 {id:"wand",name:"Starlight Wand",icon:"🪄",role:"Defense",description:"Both creatures take the full incoming damage."},
 {id:"time",name:"Time Reversal",icon:"⏳",role:"Attack",description:"Randomly remove one unused item from your opponent’s bag before they can defend."},
 {id:"shield",name:"Guardian Shield",icon:"🛡️",role:"Defense",description:"Halve incoming damage (rounded down)."},
 {id:"frost",name:"Frost Crystal",icon:"❄️",role:"Attack",description:"Triple Easy-question damage from 20 to 60. Only usable on Easy questions."},
 {id:"mirror",name:"Magic Mirror",icon:"🪞",role:"Defense",description:"Reflect half the damage to the attacker; take the other half."},
 {id:"life",name:"Life Potion",icon:"🧪",role:"Defense",description:"Convert up to 20 incoming damage into healing; take the rest."},
 {id:"void",name:"Void Portal",icon:"🌀",role:"Defense",description:"Limit incoming damage to 25."},
 {id:"purity",name:"Purity Pearl",icon:"🔮",role:"Defense",description:"Cancel an attack item’s damage modifier, restoring base damage."}
] as const;
export function isItemRestricted(creatureIndex:number,itemId:string):boolean {
 return creatures[creatureIndex].restrictedItem===itemId;
}
export const MAX_HP=150;
export const START_TOKENS=5;
export const BAG_CAPACITY=5;
export const QUESTION_SECONDS=15;
export const levels=[{name:"Easy",damage:20,range:"Within 100 · No regrouping"},{name:"Hard",damage:40,range:"Within 100 · Regrouping"}] as const;
export type Level=0|1;
export type Question={a:number;b:number;op:"+"|"−";answer:number;level:Level};

/** Whether standard place-value addition or subtraction needs a carry or borrow. */
export function requiresRegrouping(a:number,b:number,subtract:boolean):boolean {
 while(a>0||b>0){
  const left=a%10,right=b%10;
  if(subtract?left<right:left+right>=10)return true;
  a=Math.floor(a/10);b=Math.floor(b/10);
 }
 return false;
}

// Pre-classify every eligible problem so no draw can violate its difficulty.
// Both operands and the result stay at or below 100, with no negative answers.
const pools:{easyAdd:Question[];easySub:Question[];hardAdd:Question[];hardSub:Question[]}={
 easyAdd:[],easySub:[],hardAdd:[],hardSub:[]
};
for(let a=10;a<=100;a++){
 for(const subtract of [false,true]){
  const upper=subtract?a-1:100-a;
  for(let b=1;b<=upper;b++){
   const hard=requiresRegrouping(a,b,subtract),level:Level=hard?1:0;
   const problem:Question={a,b,op:subtract?"−":"+",answer:subtract?a-b:a+b,level};
   const pool=hard?(subtract?pools.hardSub:pools.hardAdd):(subtract?pools.easySub:pools.easyAdd);
   pool.push(problem);
  }
 }
}
export function question(level:Level):Question {
 const subtract=Math.random()<.5;
 const pool=level===0?(subtract?pools.easySub:pools.easyAdd):(subtract?pools.hardSub:pools.hardAdd);
 return pool[Math.floor(Math.random()*pool.length)];
}
export function randomQuestion():Question{return question(Math.random()<.5?0:1)}
export function offense(base:number,id:string|null){switch(id){case "power":return base*2;case "blaze":return base+20;case "thunder":return Math.floor(base*1.5);case "frost":return base===20?base*3:base;default:return base}}
/** Eligibility and secondary effects are shared by the UI and battle logic. */
export function attackUnavailableReason(id:string,base:number,opponentBag:readonly string[]):string|null {
 if(id==="frost"&&base!==20)return "Easy questions only";
 if(id==="time"&&opponentBag.length===0)return "Opponent has no unused items";
 return null;
}
export function randomUnusedItem(bag:readonly string[]):string|null {
 return bag.length?bag[Math.floor(Math.random()*bag.length)]:null;
}
export function blocksDefense(id:string|null):boolean{return id==="rainbow"}
export function effects(base:number,atk:string|null,def:string|null){let incoming=offense(base,atk),reflect=0,heal=0;
 switch(blocksDefense(atk)?null:def){case "shield":incoming=Math.floor(incoming/2);break;case "wand":reflect=incoming;break;case "mirror":reflect=Math.floor(incoming/2);incoming-=reflect;break;case "life":heal=Math.min(20,incoming);incoming-=heal;break;case "void":incoming=Math.min(25,incoming);break;case "purity":incoming=base;break;}
 return {incoming,reflect,heal};
}
