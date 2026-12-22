// Room 먹이 주기 당번 계산
import { addDays, diffDays, dow, fixedHoliday, mondayOf, pad } from './date';

// 공휴일 하루가 주말에 붙어 딱 3일 연휴가 되는지 (예: 금 1/1 + 토·일 1/2–3).
// 이런 공휴일은 당번을 편성하지 않아요. 4일 이상 이어지는 연휴의 공휴일은 그대로 1명씩 편성해요.
function longWeekend(d, hol) {
  const off = (x) => dow(x) === 0 || dow(x) === 6 || !!(hol[x] || fixedHoliday(x));
  let a = d; let b = d;
  while (off(addDays(a, -1)) && diffDays(a, d) < 4) a = addDays(a, -1);
  while (off(addDays(b, 1)) && diffDays(d, b) < 4) b = addDays(b, 1);
  return diffDays(a, b) === 2 && (dow(a) === 6 || dow(b) === 0);
}

// 날짜가 평일 / 주말(토·일 묶음) / 공휴일 중 무엇인지. 주말은 토요일 날짜로 저장해요.
export function dayKind(d, hol) {
  const w = dow(d);
  if (w === 6) return { kind: 'we', key: d };
  if (w === 0) return { kind: 'we', key: addDays(d, -1) };
  if (hol[d] || fixedHoliday(d)) return { kind: 'hol', key: d, name: hol[d] || fixedHoliday(d), skip: longWeekend(d, hol) };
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

// 같은 주(월~금 + 이어지는 토·일)에 주말 당번과 평일·공휴일 당번이 겹치는지.
// key·slot에 uid를 넣을 때 겹치면 상대 날짜(YYYY-MM-DD), 아니면 null
export function weekClash(duty, hol, uid, key, slot) {
  const mon = mondayOf(key); const sat = addDays(mon, 5);
  if (key !== sat) return duty[sat + '|we'] === uid ? sat : null;
  for (let i = 0; i < 5; i++) {
    const d = addDays(mon, i);
    if (slotsOf(dayKind(d, hol)).some((s) => duty[d + '|' + s] === uid)) return d;
  }
  return null;
}

// 빈 날짜를 순서대로 채우기
//  - 주말 당번을 먼저 정하고, 그 사람은 같은 주 월~금에서 빼요 (이미 평일 당번인 사람은 그 주 주말에서 빼요)
//  - 달이 주중에 끝나면 이어지는 다음 달 첫 주말까지 함께 정해요
//  - 주말에 붙은 공휴일(3일 연휴)은 편성하지 않아요
//  - 당번 제외(기간 안)인 사람은 건너뛰고, 당번이 적은 사람부터 넣어요
// 반환: add = 채운 칸, blocked = 넣을 사람이 없어 비워 둔 칸, extra = 함께 정한 다음 달 주말 칸
export function autoFill(cells, duty, hol, members) {
  const add = {}; const blocked = []; const all = { ...duty };
  const people = members.filter((m) => !m.removed);
  const active = (d) => people.filter((m) => !(m.no_duty && (!m.no_duty_until || d <= m.no_duty_until)));
  const list = []; // { d, key, s }
  cells.filter(Boolean).forEach((c) => { if (!c.k.skip) slotsOf(c.k).forEach((s) => list.push({ d: c.d, key: c.k.key, s })); });
  const real = cells.filter(Boolean); const lastCell = real[real.length - 1];
  let extra = null;
  if (lastCell && dow(lastCell.d) >= 1 && dow(lastCell.d) <= 5) {
    const sat = addDays(mondayOf(lastCell.d), 5);
    list.push({ d: sat, key: sat, s: 'we' });
    if (!all[sat + '|we']) extra = sat + '|we';
  }
  // 몫(당번을 설 수 있는 칸만큼 나눠 가짐) - 맡은 수 = 남은 몫. 중간에 들어온 사람에게 몰리지 않게 해요.
  const left = {}; people.forEach((m) => { left[m.id] = 0; });
  list.forEach((x) => {
    const L = active(x.d); L.forEach((m) => { left[m.id] += 1 / L.length; });
    const w = all[x.key + '|' + x.s]; if (w in left) left[w] -= 1;
  });
  // 지난 5주 동안 평균보다 적게(많이) 맡은 만큼 조금 반영 (최대 ±2번)
  const start = list.length ? list[0].key : null; const past = {};
  if (start) Object.entries(duty).forEach(([k, w]) => { const n = diffDays(k.slice(0, 10), start); if (w in left && n > 0 && n <= 35) past[w] = (past[w] || 0) + 1; });
  const ids = Object.keys(past); const avg = ids.length ? ids.reduce((t, id) => t + past[id], 0) / ids.length : 0;
  ids.forEach((id) => { left[id] += Math.max(-2, Math.min(2, avg - past[id])); });
  // 가장 가까운 자기 당번까지의 날 수
  const gap = (id, d, weekendOnly) => {
    let g = 999;
    Object.entries(all).forEach(([k, w]) => { if (w !== id) return; const [kd, ks] = k.split('|'); if (weekendOnly && !(ks === 'we' && dow(kd) === 6)) return; g = Math.min(g, Math.abs(diffDays(kd, d))); });
    return g;
  };
  const put = (x, rank) => {
    const k = x.key + '|' + x.s; if (all[k]) return;
    const L = active(x.d).filter((m) => !weekClash(all, hol, m.id, x.key, x.s));
    if (!L.length) { blocked.push(k); return; }
    const best = L.map((m, i) => ({ m, r: [...rank(m, x), -i] })).sort((a, b) => { for (let i = 0; i < a.r.length; i++) if (Math.abs(a.r[i] - b.r[i]) > 1e-6) return b.r[i] - a.r[i]; return 0; })[0].m;
    all[k] = best.id; add[k] = best.id; left[best.id] -= 1;
  };
  const isWe = (x) => x.s === 'we' && dow(x.key) === 6;
  list.filter(isWe).forEach((x) => put(x, (m) => [gap(m.id, x.key, true), left[m.id]]));
  list.filter((x) => !isWe(x)).forEach((x) => put(x, (m) => { const g = gap(m.id, x.key); return [Math.min(g, 2), left[m.id], g]; }));
  return { add, blocked, extra: extra && add[extra] ? extra : null };
}

// 공지 날짜 표시
export const noticeWhen = (n) => n.kind === '안내' ? (n.date ? n.date + '부터' : '') : n.kind === '요청' ? (n.date ? n.date + '까지' : '') : (n.date || '') + (n.start_time ? ' ' + n.start_time + (n.end_time ? '–' + n.end_time : '') : '');

// 계통 교배 정보
export const crossText = (l, nameOf, lines) => {
  if (l.cross_type === 'Incross') return `Incross ♀${(l.cross_info || {}).f || 0} · ♂${(l.cross_info || {}).m || 0}`;
  if (l.cross_type === 'Outcross') { const c = l.cross_info || {}; const nm = (id) => { const x = (lines || []).find((y) => y.id === id); return x ? `#${x.tag} ${x.name}` : '?'; }; return `Outcross ♀${nm(c.f)} × ♂${nm(c.m)}`; }
  return '';
};

