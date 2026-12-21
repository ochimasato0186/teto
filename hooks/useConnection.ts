"use client";
import {useEffect,useState} from "react";
import {deleteDoc,onSnapshot,serverTimestamp,updateDoc} from "firebase/firestore";
import type {enter} from "@/lib/firebase";
import {connection,WAIT} from "@/lib/presence";

type Room=Awaited<ReturnType<typeof enter>>;
export function useConnection(room:Room, finished:boolean){
  const [notice,setNotice]=useState("");
  const [lost,setLost]=useState<string>();
  const [missing,setMissing]=useState(false);
  useEffect(()=>{
    if(finished) return;
    let alive=true, active=false, pending=false, checking=false, retiring=false;
    let clockOffset=0;
    let own=Date.now(), peer=own, lastBeat=0, expires=0;
    const field=room.side===0?"hostAt":"guestAt";
    const other=room.side===0?"guestAt":"hostAt";
    function tick(){
      if(!alive) return;
      const now=Date.now()+clockOffset;
      if(!active){
        if(expires && now>=expires && !retiring && navigator.onLine){
          retiring=true;
          deleteDoc(room.ref).catch(()=>{retiring=false;});
        }
        return;
      }
      if(navigator.onLine && !pending && now-lastBeat>=15000){
        lastBeat=now;
        pending=true;
        updateDoc(room.ref,{[field]:serverTimestamp()})
          .catch(()=>{lastBeat=Date.now()+clockOffset-10000;})
          .finally(()=>{pending=false;});
      }
      const status=connection(now,own,peer,navigator.onLine);
      setNotice(status==="ok"?"":status==="offline"?"通信を再接続中…":
        status==="timeout"?"切断を確認中…":"相手の再接続を待っています　"+Math.ceil((60000-now+peer)/1000)+"秒");
    }
    let otherId="";
    function check(){
      tick();
      if(!alive || !active || checking || !otherId ||
        connection(Date.now()+clockOffset,own,peer,navigator.onLine)!=="timeout") return;
      checking=true;
      updateDoc(room.ref,{disconnected:otherId}).catch(()=>{
        // A heartbeat may have arrived just before the timeout write.
        window.setTimeout(()=>{checking=false;},4000);
      });
    }
    const unsubscribe=onSnapshot(room.ref,{includeMetadataChanges:true},snap=>{
      if(!alive || snap.metadata.hasPendingWrites || snap.metadata.fromCache) return;
      const data=snap.data();
      if(!data || data.retired){active=false;expires=0;setMissing(true);return;}
      if(data.version!==3) return;
      if(data.disconnected){
        active=false;expires=0;setNotice("");setLost(data.disconnected);return;
      }
      if(!data.started){expires=data.createdAt.toMillis()+WAIT;return;}
      active=true;
      otherId=room.side===0?data.guest:data.host;
      const stamp=(data[field]??data.started).toMillis();
      if (data[field] && stamp!==own && lastBeat) clockOffset=stamp-Date.now();
      own=stamp;
      peer=(data[other]??data.started).toMillis();
      check();
    },()=>setNotice("通信状態を確認できません"));
    const timer=window.setInterval(check,1000);
    window.addEventListener("offline",check);
    window.addEventListener("online",check);
    return ()=>{
      alive=false;unsubscribe();window.clearInterval(timer);
      window.removeEventListener("offline",check);
      window.removeEventListener("online",check);
    };
  },[room,finished]);
  return {notice,lost,missing};
}
