// Lab 일정 계산: 반복 일정 펼치기, 발표 그룹 순서 (화면과 서버 알림이 같이 써요)
import { addDays, addMonths, diffDays, parse, iso } from './date';

export const REPEATS = [['none', '안 함'], ['weekly', '매주'], ['biweekly', '격주'], ['monthly', '매월']];
export const repeatLabel = (r) => (REPEATS.find((x) => x[0] === r) || ['', ''])[1];

// 한 반복 일정의 날짜들 (from~to 사이)
export function seriesDates(ev, from, to) {
  const out = [];
  if (!ev.repeat || ev.repeat === 'none') { if (ev.date >= from && ev.date <= to) out.push(ev.date); return out; }
  const end = ev.repeat_until && ev.repeat_until < to ? ev.repeat_until : to;
  for (let i = 0; i < 2000; i++) {
    const d = ev.repeat === 'monthly' ? addMonths(ev.date, i) : addDays(ev.date, (ev.repeat === 'biweekly' ? 14 : 7) * i);
    if (d > end) break;
    if (d >= from) out.push(d);
  }
  return out;
}

// 여러 날 일정(학회): 종료일은 data.end_date, 하루 일정이면 시작일과 같아요
export const SPAN_TYPES = ['학회'];
export const endOf = (e) => { const x = (e.data || {}).end_date; return SPAN_TYPES.includes(e.type) && x && x > e.date ? x : e.date; };
export const isSpan = (e) => endOf(e) > e.date;
export const spanDays = (e) => diffDays(e.date, endOf(e)) + 1;

// 날짜별 일정 목록 (여러 날 일정은 기간의 모든 날에 들어가요)
export function groupByDay(list, from, to) {
  const m = {};
  list.forEach((e) => { const last = endOf(e) < to ? endOf(e) : to; for (let d = e.date > from ? e.date : from; d <= last; d = addDays(d, 1)) (m[d] = m[d] || []).push(e); });
  return m;
}
// 여러 날 일정이 달력에서 같은 줄로 이어지도록 줄 번호 배정: { [key]: 0, 1, ... }
export function spanLanes(list) {
  const ends = []; const lane = {};
  list.filter(isSpan).forEach((e) => { let i = ends.findIndex((x) => x < e.date); if (i < 0) i = ends.length; ends[i] = endOf(e); lane[e.key] = i; });
  return lane;
}
// 달력 한 칸에서 막대의 모양: 시작·끝 여부, 이 줄(월~일)에서 앞으로 이어지는 칸 수
export function barPart(e, d, from, to) {
  const wd = (parse(d).getDay() + 6) % 7; const last = endOf(e) < to ? endOf(e) : to;
  return { first: d === e.date, last: d === endOf(e), label: d === e.date || wd === 0 || d === from, cells: Math.min(7 - wd, diffDays(d, last) + 1) };
}

export const ovKey = (id, d) => id + '@' + d;
export function overrideMap(rows) { const m = {}; (rows || []).forEach((o) => { m[ovKey(o.event_id, o.date)] = o; }); return m; }

// from~to 사이에 실제로 열리는 일정들 (반복은 날짜마다 하나씩)
export function expand(events, ovMap, from, to) {
  const out = [];
  events.forEach((ev) => {
    const len = diffDays(ev.date, endOf(ev));
    seriesDates(ev, addDays(from, -len), to).forEach((d) => {
      const o = ovMap[ovKey(ev.id, d)];
      if (o && o.deleted) return;
      const data = Object.assign({}, ev.data || {}, (o && o.data) || {});
      if (len && !((o && o.data) || {}).end_date) data.end_date = addDays(d, len); // 반복이면 기간도 같이 옮겨요
      const merged = Object.assign({}, ev, (o && o.data && o.data.__top) || {}, { data, date: d, seriesDate: ev.date, key: ovKey(ev.id, d), override: o || null, recurring: ev.repeat && ev.repeat !== 'none' });
      if (endOf(merged) >= from) out.push(merged);
    });
  });
  return out.sort((a, b) => (a.date + (a.start_time || '')).localeCompare(b.date + (b.start_time || '')));
}

// 발표 그룹 구성 (적용 시작일 기준)
export function groupsAt(configs, d) {
  let g = [];
  (configs || []).slice().sort((a, b) => a.from_date.localeCompare(b.from_date)).forEach((c) => { if (c.from_date <= d) g = c.groups || []; });
  return g.slice().sort((a, b) => a.name.localeCompare(b.name));
}
export const groupOf = (configs, d, uid) => (groupsAt(configs, d).find((g) => (g.members || []).includes(uid)) || {}).name || '';

// 다음에 쓸 그룹 이름 (비어 있는 앞 글자부터: A조, B조 ...)
export function nextGroupName(names) {
  for (let i = 0; i < 26; i++) { const n = String.fromCharCode(65 + i) + '조'; if (!names.includes(n)) return n; }
  return '새 조';
}

// 랩미팅 등 "그룹 순서대로" 반복 미팅의 날짜별 발표 그룹·발표자
// 반환: { [date]: { group, presenters:[uid], counts:{uid:n}, skipped, carryFrom, notes:[] } }
export function rotation(ev, ovMap, configs, upto) {
  const res = {};
  if (!ev || (ev.data || {}).pmode !== 'rotate') return res;
  const dates = seriesDates(ev, ev.date, upto);
  let prev = null; let pendingSkip = null;
  const pendAdd = {}; const pendRep = {};
  for (const d of dates) {
    const o = ovMap[ovKey(ev.id, d)];
    if (o && (o.deleted || o.no_pres)) { res[d] = { skipped: true, deleted: !!(o && o.deleted), presenters: [], counts: {}, notes: [] }; if (!pendingSkip) pendingSkip = d; continue; }
    const AG = groupsAt(configs, d).filter((g) => (g.members || []).length);
    if (!AG.length) { res[d] = { group: '', presenters: [], counts: {}, notes: ['발표 그룹이 없어요'] }; continue; }
    let g;
    if (prev === null) g = AG.find((x) => x.name === (ev.data || {}).startGroup) || AG[0];
    else g = AG.find((x) => x.name > prev) || AG[0];
    let pres = (g.members || []).slice();
    const counts = {}; const notes = [];
    (pendRep[g.name] || []).forEach((r) => { if (pres.includes(r.from)) { pres = pres.map((x) => (x === r.from ? r.to : x)); notes.push({ kind: 'trade', from: r.from, to: r.to, at: r.at }); } });
    pendRep[g.name] = [];
    (pendAdd[g.name] || []).forEach((r) => { if (pres.includes(r.who)) counts[r.who] = (counts[r.who] || 1) + 1; else pres.push(r.who); notes.push({ kind: 'defer', who: r.who, at: r.at }); });
    pendAdd[g.name] = [];
    const sw = o && o.swap;
    if (sw) {
      pres = pres.filter((x) => !(sw.out || []).includes(x));
      (sw.in || []).forEach((x) => { if (!pres.includes(x)) pres.push(x); });
      if (sw.mode === 'trade' && (sw.out || []).length === 1 && (sw.in || []).length === 1) {
        const other = AG.find((x) => (x.members || []).includes(sw.in[0]));
        if (other && other.name !== g.name) (pendRep[other.name] = pendRep[other.name] || []).push({ from: sw.in[0], to: sw.out[0], at: d });
      }
      if (sw.mode === 'defer') (sw.out || []).forEach((x) => (pendAdd[g.name] = pendAdd[g.name] || []).push({ who: x, at: d }));
    }
    res[d] = { group: g.name, presenters: pres, counts, carryFrom: pendingSkip, notes, swap: sw || null };
    pendingSkip = null; prev = g.name;
  }
  return res;
}

// 한 일정의 발표자 (그룹 순서 / 고정 그룹 / 직접 선택)
export function presentersOf(ev, rot, configs) {
  const dt = ev.data || {};
  if (dt.pmode === 'rotate') { const r = rot && rot[ev.date]; return r ? r : { presenters: [], counts: {}, notes: [] }; }
  if (dt.pmode === 'group') { const g = groupsAt(configs, ev.date).find((x) => x.name === dt.group); let p = g ? (g.members || []).slice() : []; const sw = ev.override && ev.override.swap; if (sw) { p = p.filter((x) => !(sw.out || []).includes(x)); (sw.in || []).forEach((x) => { if (!p.includes(x)) p.push(x); }); } return { group: dt.group, presenters: p, counts: {}, notes: [], swap: sw }; }
  return { presenters: dt.presenters || [], counts: {}, notes: [] };
}

// 장비 예약: 끝 시간이 시작보다 빠르면 다음 날까지
export const hmNum = (s, dflt) => { if (!s) return dflt; const [h, m] = s.split(':').map(Number); return h + (m || 0) / 60; };
export function overnight(ev) { return !!(!isSpan(ev) && ev.start_time && ev.end_time && hmNum(ev.end_time, 24) <= hmNum(ev.start_time, 0)); }
// 같은 장비·시간이 겹치는 예약
export function equipClash(list, form, ignoreKey) {
  const seg = (e) => { const a = hmNum(e.start_time, 0); let b = hmNum(e.end_time, 24); const s = parse(e.date).getTime() / 3600000; if (overnight(e)) b += 24; if (!e.start_time) b = 24; return [s + a, s + b]; };
  const [a1, b1] = seg(form);
  return list.filter((e) => e.type === '장비 예약' && e.key !== ignoreKey && (e.data || {}).equip === (form.data || {}).equip).find((e) => { const [a2, b2] = seg(e); return a1 < b2 && a2 < b1; });
}

export const todayIso = () => iso(new Date());
