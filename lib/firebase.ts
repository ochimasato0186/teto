import { cleanup, WAIT } from "./presence";
import { initializeApp, getApps } from "firebase/app";
import { getAuth, signInAnonymously } from "firebase/auth";
import {
  getFirestore, doc, runTransaction, serverTimestamp, getDocFromServer, updateDoc
} from "firebase/firestore";

export async function enter(code: string, create: boolean, skill=0) {
  const config = {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  };
  let stage = "設定";
  try {
    if (!config.apiKey || !config.projectId || !config.appId)
      throw Error("Firebaseの環境変数を確認してください");
    const app = getApps().find(a => a.name === "battle") ?? initializeApp(config, "battle");
    stage = "認証";
    const auth = getAuth(app);
    await auth.authStateReady();
    const user = auth.currentUser ?? (await signInAnonymously(auth)).user;
    await user.getIdToken(true);
    const uid = user.uid;
    const db = getFirestore(app);
    void cleanup(db,uid).catch(e=>console.warn("Room cleanup skipped",e));
    if (!create) {
      stage = "部屋の読取";
      if (!/^[0-9]{6}$/.test(code)) throw Error("合言葉は数字6桁です");
      const ref = doc(db,"rooms",code);
      const data = (await getDocFromServer(ref)).data();
      if (!data) throw Error("部屋が見つかりません");
      if (data.version!==3 || data.retired || data.disconnected || Date.now()-data.createdAt.toMillis()>=WAIT) throw Error("期限切れです。新しいルームを作成してください");
      if (data.host === uid) throw Error("作成者と同じアカウントです");
      if (data.guest !== null) throw Error("この部屋は満員です");
      if(Boolean(data.hostSkill)!==Boolean(skill)) throw Error(data.hostSkill?"スキルを1つ選んで参加してください":"通常ルールを選んで参加してください");
      stage = "参加登録";
      // The deployed rule checks guest == null atomically on the server.
      try {
        await updateDoc(ref,{guest:uid, guestSkill:skill, started:serverTimestamp()});
      } catch (e) {
        const latest = await getDocFromServer(ref).catch(()=>null);
        if (latest?.data()?.guest && latest.data()?.guest !== uid)
          throw Error("別の人が先に参加しました");
        throw e;
      }
      return {id:code,ref,uid,side:1};
    }
    stage = "部屋作成";
    for (let n=0;n<8;n++) {
      const id=String(100000+crypto.getRandomValues(new Uint32Array(1))[0]%900000);
      const ref=doc(db,"rooms",id);
      const ok=await runTransaction(db,async tx=>{
        if ((await tx.get(ref)).exists()) return false;
        tx.set(ref,{version:3,hostSkill:skill,host:uid,guest:null,createdAt:serverTimestamp()});
        return true;
      });
      if (ok) return {id,ref,uid,side:0};
    }
    throw Error("もう一度作成してください");
  } catch(e) {
    const detail = e instanceof Error ? e.message : "接続失敗";
    throw Error("[R2 / "+stage+" / "+(config.projectId || "未設定")+"] "+detail);
  }
}
