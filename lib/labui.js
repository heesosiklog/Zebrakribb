'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from './supabase';
import { useAuth } from './auth';
import { notify } from './notify';
import { Field, Input, Area, Chips, Btn, Card, SwitchRow, Sheet, Tag, Info, MemberChips, Icon, iconBtn, TimeInput, Tabs, DateInput } from './ui';
import { REPEATS, repeatLabel, groupsAt, rotation, presentersOf, overnight, equipClash, ovKey, seriesDates, SPAN_TYPES, endOf, isSpan, spanDays } from './lab';
import { addDays, diffDays, dow, DOW, today } from './date';
import { EVE_AT, NOTIFY_MODES, defaultMode, peopleOf, newThread, loadMsgs, sendEvent } from './evnotify';
import { agendaHref, carryOpen, carryTarget, loadAgenda, moveAgenda } from './agenda';

export const TYPES = ['미팅', '학회', '마감', '장비 예약', '기타'];
const MEET = ['랩미팅', '과제미팅', '개인미팅'];
export const evLabel = (e) => (e.type === '미팅' ? (e.data.meetKind || '미팅') + (e.title ? ' · ' + e.title : '') : e.type === '장비 예약' ? '장비 예약 · ' + (e.data.equip || '') : e.title || e.type);
const timeText = (e) => (e.start_time ? e.start_time + '–' + (e.end_time || '') + (overnight(e) ? ' (다음 날)' : '') : '하루 종일');
// 날짜와 시간: 여러 날이면 "2027-01-28 ~ 2027-01-30 (3일간)"
const dateText = (e) => (isSpan(e) ? `${e.date} ~ ${endOf(e)} (${spanDays(e)}일간)` : e.date);
const whenText = (e) => dateText(e) + (isSpan(e) && !e.start_time ? '' : ' ' + timeText(e));
const DEF_NOTICE = (t) => !['장비 예약', '기타'].includes(t);

function blankForm(type, date, me) {
  return { type, title: '', date, start_time: type === '미팅' ? '16:00' : '', end_time: type === '미팅' ? '17:00' : '', repeat: 'none', repeat_until: '',
    data: { meetKind: '랩미팅', pmode: 'direct', presenters: [], attendees: [], place: '', format: '포스터', equip: '', user: me, memo: '', startGroup: '' }, notify: null, notice: null };
}

// 바뀐 내용을 사람이 읽을 수 있게 ("시간: 16:00–17:30 → 14:00–15:30")
function diffText(a, b, nameOf) {
  const out = [];
  const tm = (e) => (e.start_time ? e.start_time + '–' + (e.end_time || '') : '하루 종일');
  if (a.date !== b.date || endOf(a) !== endOf(b)) out.push(`날짜: ${dateText(a)} → ${dateText(b)}`);
  if (tm(a) !== tm(b)) out.push(`시간: ${tm(a)} → ${tm(b)}`);
  if ((a.title || '') !== (b.title || '')) out.push(`제목: ${a.title || '-'} → ${b.title || '-'}`);
  if ((a.data.place || '') !== (b.data.place || '')) out.push(`장소: ${a.data.place || '-'} → ${b.data.place || '-'}`);
  if ((a.data.equip || '') !== (b.data.equip || '')) out.push(`장비: ${a.data.equip || '-'} → ${b.data.equip || '-'}`);
  const ps = (e) => (e.data.presenters || []).map(nameOf).join(', ');
  if (a.data.pmode === 'direct' && ps(a) !== ps(b)) out.push(`발표자: ${ps(a) || '-'} → ${ps(b) || '-'}`);
  return out;
}

// ── 일정 등록·수정 ──────────────────────────────
export function EventForm({ occ, date, type, preset, lab, onDone, onCancel }) {
  const { me, labMembers, nameOf } = useAuth();
  const series = occ ? lab.events.find((e) => e.id === occ.id) : null;
  const [f, setF] = useState(() => occ ? { type: occ.type, title: occ.title || '', date: occ.date, start_time: occ.start_time || '', end_time: occ.end_time || '', repeat: series ? series.repeat : 'none', repeat_until: series ? series.repeat_until || '' : '', data: { ...blankForm(occ.type, occ.date, me.id).data, ...occ.data }, notify: null, notice: null } : (() => { const b = blankForm(type || '미팅', date || today(), me.id); if (preset) { const p2 = (n) => String(n).padStart(2, '0'); b.data.equip = preset.equip; b.start_time = p2(preset.h) + ':00'; b.end_time = p2((preset.h + 1) % 24) + ':00'; } return b; })());
  const [newEquip, setNewEquip] = useState({ name: '', add: true });
  const [scope, setScope] = useState(null);
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const sd = (k, v) => setF((x) => ({ ...x, data: { ...x.data, [k]: v } }));
  const isEdit = !!occ;
  const groups = groupsAt(lab.configs, f.date);
  // 알림: 보낼 범위·받을 사람·한마디·마감 전날
  const savedN = isEdit ? (occ.data || {}).notify || null : null;
  const nMode = f.notify === null ? defaultMode(f.type, savedN, isEdit) : f.notify;
  const nTo = f.nTo || (savedN && savedN.mode === 'pick' ? savedN.to || [] : peopleOf(f.type, f.data, groups, me.id)).filter((u) => labMembers.some((m) => m.id === u));
  const nEve = f.nEve === undefined ? !(savedN && savedN.eve === false && savedN.mode !== 'none') : f.nEve;
  const nEveAt = f.nEveAt || (savedN && savedN.eveAt) || EVE_AT;
  const nMemo = (f.nMemo || '').trim();
  const noticeOn = f.notice === null ? nMode !== 'pick' && DEF_NOTICE(f.type) : f.notice;
  const nRow = () => ({ mode: nMode, to: nMode === 'pick' ? nTo : [], thread: (savedN && savedN.thread) || newThread(), ...(f.type === '마감' ? { eve: nMode !== 'none' && nEve, eveAt: nEveAt } : {}) });
  const recurring = f.repeat !== 'none';
  const spanType = SPAN_TYPES.includes(f.type);
  // 시작일을 옮기면 기간 길이를 그대로 두고 종료일도 같이 옮겨요
  const setStart = (v) => setF((x) => ({ ...x, date: v, data: spanType && v && x.date && x.data.end_date ? { ...x.data, end_date: addDays(v, Math.max(0, diffDays(x.date, x.data.end_date))) } : x.data }));
  const equipList = lab.equipment;
  const isOtherEquip = f.type === '장비 예약' && f.data.equip && !equipList.includes(f.data.equip);
  const clash = f.type === '장비 예약' && f.data.equip ? equipClash(lab.list, { ...f, key: occ ? occ.key : null }, occ ? occ.key : null) : null;
  // 그룹 순서 미리 보기
  let preview = [];
  if (f.type === '미팅' && f.data.pmode === 'rotate' && recurring) {
    const tmp = { id: series ? series.id : -1, date: series && isEdit ? series.date : f.date, repeat: f.repeat, repeat_until: f.repeat_until, data: { ...f.data } };
    const rot = rotation(tmp, lab.ovm, lab.configs, addDays(f.date, f.repeat === 'monthly' ? 150 : 70));
    preview = seriesDates(tmp, f.date, addDays(f.date, 150)).slice(0, 4).map((d) => ({ d, r: rot[d] }));
  }

  const validate = () => {
    if (['학회', '마감', '기타'].includes(f.type) && !f.title.trim()) return f.type === '학회' ? '행사명을 입력해 주세요' : f.type === '마감' ? '과제명을 입력해 주세요' : '제목을 입력해 주세요';
    if (!f.date) return '날짜를 골라 주세요';
    if (spanType && f.data.end_date && f.data.end_date < f.date) return '종료일은 시작일과 같거나 뒤여야 해요';
    if (f.type === '장비 예약' && !f.data.equip && !newEquip.name.trim()) return '장비를 골라 주세요';
    if (f.type === '미팅' && f.data.pmode === 'rotate' && !groups.length) return '발표 그룹을 먼저 만들어 주세요';
    if (nMode === 'pick' && !nTo.length) return '알림 받을 사람을 골라 주세요';
    return '';
  };
  const row = () => {
    const data = { ...f.data, notify: nRow() };
    if (f.type === '장비 예약' && (data.equip === '__other' || !data.equip)) data.equip = newEquip.name.trim();
    if (spanType) data.end_date = data.end_date || f.date; else delete data.end_date;
    if (f.type !== '미팅') { delete data.pmode; delete data.startGroup; }
    if (f.type === '미팅' && data.pmode === 'rotate' && !data.startGroup && groups[0]) data.startGroup = groups[0].name;
    return { type: f.type, title: f.title.trim(), date: f.date, start_time: f.start_time || null, end_time: f.end_time || null, data, repeat: f.type === '마감' ? 'none' : f.repeat, repeat_until: f.repeat !== 'none' && f.repeat_until ? f.repeat_until : null };
  };
  const after = async (kind, before, nowRow, evId, evDate) => {
    const lbl = evLabel({ ...nowRow, data: nowRow.data });
    const lines = before ? diffText(before, nowRow, nameOf) : [];
    const title = kind === 'add' ? `일정 추가: ${lbl}` : kind === 'del' ? `일정 취소: ${lbl}` : `${lbl} 변경`;
    const body = kind === 'edit' ? lines.join('\n') : whenText(nowRow);
    if (noticeOn) await supabase.from('lab_notices').insert({ kind: '일정 변경', title, date: nowRow.date, start_time: nowRow.start_time, end_time: nowRow.end_time, body, auto: true, event_id: evId, event_date: evDate, notify: nMode === 'all' });
    const w = await sendEvent({ me, labMembers, n: nowRow.data.notify, before: savedN, label: lbl, when: `${isSpan(nowRow) ? dateText(nowRow) : nowRow.date}${nowRow.start_time ? ' ' + nowRow.start_time : ''}`, changed: before ? lines : null, memo: nMemo, link: `/lab/schedule?date=${evDate}&open=${encodeURIComponent(evId + '@' + evDate)}` });
    if (w) alert(w);
  };
  const save = async (sc) => {
    const e = validate(); if (e) { setErr(e); return; }
    if (isEdit && series && series.repeat !== 'none' && !sc) { setScope(true); return; }
    setBusy(true); setErr('');
    const r = row();
    if (f.type === '장비 예약' && f.data.equip === '__other' && newEquip.add && newEquip.name.trim()) await supabase.from('equipment').upsert({ name: newEquip.name.trim(), sort: 50 });
    let res;
    if (!isEdit) {
      res = await supabase.from('lab_events').insert(r).select().single();
      if (!res.error) await after('add', null, r, res.data.id, r.date);
    } else if (!series || series.repeat === 'none' || sc === 'series') {
      res = await supabase.from('lab_events').update(r).eq('id', occ.id).select().single();
      if (!res.error) { if (occ.type === '미팅') await moveAgenda(occ, res.data, true); await after('edit', occ, r, occ.id, r.date); }
    } else if (sc === 'one') {
      if (r.date !== occ.date) {
        await supabase.from('lab_event_overrides').upsert({ event_id: occ.id, date: occ.date, deleted: true });
        res = await supabase.from('lab_events').insert({ ...r, repeat: 'none', repeat_until: null }).select().single();
        if (!res.error) { if (occ.type === '미팅') await moveAgenda(occ, res.data, false); await after('edit', occ, r, res.data.id, r.date); }
      } else {
        res = await supabase.from('lab_event_overrides').upsert({ event_id: occ.id, date: occ.date, data: { ...r.data, __top: { title: r.title, start_time: r.start_time, end_time: r.end_time, type: r.type } } }).select().single();
        if (!res.error) await after('edit', occ, r, occ.id, occ.date);
      }
    } else { // 이후 전체
      if (occ.date === series.date) res = await supabase.from('lab_events').update(r).eq('id', series.id).select().single();
      else {
        await supabase.from('lab_events').update({ repeat_until: addDays(occ.date, -1) }).eq('id', series.id);
        res = await supabase.from('lab_events').insert({ ...r, date: r.date || occ.date }).select().single();
      }
      if (!res.error) { if (occ.type === '미팅') await moveAgenda(occ, res.data, true); await after('edit', occ, r, res.data.id, r.date); }
    }
    setBusy(false);
    if (res && res.error) { setErr(res.error.message); return; }
    onDone(r.date);
  };

  const typeOpts = TYPES.map((t) => ({ v: t, l: t, tag: t }));
  const presOpts = [...(recurring ? [{ v: 'rotate', l: '그룹 순서대로' }] : []), ...groups.map((g) => ({ v: 'g:' + g.name, l: g.name })), { v: 'direct', l: '직접 선택' }];
  const presVal = f.data.pmode === 'group' ? 'g:' + f.data.group : f.data.pmode;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {!isEdit && <Field label="종류"><Chips theme="lab" value={f.type} onChange={(v) => setF({ ...blankForm(v, f.date, me.id), date: f.date })} options={typeOpts} /></Field>}
      {f.type === '미팅' && <>
        <Field label="미팅 분류"><Chips theme="lab" value={f.data.meetKind} onChange={(v) => sd('meetKind', v)} options={MEET} /></Field>
        <Field label="주제 (선택)"><Input value={f.title} onChange={(e) => set('title', e.target.value)} /></Field>
      </>}
      {f.type === '학회' && <Field label="행사명" required><Input value={f.title} onChange={(e) => set('title', e.target.value)} /></Field>}
      {f.type === '마감' && <Field label="과제명" required><Input value={f.title} onChange={(e) => set('title', e.target.value)} /></Field>}
      {f.type === '기타' && <Field label="제목" required hint="휴가, 교육 등 함께 알아야 할 일정"><Input value={f.title} onChange={(e) => set('title', e.target.value)} /></Field>}
      {f.type === '장비 예약' && <>
        <Field label="장비"><Chips theme="lab" value={isOtherEquip ? '__other' : f.data.equip} onChange={(v) => sd('equip', v)} options={[...equipList.map((x) => ({ v: x, l: x })), { v: '__other', l: '기타 장비' }]} /></Field>
        {(f.data.equip === '__other' || isOtherEquip) && <>
          <Field label="장비 이름"><Input value={isOtherEquip ? f.data.equip : newEquip.name} onChange={(e) => (isOtherEquip ? sd('equip', e.target.value) : setNewEquip({ ...newEquip, name: e.target.value }))} /></Field>
          {!isOtherEquip && <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}><input type="checkbox" checked={newEquip.add} onChange={(e) => setNewEquip({ ...newEquip, add: e.target.checked })} style={{ width: 20, height: 20 }} />다음에도 고를 수 있게 장비 목록에 추가</label>}
        </>}
        <Field label="사용자"><MemberChips theme="lab" multi={false} members={labMembers} meId={me.id} value={f.data.user} onChange={(v) => sd('user', v)} /></Field>
      </>}
      {spanType ? <>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
          <Field label="시작일"><DateInput theme="lab" label="시작일" value={f.date} onChange={(v) => setStart(v)} style={{ minWidth: 0, padding: '0 8px' }} clearable={false} /></Field>
          <Field label="종료일"><DateInput theme="lab" label="종료일" min={f.date} value={f.data.end_date || f.date} onChange={(v) => sd('end_date', v)} style={{ minWidth: 0, padding: '0 8px' }} clearable={false} /></Field>
        </div>
        {isSpan(f) && <div style={{ fontSize: 12, color: '#7A6658', marginTop: -8 }}>{spanDays(f)}일간 · 달력에 이어서 표시돼요</div>}
      </> : <Field label={f.type === '마감' ? '마감일' : '날짜'}><DateInput theme="lab" value={f.date} onChange={(v) => set('date', v)} clearable={false} /></Field>}
      {f.type !== '마감' && <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <Field label={spanType ? '시작 시간' : '시작'}><TimeInput theme="lab" label="시작" value={f.start_time} onChange={(v) => set('start_time', v)} /></Field>
        <Field label={spanType ? '끝 시간' : '끝'}><TimeInput theme="lab" label="끝" value={f.end_time} onChange={(v) => set('end_time', v)} /></Field>
      </div>}
      {f.type !== '마감' && <div style={{ fontSize: 12, color: '#7A6658', marginTop: -8 }}>{overnight(f) ? `끝 시간이 시작보다 빨라서 다음 날 ${f.end_time}까지예요` : '시간을 비우면 하루 종일'}</div>}
      {clash && <div role="alert" style={{ background: '#F6D3D0', color: '#8A2A22', borderRadius: 10, padding: '10px 12px', fontSize: 13, fontWeight: 700 }}>{clash.data.equip} {clash.date} {timeText(clash)}에 {nameOf(clash.data.user)}님 예약과 겹쳐요</div>}
      {f.type === '미팅' && <Field label="발표자">
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: -26 }}><Link href={`/lab/groups?from=${f.date}`} style={{ fontSize: 13, color: '#6B5240', padding: 6 }}>발표 그룹 관리</Link></div>
        <Chips theme="lab" value={presVal} onChange={(v) => setF((x) => ({ ...x, data: { ...x.data, pmode: v.startsWith('g:') ? 'group' : v, group: v.startsWith('g:') ? v.slice(2) : x.data.group } }))} options={presOpts} />
        {f.data.pmode === 'group' && <div style={{ fontSize: 13, color: '#5C4A3D' }}>{f.data.group}: {((groups.find((g) => g.name === f.data.group) || {}).members || []).map(nameOf).join(', ') || '멤버 없음'}</div>}
        {f.data.pmode === 'direct' && <MemberChips theme="lab" members={labMembers} meId={me.id} value={f.data.presenters} onChange={(v) => sd('presenters', v)} />}
        {f.data.pmode === 'rotate' && <Card style={{ background: '#FBF6F3', gap: 8 }}>
          <div style={{ fontSize: 13, fontWeight: 700 }}>시작 날짜의 발표 그룹</div>
          <Chips theme="lab" value={f.data.startGroup || (groups[0] || {}).name} onChange={(v) => sd('startGroup', v)} options={groups.map((g) => g.name)} />
          <div style={{ fontSize: 13, fontWeight: 700, marginTop: 4 }}>다음 발표 순서</div>
          {preview.map(({ d, r }) => <div key={d} style={{ fontSize: 13 }}>{d} ({DOW[dow(d)]}) · <b>{r && r.group ? r.group : '-'}</b> {r && r.presenters ? r.presenters.map(nameOf).join(', ') : ''}</div>)}
        </Card>}
      </Field>}
      {f.type === '학회' && <>
        <Field label="발표 형식"><Chips theme="lab" value={f.data.format} onChange={(v) => sd('format', v)} options={['포스터', '톡', '참석만']} /></Field>
        <Field label="발표자"><MemberChips theme="lab" members={labMembers} meId={me.id} value={f.data.presenters} onChange={(v) => sd('presenters', v)} /></Field>
        <Field label="참석자"><MemberChips theme="lab" members={labMembers} meId={me.id} value={f.data.attendees} onChange={(v) => sd('attendees', v)} /></Field>
      </>}
      {f.type === '기타' && <Field label="대상 (선택)"><MemberChips theme="lab" members={labMembers} meId={me.id} value={f.data.attendees} onChange={(v) => sd('attendees', v)} /></Field>}
      {['미팅', '학회', '기타'].includes(f.type) && <Field label="장소"><Input value={f.data.place} onChange={(e) => sd('place', e.target.value)} /></Field>}
      {f.type !== '마감' && <Field label="반복">
        <Chips theme="lab" value={f.repeat} onChange={(v) => setF((x) => ({ ...x, repeat: v, data: { ...x.data, pmode: v === 'none' && x.data.pmode === 'rotate' ? 'direct' : x.data.pmode } }))} options={REPEATS.map(([v, l]) => ({ v, l }))} />
        {recurring && <div style={{ fontSize: 13 }}>{f.repeat === 'monthly' ? `매월 ${Number(f.date.slice(8))}일` : `${repeatLabel(f.repeat)} ${DOW[dow(f.date)]}요일`}에 반복돼요</div>}
        {recurring && <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14 }}><span style={{ flexShrink: 0, color: '#7A6658' }}>{spanType ? '반복 종료일 (선택)' : '종료일 (선택)'}</span><DateInput theme="lab" label="반복 종료일" value={f.repeat_until} onChange={(v) => set('repeat_until', v)} /></div>}
      </Field>}
      <Field label="메모"><Area rows={3} style={{ minHeight: 80 }} value={f.data.memo} onChange={(e) => sd('memo', e.target.value)} /></Field>
      <Card style={{ padding: '4px 16px', gap: 0 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: '12px 0 4px' }}>
          <div style={{ fontSize: 15, fontWeight: 700 }}>알림</div>
          <Tabs theme="lab" value={nMode} onChange={(v) => set('notify', v)} options={NOTIFY_MODES} />
          {nMode === 'pick' && <Field label={`받을 사람 ${nTo.length}명`} hint="일정 알림을 꺼 둔 사람도 직접 고르면 받아요">
            {labMembers.some((m) => m.id !== me.id) ? <MemberChips theme="lab" members={labMembers.filter((m) => m.id !== me.id || nTo.includes(m.id))} meId={me.id} value={nTo} onChange={(v) => set('nTo', v)} /> : <span style={{ fontSize: 13, color: '#7A6658' }}>고를 수 있는 Lab 멤버가 아직 없어요</span>}
          </Field>}
          {nMode !== 'none' && <Field label="한마디 (선택)"><Input maxLength={200} value={f.nMemo || ''} onChange={(e) => set('nMemo', e.target.value)} /></Field>}
          {nMode !== 'none' && <span style={{ fontSize: 12, color: '#7A6658', marginTop: -6 }}>받는 사람과 나만 볼 수 있어요</span>}
          {nMode === 'none' && f.type === '마감' && <span style={{ fontSize: 12, color: '#7A6658' }}>마감 전날 알림도 가지 않아요</span>}
        </div>
        {nMode !== 'none' && f.type === '마감' && <SwitchRow theme="lab" label="마감 전날에도 알리기" help={nEve ? `${addDays(f.date, -1)} ${nEveAt}에 같은 사람에게 한 번 더 보내요` : '같은 사람에게 전날 한 번 더 보내요'} on={nEve} onChange={(v) => set('nEve', v)} />}
        {nMode !== 'none' && f.type === '마감' && nEve && <div style={{ paddingBottom: 10 }}><Field label="전날 알림 시간"><TimeInput theme="lab" label="전날 알림 시간" value={nEveAt} onChange={(v) => set('nEveAt', v || EVE_AT)} /></Field></div>}
        <SwitchRow theme="lab" label="공지사항에도 알리기" help='켜면 Lab 멤버 모두에게 "일정 변경" 공지로 보여요' on={noticeOn} onChange={(v) => set('notice', v)} />
      </Card>
      {err && <div role="alert" style={{ color: '#A3361F', fontWeight: 700, fontSize: 13 }}>{err}</div>}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 8 }}>
        <Btn theme="lab" kind="secondary" onClick={onCancel}>취소</Btn>
        <Btn theme="lab" onClick={() => save()} disabled={busy}>{isEdit ? '저장' : '등록'}</Btn>
      </div>
      <Sheet open={!!scope} onClose={() => setScope(null)} title="반복 일정을 어떻게 바꿀까요?">
        <Btn theme="lab" kind="secondary" onClick={() => { setScope(null); save('one'); }}>이 일정만 ({occ && occ.date})</Btn>
        <Btn theme="lab" onClick={() => { setScope(null); save('after'); }}>이후 전체</Btn>
      </Sheet>
    </div>
  );
}

// ── 일정 상세 (아래에서 올라오는 창) ──────────────────
export function EventDetail({ occ, lab, onEdit, onClose, onChanged, onGroups }) {
  const { me, isAdmin, labMembers, nameOf } = useAuth();
  const [del, setDel] = useState(null);
  const [swap, setSwap] = useState(null);
  const [agenda, setAgenda] = useState([]);
  useEffect(() => { let on = true; setAgenda([]); if (occ.type === '미팅') loadAgenda(occ.id, occ.date).then((x) => on && setAgenda(x)).catch(() => {}); return () => { on = false; }; }, [occ.id, occ.date, occ.type]);
  const agendaLeft = agenda.filter((x) => !x.done).length;
  const nt = (occ.data || {}).notify || null; const thread = nt ? nt.thread : null;
  const [msgs, setMsgs] = useState([]);
  useEffect(() => { let on = true; setMsgs([]); loadMsgs(thread).then((x) => on && setMsgs(x)); return () => { on = false; }; }, [thread]);
  const picked = nt && nt.mode === 'pick' ? labMembers.filter((m) => (nt.to || []).includes(m.id)) : null;
  const series = lab.events.find((e) => e.id === occ.id) || occ;
  const recurring = series.repeat && series.repeat !== 'none';
  const pr = presentersOf(occ, lab.rot[occ.id], lab.configs);
  const d = occ.data || {};
  const can = occ.author_id === me.id || isAdmin;
  const hasGroups = occ.type === '미팅' && ['rotate', 'group'].includes(d.pmode);
  const ov = occ.override || lab.ovm[ovKey(occ.id, occ.date)] || null;
  const presText = (pr.presenters || []).map((u) => nameOf(u) + (pr.counts && pr.counts[u] > 1 ? ` (${pr.counts[u]}회)` : '')).join(', ');
  const swapNote = pr.swap ? (pr.swap.mode === 'trade' ? `${(pr.swap.out || []).map(nameOf).join(', ')} → ${(pr.swap.in || []).map(nameOf).join(', ')} (맞바꿈)` : pr.swap.mode === 'defer' ? `${(pr.swap.out || []).map(nameOf).join(', ')} 다음 차례로 미룸` : `${[...(pr.swap.out || []).map((u) => '−' + nameOf(u)), ...(pr.swap.in || []).map((u) => '+' + nameOf(u))].join(' ')} (이번만)`) : '';

  const setOverride = async (ch) => { await supabase.from('lab_event_overrides').upsert({ event_id: occ.id, date: occ.date, ...(ov ? { deleted: ov.deleted, data: ov.data, no_pres: ov.no_pres, swap: ov.swap } : {}), ...ch }); onChanged(); };
  const doDelete = async (sc) => {
    const lbl = evLabel(occ);
    if (recurring && sc === 'one' && agendaLeft) await carryOpen(lab, occ);
    if (!recurring) await supabase.from('lab_events').delete().eq('id', occ.id);
    else if (sc === 'one') await supabase.from('lab_event_overrides').upsert({ event_id: occ.id, date: occ.date, deleted: true });
    else if (occ.date === series.date) await supabase.from('lab_events').delete().eq('id', occ.id);
    else await supabase.from('lab_events').update({ repeat_until: addDays(occ.date, -1) }).eq('id', occ.id);
    if (del.notice) await supabase.from('lab_notices').insert({ kind: '일정 변경', title: `일정 취소: ${lbl}`, date: occ.date, start_time: occ.start_time, end_time: occ.end_time, body: `${whenText(occ)}${sc === 'after' ? ' 이후 반복 모두' : ''}`, auto: true, notify: del.notify });
    if (del.notify) await notify({ members: picked || labMembers, pref: picked ? null : 'lab_event', space: 'lab', kind: picked ? '나에게 온 일정' : '일정', text: `일정 취소: ${lbl} (${isSpan(occ) ? dateText(occ) : occ.date})`, link: `/lab/schedule?date=${occ.date}`, meId: me.id });
    setDel(null); onClose(); onChanged();
  };

  // 발표자 바꾸기
  const base = (() => { const p = presentersOf({ ...occ, override: null }, lab.rot[occ.id], lab.configs); let b = (p.presenters || []).slice(); if (p.swap) { b = b.filter((x) => !(p.swap.in || []).includes(x)); (p.swap.out || []).forEach((x) => { if (!b.includes(x)) b.push(x); }); } return b; })();
  const groupNameOf = (u) => (groupsAt(lab.configs, occ.date).find((g) => (g.members || []).includes(u)) || {}).name || '';
  const swapSave = async (mode) => {
    const out = base.filter((x) => !swap.sel.includes(x)); const inn = swap.sel.filter((x) => !base.includes(x));
    await setOverride({ swap: out.length || inn.length ? { out, in: inn, mode } : null }); setSwap(null);
  };
  const sOut = swap ? base.filter((x) => !swap.sel.includes(x)) : []; const sIn = swap ? swap.sel.filter((x) => !base.includes(x)) : [];
  const tradeAvail = sOut.length === 1 && sIn.length === 1 && groupNameOf(sIn[0]) && groupNameOf(sIn[0]) !== pr.group && d.pmode === 'rotate';

  return (
    <>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Tag k={occ.type} label={occ.type === '미팅' ? d.meetKind || '미팅' : occ.type} />{recurring && <span style={{ fontSize: 12, color: '#7A6658' }}>↻ {repeatLabel(series.repeat)}</span>}</div>
      <div style={{ fontSize: 19, fontWeight: 700 }}>{occ.type === '장비 예약' ? `${d.equip} 예약` : occ.title || (occ.type === '미팅' ? d.meetKind : occ.type)}</div>
      <div>
        <Info label="날짜">{isSpan(occ) ? `${occ.date} (${DOW[dow(occ.date)]}) ~ ${endOf(occ)} (${DOW[dow(endOf(occ))]}) · ${spanDays(occ)}일간${occ.start_time ? ' · ' + timeText(occ) : ''}` : `${occ.date} (${DOW[dow(occ.date)]}) · ${timeText(occ)}`}</Info>
        {recurring && <Info label="반복">{series.repeat === 'monthly' ? '매월' : repeatLabel(series.repeat) + ' ' + DOW[dow(series.date)] + '요일'}{series.repeat_until ? ' · ' + series.repeat_until + '까지' : ''}</Info>}
        {occ.type === '장비 예약' && <Info label="사용자">{nameOf(d.user)}</Info>}
        {occ.type === '학회' && <Info label="형식">{d.format}</Info>}
        {(occ.type === '미팅' || occ.type === '학회') && <Info label="발표자">{(pr.skipped ? '발표 없음 (다음 미팅으로 미룸)' : (pr.group ? pr.group + ' · ' : '') + (presText || '-'))}</Info>}
        {pr.carryFrom && <Info label="">{pr.group} · {pr.carryFrom.slice(5)} 발표가 밀려서</Info>}
        {swapNote && <Info label="발표 조정">{swapNote}</Info>}
        {(pr.notes || []).map((n, i) => <Info key={i} label="">{n.kind === 'trade' ? `${nameOf(n.to)} 대신 발표 (${n.at.slice(5)} 맞바꿈)` : `${nameOf(n.who)} 2회 발표 (${n.at.slice(5)} 발표에서 미룸)`}</Info>)}
        {(d.attendees || []).length > 0 && <Info label={occ.type === '기타' ? '대상' : '참석자'}>{d.attendees.map(nameOf).join(', ')}</Info>}
        <Info label="장소">{d.place}</Info>
        <Info label="메모">{d.memo}</Info>
        <Info label="작성자">{nameOf(occ.author_id)}</Info>
        {nt && nt.mode !== 'none' && <Info label="받는 사람">{nt.mode === 'all' ? 'Lab 전체' : (nt.to || []).map(nameOf).join(', ')}</Info>}
        {nt && nt.mode !== 'none' && occ.type === '마감' && nt.eve && <Info label="전날 알림">{addDays(occ.date, -1)} {nt.eveAt || EVE_AT}</Info>}
        {msgs.map((m, i) => <Info key={m.id} label={i ? '' : '한마디'}>{m.body}<span style={{ display: 'block', fontSize: 12, color: '#7A6658' }}>{nameOf(m.author_id)} · 받는 사람과 쓴 사람만 보여요</span></Info>)}
      </div>
      {occ.type === '미팅' && !swap && <Btn theme="lab" kind="secondary" href={agendaHref(occ)} style={{ background: '#F6DDE6', border: 'none', flexShrink: 0 }}>{agenda.length ? `안건 ${agenda.length}건 보기 · 적기` : '안건 적기'}</Btn>}
      {hasGroups && !swap && <Card style={{ background: '#FBF6F3', gap: 8 }}>
        <div style={{ fontSize: 13, fontWeight: 700 }}>발표 조정</div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 6 }}>
          <Btn theme="lab" kind="secondary" onClick={() => setSwap({ sel: pr.presenters || [], mode: null })} style={{ height: 44, fontSize: 13, padding: 0 }}>발표자 바꾸기</Btn>
          {d.pmode === 'rotate' ? <Btn theme="lab" kind="secondary" onClick={() => setOverride({ no_pres: !(ov && ov.no_pres) })} style={{ height: 44, fontSize: 13, padding: 0 }}>{ov && ov.no_pres ? '미루기 되돌리기' : '발표 미루기'}</Btn> : <span />}
          <Btn theme="lab" kind="secondary" onClick={() => onGroups(occ.date)} style={{ height: 44, fontSize: 13, padding: 0 }}>그룹 수정</Btn>
        </div>
        <div style={{ fontSize: 12, color: '#7A6658', lineHeight: 1.45 }}>발표자 바꾸기·미루기는 이 날만, 그룹 수정은 이 날부터 계속 적용돼요{ov && ov.swap ? '' : ''}</div>
        {ov && ov.swap && <button type="button" onClick={() => setOverride({ swap: null })} style={{ border: 'none', background: 'transparent', font: 'inherit', fontSize: 13, color: '#6B5240', textDecoration: 'underline', alignSelf: 'flex-start', padding: 4, cursor: 'pointer' }}>발표자 바꾸기 되돌리기</button>}
      </Card>}
      {swap && <Card style={{ background: '#FBF6F3', gap: 10 }}>
        <div style={{ fontSize: 14, fontWeight: 700 }}>이번 발표자 ({occ.date.slice(5)})</div>
        <Chips theme="lab" multi value={swap.sel} onChange={(v) => setSwap({ ...swap, sel: v })} options={labMembers.map((m) => ({ v: m.id, l: m.name + (groupNameOf(m.id) && groupNameOf(m.id) !== pr.group ? ` (${groupNameOf(m.id)})` : '') }))} />
        <div style={{ fontSize: 12, color: '#7A6658', lineHeight: 1.45 }}>{sOut.length || sIn.length ? `빠짐: ${sOut.map(nameOf).join(', ') || '-'} · 들어옴: ${sIn.map(nameOf).join(', ') || '-'}` : '빼거나 넣을 사람을 눌러 주세요. 그룹 구성은 그대로예요.'}</div>
        {tradeAvail ? <>
          <Btn theme="lab" onClick={() => swapSave('trade')} style={{ height: 48, fontSize: 14 }}>맞바꾸기 ({groupNameOf(sIn[0])} 다음 발표에 {nameOf(sOut[0])})</Btn>
          <Btn theme="lab" kind="secondary" onClick={() => swapSave('once')} style={{ height: 48, fontSize: 14 }}>이번만</Btn>
        </> : sOut.length > 0 && sIn.length === 0 && d.pmode === 'rotate' ? <>
          <Btn theme="lab" kind="secondary" onClick={() => swapSave('once')} style={{ height: 48, fontSize: 14 }}>이번만 빠지기</Btn>
          <Btn theme="lab" onClick={() => swapSave('defer')} style={{ height: 48, fontSize: 14 }}>다음 우리 조 발표 때 하기</Btn>
        </> : <Btn theme="lab" onClick={() => swapSave('once')} disabled={!sOut.length && !sIn.length} style={{ height: 48, fontSize: 14 }}>저장</Btn>}
        <Btn theme="lab" kind="secondary" onClick={() => setSwap(null)} style={{ height: 44, fontSize: 14 }}>취소</Btn>
      </Card>}
      {can && !swap && <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        <Btn theme="lab" kind="dangerOutline" onClick={() => setDel({ notify: !(nt && nt.mode === 'none'), notice: !picked && DEF_NOTICE(occ.type), scope: recurring ? 'one' : null })}>삭제</Btn>
        <Btn theme="lab" onClick={onEdit}>수정</Btn>
      </div>}
      {!can && <div style={{ fontSize: 12, color: '#7A6658', textAlign: 'center' }}>작성자와 관리자만 수정·삭제할 수 있어요</div>}
      {del && <Card style={{ border: '1px solid #F0C9C4', gap: 8 }}>
        <div style={{ fontSize: 16, fontWeight: 700 }}>{recurring ? '반복 일정을 삭제할까요?' : '이 일정을 삭제할까요?'}</div>
        {recurring && <Chips theme="lab" value={del.scope} onChange={(v) => setDel({ ...del, scope: v })} options={[{ v: 'one', l: '이 일정만' }, { v: 'after', l: '이후 전체' }]} />}
        {agenda.length > 0 && <div role="alert" style={{ fontSize: 13, lineHeight: 1.5, color: '#A3361F', fontWeight: 700 }}>{recurring && del.scope === 'one' ? (agendaLeft ? (carryTarget(lab, occ) ? `끝나지 않은 안건 ${agendaLeft}건은 다음 미팅으로 넘어가요` : `다음 미팅이 없어 안건 ${agenda.length}건도 볼 수 없게 돼요`) : `안건 ${agenda.length}건의 기록도 볼 수 없게 돼요`) : `안건 ${agenda.length}건도 함께 사라져요`}</div>}
        <SwitchRow theme="lab" label={picked ? '알림 받은 사람에게 알리기' : '멤버에게 알림 보내기'} help={picked ? picked.map((m) => m.name).join(', ') : undefined} on={del.notify} onChange={(v) => setDel({ ...del, notify: v })} />
        <SwitchRow theme="lab" label="공지사항에도 알리기" on={del.notice} onChange={(v) => setDel({ ...del, notice: v })} />
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}><Btn theme="lab" kind="secondary" onClick={() => setDel(null)}>취소</Btn><Btn kind="danger" onClick={() => doDelete(del.scope)}>삭제</Btn></div>
      </Card>}
    </>
  );
}

// ── 장비 예약 현황 (24시간 × 7일) ─────────────────────
export function EquipGrid({ lab, eq, monday, onPickEmpty, onPickEvent }) {
  const { me, nameOf } = useAuth();
  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const td = today(); const nowH = new Date().getHours();
  const evs = lab.list.filter((e) => e.type === '장비 예약' && e.data.equip === eq);
  const hmN = (s, dflt) => { if (!s) return dflt; const [h, m] = s.split(':').map(Number); return h + (m || 0) / 60; };
  const segs = (d) => { const out = []; evs.forEach((e) => { const a = hmN(e.start_time, 0); const b = hmN(e.end_time, 24); const over = overnight(e); if (e.date === d) out.push({ e, a, b: over ? 24 : b }); if (over && addDays(e.date, 1) === d) out.push({ e, a: 0, b }); }); return out; };
  const S = days.map(segs);
  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: '34px repeat(7, minmax(0, 1fr))', gap: 2, paddingRight: 2 }}>
        <span />
        {days.map((d, i) => <span key={d} style={{ textAlign: 'center', fontSize: 11, lineHeight: 1.3, padding: '4px 0', borderRadius: 6, fontWeight: d === td ? 700 : 500, background: d === td ? '#6B5240' : 'transparent', color: d === td ? '#FFF' : i === 6 ? '#B4472F' : '#3E2F24' }}>{DOW[dow(d)]}<br />{Number(d.slice(8))}</span>)}
      </div>
      <div ref={(el) => { if (el && !el.dataset.done) { el.scrollTop = 8 * 30; el.dataset.done = '1'; } }} role="region" aria-label="24시간 예약표" tabIndex={0} style={{ height: 392, overflowY: 'auto', overscrollBehavior: 'contain', borderTop: '1px solid #EADBD3', padding: '4px 2px 0 0' }}>
        {Array.from({ length: 24 }, (_, h) => (
          <div key={h} style={{ display: 'grid', gridTemplateColumns: '34px repeat(7, minmax(0, 1fr))', gap: 2, marginBottom: 2 }}>
            <span style={{ fontSize: 10, color: '#7A6658', textAlign: 'right', paddingRight: 4, lineHeight: 1 }}>{h}시</span>
            {days.map((d, i) => {
              const g = S[i].find((x) => x.a < h + 1 && x.b > h); const e = g && g.e;
              const past = d < td || (d === td && h + 1 <= nowH);
              const mine = e && e.data.user === me.id;
              const first = g && Math.floor(g.a) === h;
              return <button key={d} type="button" aria-label={`${d} ${h}시 ${e ? nameOf(e.data.user) + ' 예약' : past ? '지난 시간' : '비어 있음, 눌러서 예약'}`}
                onClick={() => (e ? onPickEvent(e) : !past && onPickEmpty(d, h))}
                style={{ height: 28, minWidth: 0, border: 'none', borderRadius: 4, padding: 0, font: 'inherit', fontSize: 11, fontWeight: 700, overflow: 'hidden', whiteSpace: 'nowrap', cursor: past && !e ? 'default' : 'pointer',
                  ...(e ? (mine ? { background: '#6B5240', color: '#FFF' } : { background: '#F7E9B8', color: '#6B5310' }) : past ? { background: '#F3EEEA', color: '#B8A99E' } : { background: '#FFF', color: '#7A6658', boxShadow: 'inset 0 0 0 1px #EADBD3' }) }}>
                {first ? nameOf(e.data.user).slice(0, 2) : ''}</button>;
            })}
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', padding: '8px 2px 0', fontSize: 11, color: '#7A6658' }}>
        {[['#6B5240', '내 예약'], ['#F7E9B8', '다른 사람'], ['#FFF', '빈 시간 (누르면 예약)']].map(([c, l]) => <span key={l} style={{ display: 'flex', alignItems: 'center', gap: 4 }}><span style={{ width: 12, height: 12, borderRadius: 3, background: c, border: '1px solid #EADBD3' }} />{l}</span>)}
      </div>
    </div>
  );
}
