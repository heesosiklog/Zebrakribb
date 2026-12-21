// 서버(API)에서만 쓰는 도구
import { createClient } from '@supabase/supabase-js';
import * as webpush from 'web-push';

export function admin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

let vapidSet = false;
export function pushReady() {
  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY; const priv = process.env.VAPID_PRIVATE_KEY;
  if (!pub || !priv) return false;
  if (!vapidSet) { webpush.setVapidDetails(process.env.VAPID_SUBJECT || 'mailto:admin@example.com', pub, priv); vapidSet = true; }
  return true;
}

export async function sendPush(db, userIds, payload) {
  if (!pushReady() || !userIds.length) return 0;
  const { data: subs } = await db.from('push_subs').select('*').in('user_id', userIds);
  let n = 0;
  for (const s of subs || []) {
    try { await webpush.sendNotification(s.sub, JSON.stringify(payload)); n++; }
    catch (e) { if (e.statusCode === 404 || e.statusCode === 410) await db.from('push_subs').delete().eq('endpoint', s.endpoint); }
  }
  return n;
}
