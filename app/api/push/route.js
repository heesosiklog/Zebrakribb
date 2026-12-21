import { admin, sendPush } from '../../../lib/server';

// 로그인한 멤버가 알림을 만들면 그 사람들 휴대폰으로 푸시를 보내요.
export async function POST(req) {
  const db = admin();
  if (!db) return Response.json({ ok: false, reason: 'no service key' });
  const token = (req.headers.get('authorization') || '').replace('Bearer ', '');
  const { data: u } = await db.auth.getUser(token);
  if (!u || !u.user) return Response.json({ ok: false }, { status: 401 });
  const { data: me } = await db.from('profiles').select('removed').eq('id', u.user.id).maybeSingle();
  if (!me || me.removed) return Response.json({ ok: false }, { status: 403 });
  const { userIds = [], title, body, url } = await req.json();
  const n = await sendPush(db, userIds.slice(0, 200), { title: String(title || 'ZEBRAKRIBB').slice(0, 80), body: String(body || '').slice(0, 300), url: String(url || '/') });
  return Response.json({ ok: true, sent: n });
}
