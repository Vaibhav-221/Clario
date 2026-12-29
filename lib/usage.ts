import "server-only";

import { getAdminFirestore } from "@/lib/firebase/admin";

const DAILY_AI_LIMIT = 40;

export async function consumeAiCredit(uid: string): Promise<boolean> {
  const db = getAdminFirestore();
  const ref = db.collection("usage").doc(`${uid}_${new Date().toISOString().slice(0, 10)}`);
  return db.runTransaction(async (transaction) => {
    const used: number = (await transaction.get(ref)).data()?.count ?? 0;
    if (used >= DAILY_AI_LIMIT) return false;
    transaction.set(ref, { count: used + 1 });
    return true;
  });
}
