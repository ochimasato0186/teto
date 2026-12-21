"use client";
import {useEffect,useEffectEvent} from "react";
import {useGame} from "./useGame";
import {levels,plan,type Level} from "@/lib/cpuLogic";
import type {PlayerStatus} from "@/types/game";

export function useCpu(level:Level, stopped:boolean, status:PlayerStatus) {
  // The CPU has its own controls and never subscribes to keyboard events.
  const cpu=useGame(true);
  const {board,playing}=cpu;
  const decide=useEffectEvent(()=>{
    if(!cpu.activeBlock || !cpu.nextBlock) return [];
    return plan(board,cpu.activeBlock,cpu.nextBlock,cpu.holdBlock,status,level);
  });
  const press=useEffectEvent((action:"moveLeft"|"moveRight"|"hold"|"rotateRight"|"moveDown"|"drop")=>cpu[action]());
  useEffect(()=>{
    if(!playing || stopped) return;
    const timers:number[]=[];
    const duration=levels[level].ms;
    const actions=decide();
    const step=Math.min(110,530/Math.max(1,actions.length));
    actions.forEach((action,i)=>timers.push(window.setTimeout(()=>press(action),step*(i+1))));
    for(let delay=700;delay<duration;delay+=700)
      timers.push(window.setTimeout(()=>press("moveDown"),delay));
    timers.push(window.setTimeout(()=>press("drop"),duration));
    return ()=>timers.forEach(t=>window.clearTimeout(t));
  },[board,level,playing,stopped]);
  return cpu;
}
