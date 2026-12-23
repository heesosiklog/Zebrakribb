'use client';
import { supabase } from './supabase';
import { expand, seriesDates } from './lab';
import { addDays, diffDays, today } from './date';

export const agendaHref = (occ) => `/lab/agenda?e=${occ.id}&d=${occ.date}`;

// 앞뒤 미팅: 같은 반복 일정을 먼저 보고, 없으면 같은 분류(랩미팅·과제미팅)의 미팅
const same = (list, occ) => {
  const m = list.filter((e) => e.type === '미팅');
  const own = m.filter((e) => e.id === occ.id);
  const kind = (occ.data || {}).meetKind;
  return own.length || kind === '개인미팅' ? own : m.filter((e) => (e.data || {}).meetKind === kind);
};
export const nextMeeting = (lab, occ, from) => same(expand(lab.events, lab.ovm, from || addDays(occ.date, 1), addDays(occ.date, 200)), occ).find((e) => e.key !== occ.key) || null;
export const prevMeeting = (lab, occ) => same(expand(lab.events, lab.ovm, addDays(occ.date, -200), addDays(occ.date, -1)), occ).pop() || null;
// 안건을 넘길 미팅 (지난 미팅에서 넘길 때는 오늘 이후로)
export const carryTarget = (lab, occ) => { const n = addDays(occ.date, 1); return nextMeeting(lab, occ, n > today() ? n : today()); };

export async function loadAgenda(id, date) {
  const { data, error } = await supabase.from('lab_agenda').select('*').eq('event_id', id).eq('date', date).order('created_at');
  if (error) throw error;
  return data || [];
}

// 이 날 미팅만 취소할 때: 끝나지 않은 안건을 다음 미팅으로
export async function carryOpen(lab, occ) {
  const t = carryTarget(lab, occ); if (!t) return;
  await supabase.from('lab_agenda').update({ event_id: t.id, date: t.date, from_date: occ.date }).eq('event_id', occ.id).eq('date', occ.date).eq('done', false);
}

// 미팅 날짜·반복이 바뀌면 안건도 따라가요. all = 이 날 이후 안건 전부
export async function moveAgenda(occ, ev, all) {
  let q = supabase.from('lab_agenda').select('id,date').eq('event_id', occ.id);
  q = all ? q.gte('date', occ.date) : q.eq('date', occ.date);
  const { data } = await q; if (!data || !data.length) return;
  const gap = diffDays(occ.date, ev.date); const to = {};
  data.forEach((a) => {
    const want = addDays(a.date, gap);
    const ds = seriesDates(ev, ev.date, addDays(want, 40));
    const d = ds.find((x) => x >= want) || ds[ds.length - 1] || ev.date;
    if (d !== a.date || ev.id !== occ.id) (to[d] = to[d] || []).push(a.id);
  });
  for (const d of Object.keys(to)) await supabase.from('lab_agenda').update({ event_id: ev.id, date: d }).in('id', to[d]);
}
