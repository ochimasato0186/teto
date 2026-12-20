import { initializeApp, getApps } from "firebase/app";
import { getAuth, signInAnonymously } from "firebase/auth";
import { getFirestore, doc, runTransaction, serverTimestamp, onSnapshot } from "firebase/firestore";

export async function enter(code: string, create: boolean) {
  const config = {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  };
  if (!config.apiKey || !config.projectId || !config.appId)
    throw Error(".env.local を設定して開発サーバーを再起動してください");
  const app = getApps().find(a => a.name === "battle") ?? initializeApp(config, "battle");
  const auth = getAuth(app);
  await auth.authStateReady();
  const uid = (auth.currentUser ?? (await signInAnonymously(auth)).user).uid;
  const db = getFirestore(app);
  for (let n = 0; n < 8; n++) {
    const id = create ? String(100000 + crypto.getRandomValues(new Uint32Array(1))[0] % 900000) : code;
    const ref = doc(db, "rooms", id);
    const ok = await runTransaction(db, async tx => {
      const snap = await tx.get(ref);
      if (create) {
        if (snap.exists()) return false;
        tx.set(ref, {host: uid, guest: null, createdAt: serverTimestamp()});
      } else {
        const data = snap.data();
        if (!data) throw Error("部屋が見つかりません");
        if (data.host === uid) throw Error("別の端末か別のブラウザから参加してください");
        if (data.guest && data.guest !== uid) throw Error("満員です");
        if (!data.guest) tx.update(ref, {guest: uid});
      }
      return true;
    });
    if (ok) return {id, watch: (update: (ready: boolean) => void, fail: (e: Error) => void) =>
      onSnapshot(ref, s => update(!!s.data()?.guest), fail)};
  }
  throw Error("もう一度作成してください");
}
