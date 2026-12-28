'use client';
import { supabase } from './supabase';

// 알림 종류 (내 정보에서 켜고 끔)
export const PREFS = {
  room: [
    ['duty', '내 당번', '당번인 날 아침에 알려 줘요'],
    ['feeding_miss', '먹이 주기 미완료', '내 당번인데 시간이 지나도 완료가 안 되어 있으면 알려 줘요'],
    ['swap', '교대 요청', '나에게 온 교대 요청'],
    ['issue', '새 문제 신고', '누수·장비 고장·수질 신고'],
    ['room_notice', '새 공지사항', 'Room 공지']
  ],
  lab: [
    ['lab_notice', 'Lab 새 공지사항', '일정 변경·안내·요청'],
    ['lab_event', '일정 변경', '일정이 추가·수정·삭제될 때'],
    ['equip', '내 장비 예약 30분 전', ''],
    ['pres', '내 발표 차례 전날', ''],
    ['stock', '재고 부족', '부족한 품목이 생기면']
  ]
};
export const prefOn = (m, key) => !(m.prefs && m.prefs[key] === false);

// members: 받을 사람 목록(profiles), pref: 알림 종류
export async function notify({ members, pref, space = 'room', kind = '', text, link = '/', meId }) {
  const targets = members.filter((m) => m.id !== meId && !m.removed && (!pref || prefOn(m, pref)) && (space !== 'lab' || m.lab_access));
  if (!targets.length) return;
  const rows = targets.map((m) => ({ user_id: m.id, space, kind, text, link }));
  const { error } = await supabase.from('notifications').insert(rows);
  if (error) return;
  try {
    const { data } = await supabase.auth.getSession();
    await fetch('/api/push', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + (data.session ? data.session.access_token : '') },
      body: JSON.stringify({ userIds: targets.map((m) => m.id), title: space === 'lab' ? 'Zebrafish Lab' : 'Zebrafish Room', body: text, url: link })
    });
  } catch (e) { /* 푸시가 안 돼도 알림 목록에는 남아요 */ }
}
