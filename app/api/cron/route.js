import { admin, sendPush } from '../../../lib/server';
import { dayKind, slotsOf } from '../../../lib/room';
import { expand, overrideMap, rotation, presentersOf } from '../../../lib/lab';

// 정해진 시간에 보내는 알림
//  - job=morning : 오늘 내 당번, 내일 내 발표 (매일 아침)
//  - job=tick    : 먹이 주기 미완료(오전은 11시, 오후·주말은 19시 이후), 장비 예약 30분 전, 마감 전날 (10분마다 부르면 좋아요)
// 같은 알림은 하루에 한 번만 보내요.
const pad = (n) => String(n).padStart(2, '0');
const kst = () => { const t = new Date(Date.now() + 9 * 3600 * 1000); return { d: t.getUTCFullYear() + '-' + pad(t.getUTCMonth() + 1) + '-' + pad(t.getUTCDate()), h: t.getUTCHours(), m: t.getUTCMinutes(), dow: t.getUTCDay() }; };
const addDays = (s, n) => { const t = new Date(s + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
const prefOn = (m, k) => !k || !(m.prefs && m.prefs[k] === false);

async function send(db, members, pref, space, kind, text, link, today) {
  const targets = members.filter((m) => m && !m.removed && prefOn(m, pref));
  const fresh = [];
  for (const m of targets) {
    const { data } = await db.from('notifications').select('id').eq('user_id', m.id).eq('kind', kind).eq('text', text).gte('created_at', today + 'T00:00:00+09:00').limit(1);
    if (!data || !data.length) fresh.push(m);
  }
  if (!fresh.length) return 0;
  await db.from('notifications').insert(fresh.map((m) => ({ user_id: m.id, space, kind, text, link })));
  await sendPush(db, fresh.map((m) => m.id), { title: space === 'lab' ? 'Zebrafish Lab' : 'Zebrafish Room', body: text, url: link });
  return fresh.length;
}

export async function GET(req) {
  const secret = process.env.CRON_SECRET;
  const url = new URL(req.url);
  const auth = req.headers.get('authorization') || '';
  if (!secret || (auth !== 'Bearer ' + secret && url.searchParams.get('key') !== secret)) return Response.json({ ok: false }, { status: 401 });
  const db = admin(); if (!db) return Response.json({ ok: false, reason: 'no service key' });
  const job = url.searchParams.get('job') || 'tick';
  const now = kst(); const today = now.d;
  const { data: members } = await db.from('profiles').select('*').eq('removed', false);
  const byId = Object.fromEntries((members || []).map((m) => [m.id, m]));
  const { data: hols } = await db.from('holidays').select('*').gte('date', addDays(today, -4)).lte('date', addDays(today, 4));
  const kind = dayKind(today, Object.fromEntries((hols || []).map((h) => [h.date, h.name]))); // 신정·성탄절 같은 고정 공휴일도 포함
  const weekend = now.dow === 6 || now.dow === 0;
  const dutyKey = kind.key;
  const slots = slotsOf(kind);
  const label = { am: '오전 09:00', pm: '오후 17:00', we: weekend ? '주말' : '공휴일' };
  let n = 0;

  if (job === 'morning') {
    const { data: duty } = await db.from('duty').select('*').eq('date', dutyKey).in('slot', slots);
    for (const r of duty || []) if (r.user_id) n += await send(db, [byId[r.user_id]], 'duty', 'room', '내 당번', `오늘 먹이 주기 당번이에요 (${label[r.slot]})`, '/room', today);
    // 내일 내 발표
    const tmr = addDays(today, 1);
    const [{ data: ev }, { data: ov }, { data: cfg }] = await Promise.all([
      db.from('lab_events').select('*').eq('type', '미팅').lte('date', tmr), db.from('lab_event_overrides').select('*'), db.from('pgroup_configs').select('*')
    ]);
    const ovm = overrideMap(ov);
    for (const e of expand(ev || [], ovm, tmr, tmr)) {
      const rot = (e.data || {}).pmode === 'rotate' ? rotation((ev || []).find((x) => x.id === e.id), ovm, cfg || [], tmr) : null;
      const p = presentersOf(e, rot, cfg || []);
      for (const u of p.presenters || []) if (byId[u] && byId[u].lab_access) n += await send(db, [byId[u]], 'pres', 'lab', '내 발표', `내일 ${(e.data || {}).meetKind || '미팅'} 발표 차례예요 (${e.start_time || '시간 미정'})`, `/lab/schedule?date=${tmr}`, today);
    }
  }

  if (job === 'tick' || job === 'morning') {
    // 마감 전날: 일정에서 정한 시각(기본 09:00)이 지나면 한 번. 직접 고른 사람은 일정 알림을 꺼 두었어도 받아요.
    // 늦은 밤 시각은 자정을 넘겨 확인될 수 있어 오늘·내일 마감을 함께 보고, 한 시간 안에만 보내요.
    const { data: dl } = await db.from('lab_events').select('*').eq('type', '마감').gte('date', today).lte('date', addDays(today, 1));
    for (const e of dl || []) {
      const nt = (e.data || {}).notify; if (!nt || !nt.eve || nt.mode === 'none') continue;
      const [h, m] = (nt.eveAt || '09:00').split(':').map(Number);
      const eve = addDays(e.date, -1);
      const late = (today === eve ? 0 : 1440) + now.h * 60 + now.m - (h * 60 + m);
      if (late < 0 || late >= 60) continue;
      const pick = nt.mode === 'pick';
      const who = (members || []).filter((x) => x.lab_access && (!pick || (nt.to || []).includes(x.id)));
      n += await send(db, who, pick ? null : 'lab_event', 'lab', '마감 전날', `내일 마감이에요\n${e.title} (${e.date})`, `/lab/schedule?date=${e.date}&open=${encodeURIComponent(e.id + '@' + e.date)}`, eve);
    }
  }

  if (job === 'tick' || job === 'morning') {
    // 먹이 주기 미완료
    const due = slots.filter((s) => (s === 'am' && now.h >= 11) || (s !== 'am' && now.h >= 19));
    if (due.length) {
      const [{ data: duty }, { data: done }] = await Promise.all([db.from('duty').select('*').eq('date', dutyKey), db.from('feeding_done').select('*').eq('date', dutyKey)]);
      const admins = (members || []).filter((m) => m.is_admin);
      for (const s of due) {
        if ((done || []).some((x) => x.slot === s)) continue;
        const who = ((duty || []).find((x) => x.slot === s) || {}).user_id;
        if (kind.skip && !who) continue; // 담당자를 넣지 않은 공휴일은 알리지 않아요
        const text = `${label[s]} 먹이 주기가 아직 완료되지 않았어요${who && byId[who] ? ' (' + byId[who].name + ')' : ''}`;
        n += await send(db, [...(who ? [byId[who]] : []), ...admins.filter((a) => a.id !== who)], 'feeding_miss', 'room', '먹이 주기 미완료', text, '/room', today);
      }
    }
    // 장비 예약 30분 전
    const { data: eq } = await db.from('lab_events').select('*').eq('type', '장비 예약').eq('date', today);
    const nowMin = now.h * 60 + now.m;
    for (const e of eq || []) {
      if (!e.start_time) continue;
      const [h, m] = e.start_time.split(':').map(Number); const diff = h * 60 + m - nowMin;
      const u = byId[(e.data || {}).user];
      if (diff > 0 && diff <= 35 && u && u.lab_access) n += await send(db, [u], 'equip', 'lab', '장비 예약', `${e.start_time} ${(e.data || {}).equip} 예약이 곧 시작돼요`, `/lab/schedule?date=${today}&tab=equip`, today);
    }
  }
  return Response.json({ ok: true, job, sent: n });
}
