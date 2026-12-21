import { randomInt } from 'crypto';
import { admin } from '../../../lib/server';

// 관리자가 멤버 비밀번호를 임시 비밀번호로 초기화
export async function POST(req) {
  const db = admin(); if (!db) return Response.json({ ok: false, reason: '서버 설정이 아직 안 됐어요' }, { status: 500 });
  const token = (req.headers.get('authorization') || '').replace(/^Bearer /, '');
  const { data: who } = await db.auth.getUser(token);
  if (!who || !who.user) return Response.json({ ok: false, reason: '다시 로그인해 주세요' }, { status: 401 });
  const { data: me } = await db.from('profiles').select('is_admin, removed').eq('id', who.user.id).single();
  if (!me || !me.is_admin || me.removed) return Response.json({ ok: false, reason: '관리자만 할 수 있어요' }, { status: 403 });
  const { userId } = await req.json().catch(() => ({}));
  if (!userId) return Response.json({ ok: false, reason: '멤버를 골라 주세요' }, { status: 400 });
  const { data: target } = await db.from('profiles').select('id, removed').eq('id', userId).single();
  if (!target || target.removed) return Response.json({ ok: false, reason: '없는 멤버예요' }, { status: 404 });
  const temp = String(randomInt(0, 1000000)).padStart(6, '0');
  const { data: cur } = await db.auth.admin.getUserById(userId);
  const meta = { ...((cur && cur.user && cur.user.user_metadata) || {}), must_change_pw: true };
  const { error } = await db.auth.admin.updateUserById(userId, { password: temp, user_metadata: meta });
  if (error) return Response.json({ ok: false, reason: error.message }, { status: 500 });
  return Response.json({ ok: true, temp });
}
