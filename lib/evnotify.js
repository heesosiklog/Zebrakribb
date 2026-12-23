'use client';
import { supabase } from './supabase';
import { notify } from './notify';

// 일정 알림 받을 사람. 일정의 data.notify 에 저장해요: { mode: none|all|pick, to: [uid], eve: 마감 전날 알림, eveAt: 'HH:MM', thread }
// 한마디는 받는 사람과 작성자만 볼 수 있게 lab_event_msgs 에 따로 저장해요.
export const NOTIFY_MODES = [{ v: 'none', l: '안 보냄' }, { v: 'all', l: 'Lab 전체' }, { v: 'pick', l: '멤버 선택' }];
export const EVE_AT = '09:00'; // 마감 전날 알림 기본 시각
export const defaultMode = (type, saved, isEdit) => (saved && saved.mode ? saved.mode : isEdit || type === '마감' ? 'all' : 'none');

// 일정에 이미 들어 있는 사람 (발표자·참석자·장비 사용자)
export function peopleOf(type, data, groups, meId) {
  let u = [];
  if (type === '미팅') u = data.pmode === 'direct' ? data.presenters || [] : data.pmode === 'group' ? (groups.find((g) => g.name === data.group) || {}).members || [] : [];
  else if (type === '학회') u = [...(data.presenters || []), ...(data.attendees || [])];
  else if (type === '기타') u = data.attendees || [];
  else if (type === '장비 예약') u = data.user ? [data.user] : [];
  return [...new Set(u)].filter((x) => x !== meId);
}

export const newThread = () => {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => Math.floor(Math.random() * 16).toString(16));
};

export async function loadMsgs(thread) {
  if (!thread) return [];
  const { data } = await supabase.from('lab_event_msgs').select('*').eq('thread', thread).order('created_at', { ascending: false });
  return data || [];
}

// 받는 사람에게 보내기. 직접 고른 사람은 일정 알림을 꺼 두었어도 받아요.
// before: 수정 전에 받던 사람 (새로 추가된 사람에게는 "일정을 보냈어요"로)
export async function sendEvent({ me, labMembers, n, before, label, when, changed, memo, link }) {
  if (!n || n.mode === 'none') return '';
  const pick = n.mode === 'pick';
  const targets = (pick ? labMembers.filter((m) => (n.to || []).includes(m.id)) : labMembers).filter((m) => m.id !== me.id);
  let warn = '';
  if (memo) {
    const { error } = await supabase.from('lab_event_msgs').insert({ thread: n.thread, body: memo, recipients: targets.map((m) => m.id) });
    if (error) warn = '일정은 저장했지만 한마디는 저장하지 못했어요';
  }
  const tail = memo ? '\n' + memo : '';
  const isNew = (m) => !changed || (pick && !(before && (before.mode === 'all' || (before.mode === 'pick' && (before.to || []).includes(m.id)))));
  const base = { pref: pick ? null : 'lab_event', space: 'lab', kind: pick ? '나에게 온 일정' : '일정', link, meId: me.id };
  await notify({ ...base, members: targets.filter(isNew), text: (pick ? `${me.name}님이 일정을 보냈어요\n${label} (${when})` : `일정 추가: ${label} (${when})`) + tail });
  await notify({ ...base, members: targets.filter((m) => !isNew(m)), text: (changed && changed.length ? `${label} 변경\n${changed.join('\n')}` : `${label} (${when})`) + tail });
  return warn;
}
