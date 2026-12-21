// Room 먹이 주기 당번 계산
import { addDays, dow, fixedHoliday, pad } from './date';

// 날짜가 평일 / 주말(토·일 묶음) / 공휴일 중 무엇인지. 주말은 토요일 날짜로 저장해요.
export function dayKind(d, hol) {
  const w = dow(d);
  if (w === 6) return { kind: 'we', key: d };
  if (w === 0) return { kind: 'we', key: addDays(d, -1) };
  if (hol[d] || fixedHoliday(d)) return { kind: 'hol', key: d, name: hol[d] || fixedHoliday(d) };
  return { kind: 'wd', key: d };
}
export const slotsOf = (k) => (k.kind === 'wd' ? ['am', 'pm'] : ['we']);
export const SLOT = { am: '오전', pm: '오후', we: '주말' };
export const SLOT_TIME = { am: '09:00', pm: '17:00', we: '10:00' };
export const slotLabel = (k, s) => (s === 'we' ? (k.kind === 'hol' ? '공휴일' : '주말') : SLOT[s]);

// 달력 칸 (월요일 시작, 토·일은 한 칸)
export function dutyMonth(y, m, hol) {
  const n = new Date(y, m + 1, 0).getDate();
  const ymS = y + '-' + pad(m + 1);
  const cells = [];
  const first = new Date(y, m, 1, 12);
  const lead = Math.min((first.getDay() + 6) % 7, 5); // 일요일 시작이면 토·일 칸(5)
  for (let i = 0; i < lead; i++) cells.push(null);
  for (let dd = 1; dd <= n; dd++) {
    const d = ymS + '-' + pad(dd);
    const w = dow(d);
    if (w === 0 && dd > 1) continue; // 일요일은 토요일 칸에 합침
    const k = dayKind(d, hol);
    const label = w === 6 ? (dd + (dd < n ? '–' + (dd + 1) : '')) : w === 0 ? '–' + dd : String(dd);
    cells.push({ d, k, label, end: w === 6 && dd < n ? ymS + '-' + pad(dd + 1) : d });
  }
  while (cells.length % 6) cells.push(null);
  return cells;
}

// 빈 날짜를 순서대로 채우기: 당번 제외(기간 안)인 사람은 건너뛰어요
export function autoFill(cells, duty, members, startIdx = 0) {
  const out = {}; let i = startIdx;
  const active = (d) => members.filter((m) => !m.removed && !(m.no_duty && (!m.no_duty_until || d <= m.no_duty_until)));
  cells.filter(Boolean).forEach((c) => {
    slotsOf(c.k).forEach((s) => {
      const key = c.k.key + '|' + s;
      if (duty[key]) return;
      const L = active(c.d); if (!L.length) return;
      out[key] = L[i % L.length].id; i++;
    });
  });
  return out;
}

// 공지 날짜 표시
export const noticeWhen = (n) => n.kind === '안내' ? (n.date ? n.date + '부터' : '') : n.kind === '요청' ? (n.date ? n.date + '까지' : '') : (n.date || '') + (n.start_time ? ' ' + n.start_time + (n.end_time ? '–' + n.end_time : '') : '');

// 계통 교배 정보
export const crossText = (l, nameOf, lines) => {
  if (l.cross_type === 'Incross') return `Incross ♀${(l.cross_info || {}).f || 0} · ♂${(l.cross_info || {}).m || 0}`;
  if (l.cross_type === 'Outcross') { const c = l.cross_info || {}; const nm = (id) => { const x = (lines || []).find((y) => y.id === id); return x ? `#${x.tag} ${x.name}` : '?'; }; return `Outcross ♀${nm(c.f)} × ♂${nm(c.m)}`; }
  return '';
};

