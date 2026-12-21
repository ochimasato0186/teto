import {collection,deleteDoc,getDocsFromServer,limit,query,updateDoc,where,writeBatch} from "firebase/firestore";
import type {Firestore, DocumentData} from "firebase/firestore";

export const WAIT = 600_000;
export function stale(data:DocumentData, now:number){
  if(data.version!==3) return false;
  if(data.retired) return true;
  if(!data.guest) return now-data.createdAt.toMillis()>=WAIT;
  const last=Math.max((data.hostAt??data.started).toMillis(),(data.guestAt??data.started).toMillis());
  return now-last>=WAIT;
}

// The rules independently enforce inactivity using request.time.
// Lock a finished room before deleting children. A later run resumes interrupted cleanup.
export async function cleanup(db:Firestore, uid:string){
  for(const field of ["host","guest"]){
    const rooms=await getDocsFromServer(query(collection(db,"rooms"),where(field,"==",uid),limit(50)));
    for(const snap of rooms.docs){
      const r=snap.data();
      if(!stale(r,Date.now())) continue;
      try {
        if(r.guest){
          if(!r.retired) await updateDoc(snap.ref,{retired:true});
          for(;;){
            const children=await getDocsFromServer(query(collection(snap.ref,"events"),limit(100)));
            if(children.empty) break;
            const batch=writeBatch(db);
            children.forEach(child=>batch.delete(child.ref));
            await batch.commit();
          }
        }
        await deleteDoc(snap.ref);
      } catch(e){console.warn("Room cleanup deferred",e);}
    }
  }
}

export function connection(now:number, own:number, peer:number, online:boolean){
  if(!online || now-own>=30000) return "offline";
  if(now-peer>=60000) return "timeout";
  if(now-peer>=30000) return "waiting";
  return "ok";
}
