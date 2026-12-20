// Public publishable key only. Never put a service-role or secret key here.
const SUPABASE_URL = "https://fqhflhtpvoooartintsf.supabase.co";
const SUPABASE_KEY = "sb_publishable_ZdDldrP-H9J-MViPJXbghw_PCgxN6si";
const API = SUPABASE_URL + "/rest/v1/mathical_battles";
const headers = { apikey: SUPABASE_KEY, "Content-Type": "application/json" };
export type Battle = {id:string;playerOne:string;playerTwo:string;creatureOne:string;creatureTwo:string;hpOne:number;hpTwo:number;winner:number;turns:number;createdAt:number};
type Row = {id:string;player_one:string;player_two:string;creature_one:string;creature_two:string;hp_one:number;hp_two:number;winner:number;turns:number;created_at:string};
export async function fetchBattles():Promise<Battle[]> {
  const res = await fetch(API+"?select=id,player_one,player_two,creature_one,creature_two,hp_one,hp_two,winner,turns,created_at&order=created_at.desc,id.desc&limit=100", {headers, cache:"no-store", signal:AbortSignal.timeout(12000)});
  if(!res.ok) throw new Error("Supabase history request failed ("+res.status+")");
  const rows:Row[]=await res.json();
  return rows.map(r=>({id:r.id,playerOne:r.player_one,playerTwo:r.player_two,creatureOne:r.creature_one,creatureTwo:r.creature_two,hpOne:r.hp_one,hpTwo:r.hp_two,winner:r.winner,turns:r.turns,createdAt:Date.parse(r.created_at)}));
}
export async function saveBattle(b:Battle):Promise<void> {
  const res=await fetch(API+"?on_conflict=id", {
    method:"POST",
    headers:{...headers,Prefer:"return=minimal,resolution=ignore-duplicates"},
    body:JSON.stringify({id:b.id,player_one:b.playerOne,player_two:b.playerTwo,creature_one:b.creatureOne,creature_two:b.creatureTwo,hp_one:b.hpOne,hp_two:b.hpTwo,winner:b.winner,turns:b.turns}),
    signal:AbortSignal.timeout(12000)
  });
  if(!res.ok) throw new Error("Supabase save request failed ("+res.status+")");
}
