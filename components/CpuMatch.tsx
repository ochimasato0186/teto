"use client";
import {useEffect,useState,useRef,useMemo} from "react";
import {SkillPad,useSkillClock,useWalls} from "./SkillPanel";
import {ready} from "@/lib/skills";
import Arena from "./Arena";
import GameBoard from "./GameBoard";
import ClearBurst from "./ClearBurst";
import {Countdown,Life,Reaction,Result} from "./DuelUI";
import {useGame} from "@/hooks/useGame";
import {useCpu} from "@/hooks/useCpu";
import type {Level} from "@/lib/cpuLogic";
import {score,type EventData} from "@/lib/score";

type Props={picks:number[];level:Level;round:number;again:()=>void;leave:()=>void};

export default function CpuMatch({picks,level,round,again,leave}:Props){
  const [count,setCount]=useState(3);
  const [match,setMatch]=useState(()=>score(0,[],picks));
  const ended=match.winner>=0;
  const [p,bot]=match.powers;
  const now=useSkillClock(!!p.id && !ended);
  const human=useGame(ended,p.fast>now);
  const cpu=useCpu(level,ended,match.players[1],bot.fast>now);
  useWalls(p.walls,human.playing,human.addWall);
  useWalls(bot.walls,cpu.playing,cpu.addWall);
  const rawBurst=cpu.burst;
  const {attack,defense,heal}=bot.last;
  const confirmed=bot.cleared===cpu.clears.length;
  const cpuBurst=useMemo(()=>!confirmed || !rawBurst?null:{...rawBurst,effect:{attack,defense,heal}},
    [confirmed,rawBurst,attack,defense,heal]);
  const {startGame:startHuman,sync}=human;
  const startCpu=cpu.startGame;
  const events=useRef<EventData[]>([]);
  function fire(){
    const stamp=Date.now();
    events.current.push({kind:"skill",at:{toMillis:()=>stamp},side:0,round:1,attack:0,defense:0,heal:0});
    const updated=score(0,events.current,picks);
    sync(updated.players[0]);
    setMatch(updated);
  }
  const seen=useRef([0,0]);

  useEffect(()=>{
    let remaining=3;
    const timer=window.setInterval(()=>{
      setCount(--remaining);
      if(!remaining){
        window.clearInterval(timer);
        startHuman();
        startCpu();
      }
    },1000);
    return ()=>window.clearInterval(timer);
  },[startHuman,startCpu]);

  const {clears:mine,gameOver:humanOut}=human;
  const {clears:theirs,gameOver:cpuOut}=cpu;
  useEffect(()=>{
    if(ended || count) return;
    const list=events.current;
    const before=list.length;
    // Local matches always start with a fresh event list, including rematches.
    for(const side of [0,1]){
      const clears=side===0?mine:theirs;
      const stamp=Date.now();
      const at={toMillis:()=>stamp};
      while(seen.current[side]<clears.length){
        list.push({...clears[seen.current[side]++],kind:"clear",at,side,round:1});
      }
      if(side===0?humanOut:cpuOut)
        list.push({side,at,kind:"lose",round:1,attack:0,defense:0,heal:0});
    }
    if(list.length===before) return;
    let updated=score(0,list,picks);
    const stamp=Date.now();
    const botPower=updated.powers[1];
    const status=updated.players[1];
    if(updated.winner<0 && ready(botPower,status.hp,stamp) &&
      (botPower.id!==2 || status.hp<=65 || status.shield<15)){
      list.push({kind:"skill",at:{toMillis:()=>stamp},side:1,round:1,attack:0,defense:0,heal:0});
      updated=score(0,list,picks);
    }
    sync(updated.players[0]);
    setMatch(updated);
  },[mine,theirs,humanOut,cpuOut,ended,count,sync,picks]);

  if(ended) return <Result cpu won={match.winner===0} round={round}
    attack={p.damage} lines={human.lines} hp={match.players[0].hp}
    closed={false} voted={false} invited={false} again={again} leave={leave}/>;

  return <div className="duel cpu-duel">
    <header className="duel-hud">
      <Life player={match.players[0]}/>
      <div className="round-mark">{level}
        <button onClick={()=>{if(confirm("対戦を終了して難易度選択に戻りますか？")) leave();}}>退出</button>
      </div>
      <Life player={match.players[1]} enemy cpu/>
    </header>
    <Reaction hp={match.players[0].hp} shield={match.players[0].shield}/>
    {count ? <Countdown count={count}/> :
      <Arena online power={p} skill={p.id?<SkillPad p={p} enemy={bot} hp={match.players[0].hp}
        now={now} enabled={human.playing} fire={fire}/>:undefined} game={{...human,totalAttack:p.damage,player:match.players[0]}} rival={
        <section className="cpu-panel">
          <h2>CPU · {cpu.lines} LINES</h2>
          <div className="cpu-board">
            <GameBoard board={cpu.board} activeBlock={cpu.activeBlock}/>
            <ClearBurst burst={cpuBurst}/>
          </div>
        </section>
      }/>}
    <style>{`
      .cpu-panel{text-align:center;color:#ffafbd;font-weight:800}
      .cpu-board{position:relative;margin:6px auto;width:min(108px,14dvh)}
      .cpu-duel .side{gap:10px}
      @media(any-pointer:coarse),(max-height:810px){
        .cpu-duel .effects-panel{display:none}
        .cpu-duel .cpu-board{width:clamp(56px,calc(50dvh - 224px),110px)}
        .cpu-duel .arena .side>.cpu-panel{padding:0}
      }
    `}</style>
  </div>;
}
