"use client";

import { useEffect, useRef } from "react";
import type { PlayerStatus } from "@/types/game";

export function Life({player, enemy=false, cpu=false}: {cpu?:boolean; player:PlayerStatus; enemy?:boolean}) {
  const {hp,maxHp,shield,maxShield} = player;
  const tone = hp <= 25 ? "critical" : hp <= 50 ? "warning" : "healthy";
  const name = cpu ? "CPU" : enemy ? "ENEMY" : "YOU";
  return <section aria-label={enemy ? "相手" : "自分"} className={"life "+tone+(enemy ? " enemy" : "")}>
    <div className="life-label"><b>{name}</b><span>HP <strong>{hp}</strong></span></div>
    <div className="life-track" role="meter" aria-label={name+" HP"} aria-valuenow={hp} aria-valuemin={0} aria-valuemax={maxHp}>
      <i style={{width:100*hp/maxHp+"%"}} />
    </div>
    <div className="guard"><span>防御 {shield}</span><div><i style={{width:100*shield/maxShield+"%"}} /></div></div>
  </section>;
}

export function Reaction({hp,shield}:{hp:number;shield:number}) {
  const edge=useRef<HTMLDivElement>(null);
  const previous=useRef({hp,shield});
  useEffect(()=>{
    const old=previous.current;
    previous.current={hp,shield};
    const hit=hp<old.hp;
    if (!hit && shield>=old.shield) return;
    const node=edge.current;
    if (!node) return;
    node.style.color=hit ? "#ff395d" : "#50b9ff";
    node.textContent=hit ? "HP −"+(old.hp-hp) : "防御 −"+(old.shield-shield);
    node.getAnimations().forEach(a=>a.cancel());
    node.animate([{opacity:0.9},{opacity:0}],{duration:540,easing:"ease-out"});
  },[hp,shield]);
  return <div ref={edge} aria-hidden="true" className="hit-edge" />;
}

export function Waiting({id,cancel}:{id:string;cancel?:()=>void}) {
  return <main className="duel-scene">
    <div>
      <h1 className="duel-caption">対戦の合言葉</h1>
      <div className="room-digits">{id.split("").map((digit,i)=><span key={i}>{digit}</span>)}</div>
      <p>相手の端末にこの6桁を入力してください</p>
      <p className="waiting" role="status"><i/><i/><i/> 対戦相手を待っています</p>
      <p className="text-sm text-slate-400">合言葉の有効時間は10分です</p>
      <button className="duel-back" onClick={cancel}>待機をやめる</button>
    </div>
  </main>;
}

export function Countdown({count}:{count:number}) {
  return <div className="duel-count" role="status">
    <span className="duel-caption">まもなく対戦開始</span>
    <b key={count}>{count}</b>
  </div>;
}

type ResultProps = {
  won:boolean; round:number; lines:number; attack:number; hp:number;
  closed:boolean; voted:boolean; invited:boolean; cpu?:boolean; again:()=>void; leave:()=>void;
};

export function Result({cpu,won,round,lines,attack,hp,closed,voted,invited,again,leave}:ResultProps) {
  return <main className={"duel-scene result "+(won?"win":"loss")}>
    <div>
      <p className="duel-caption">ROUND {round}</p>
      <h1>{won ? "YOU WIN" : "YOU LOSE"}</h1>
      <dl>{[["消去ライン",lines],["総攻撃力",attack],["残りHP",hp]].map(([label,value])=>
        <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      {closed ? <p role="status">対戦が終了しました</p> :
        <button className="duel-again" disabled={voted} onClick={again}>
          {voted ? "相手の返事を待っています" : invited ? "再戦を受ける" : "もう一度対戦する"}
        </button>}
      <button className="duel-back" onClick={leave}>{cpu ? "難易度選択に戻る" : "ルームに戻る"}</button>
    </div>
  </main>;
}
