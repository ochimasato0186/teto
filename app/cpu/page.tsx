"use client";
import Link from "next/link";
import {useState} from "react";
import {levels,type Level} from "@/lib/cpuLogic";
import {Pick} from "@/components/SkillPanel";
import CpuMatch from "@/components/CpuMatch";

export default function CpuPage(){
  const [skill,choose]=useState(0);
  const [opponent,setOpponent]=useState(0);
  const [level,select]=useState<Level|null>(null);
  const [round,setRound]=useState(1);
  if(level) return <CpuMatch picks={[skill,opponent]} key={round} level={level} round={round}
    again={()=>setRound(r=>r+1)} leave={()=>{select(null);setRound(1);}}/>;
  return <main className="duel-scene">
    <section className="w-full max-w-sm">
      <h1 className="text-3xl font-black">CPU対戦</h1>
      <p className="mt-2 mb-7 text-slate-300">難易度を選ぶと、3秒後にスタート</p>
      <Pick id={skill} choose={choose}/>
      {(Object.keys(levels) as Level[]).map(l=>
        <button type="button" key={l} className="mb-3 block w-full rounded-2xl border border-slate-700 bg-slate-900 px-5 py-4 text-left hover:border-cyan-300 focus-visible:outline-cyan-300"
          onClick={()=>{setOpponent(skill?1+Math.floor(Math.random()*6):0);select(l)}}>
          <span className="flex items-center justify-between">
            <strong className={l==="EASY"?"text-green-300":l==="NORMAL"?"text-cyan-300":"text-rose-300"}>{l}</strong>
            <span className="text-sm text-slate-300">約{levels[l].ms/1000}秒 / 個</span>
          </span>
          <span className="mt-1 block text-sm">{levels[l].help}</span>
        </button>)}
      <Link href="/" className="duel-back">ソロ画面に戻る</Link>
    </section>
  </main>;
}
