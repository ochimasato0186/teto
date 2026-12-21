"use client";
import {useEffect,useRef,useState} from "react";
import {ready,skills,type Power} from "@/lib/skills";

export function Pick({id,choose}:{id:number;choose:(n:number)=>void}){
  return <div className="mb-5 text-left">
    <label className="text-sm font-bold text-slate-200">対戦ルール・スキル
      <select value={id} onChange={e=>choose(Number(e.target.value))}
        className="mt-2 block h-12 w-full rounded-xl border border-slate-600 bg-slate-900 px-3 text-base text-white">
        {skills.map(([name],i)=><option key={i} value={i}>{i?"スキル戦 ｜ ":""}{name}</option>)}
      </select>
    </label>
    <p className="mt-2 text-sm text-slate-300">{skills[id][1]}</p>
    {id>0 && <p className="text-xs leading-6 text-cyan-300">100マス消去でチャージ完了 · Enter / SKILL</p>}
  </div>;
}

export function useSkillClock(enabled:boolean){
  const [now,set]=useState(0);
  useEffect(()=>{
    if(!enabled) return;
    const t=window.setInterval(()=>set(Date.now()),200);
    return ()=>clearInterval(t);
  },[enabled]);
  return now;
}

export function useWalls(walls:number[],playing:boolean,add:(seed:number)=>void){
  const applied=useRef(0);
  useEffect(()=>{
    if(!playing) return;
    while(applied.current<walls.length) add(walls[applied.current++]);
  },[walls,playing,add]);
}

type Props={p:Power;enemy:Power;hp:number;now:number;enabled:boolean;fire:()=>void};
export function SkillPad({p,enemy,hp,now,enabled,fire}:Props){
  const can=enabled && ready(p,hp,now);
  const lock=useRef(0);
  function activate(){
    if(!can || Date.now()<lock.current) return;
    lock.current=Date.now()+450;
    fire();
  }
  useEffect(()=>{
    function key(e:KeyboardEvent){
      if(e.key!=="Enter" || !enabled || e.isComposing) return;
      if(e.target instanceof HTMLElement && e.target.closest("input,select,textarea")) return;
      e.preventDefault();
      if(!e.repeat) activate();
    }
    window.addEventListener("keydown",key);
    return ()=>window.removeEventListener("keydown",key);
  });
  function active(s:Power){
    if(s.awake) return "覚醒 ×"+s.factor;
    if(s.guard) return "無敵 残"+s.guard;
    if(s.rage>now) return "2倍 "+Math.ceil((s.rage-now)/1000)+"秒";
    return skills[s.id][0];
  }
  return <section className="rounded-xl border border-slate-700 bg-slate-900 p-3 text-center text-xs">
    <b className="text-sm text-cyan-200">{active(p)}</b>
    {!p.awake && <>
      <div className="my-1 h-2 overflow-hidden rounded-full bg-slate-700">
        <div className="h-full bg-amber-300 transition-all" style={{width:p.charge+"%"}}/>
      </div>
      <span>{p.charge} / 100 {p.id===6 && hp>25?"· HP25以下":""}</span>
      <button type="button" disabled={!can} onClick={activate}
        className="mt-1 block min-h-12 w-full rounded-lg bg-amber-300 font-black text-slate-950 shadow-[0_0_14px_#ffbe3866] disabled:bg-slate-700 disabled:text-slate-300 disabled:shadow-none">
        SKILL <small>↵</small>
      </button>
    </>}
    {p.fast>now && <b className="block text-rose-300">落下×3 残{Math.ceil((p.fast-now)/1000)}秒</b>}
    <div className="mt-2 text-slate-300">相手 · {active(enemy)}</div>
    {enemy.fast>now && <div>相手加速 {Math.ceil((enemy.fast-now)/1000)}秒</div>}
  </section>;
}
