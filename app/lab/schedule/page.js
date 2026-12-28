'use client';
import { Suspense, useCallback, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '../../../lib/auth';
import Guard from '../../../lib/guard';
import { Page, Header, Tabs, Chips, Tag, Fab, Sheet, Icon, Row, List, Empty, Btn } from '../../../lib/ui';
import { EventForm, EventDetail, EquipGrid, TYPES } from '../../../lib/labui';
import { loadLab, chipLabel } from '../../../lib/labdata';
import { presentersOf, overnight, groupByDay, spanLanes, barPart, isSpan, endOf, spanDays } from '../../../lib/lab';
import { monthGrid, today, ym, pad, dow, DOW, parse, addDays, mondayOf } from '../../../lib/date';
import { tagColor } from '../../../lib/theme';

function Schedule() {
  const q = useSearchParams(); const router = useRouter();
  const { nameOf } = useAuth();
  const d0 = q.get('date') || today();
  const [mo, setMo] = useState({ y: parse(d0).getFullYear(), m: parse(d0).getMonth() });
  const [sel, setSel] = useState(d0);
  const [tab, setTab] = useState(q.get('tab') || 'cal');
  const [type, setType] = useState('전체');
  const [lab, setLab] = useState(null);
  const [open, setOpen] = useState(q.get('open'));
  const [form, setForm] = useState(null); // {occ} | {date,type,start,end,data}
  const [eq, setEq] = useState('');
  const [wk, setWk] = useState(mondayOf(today()));
  const range = tab === 'equip' ? [wk, addDays(wk, 7)] : [ym(mo.y, mo.m) + '-01', ym(mo.y, mo.m) + '-' + pad(new Date(mo.y, mo.m + 1, 0).getDate())];
  const reload = useCallback(() => loadLab(addDays(range[0], -1), range[1]).then((l) => { setLab(l); if (!eq && l.equipment[0]) setEq(l.equipment[0]); }), [range[0], range[1]]);
  useEffect(() => { reload(); }, [reload]);
  const cells = monthGrid(mo.y, mo.m); const td = today();
  const list = lab ? lab.list.filter((e) => type === '전체' || e.type === type) : [];
  const mFrom = ym(mo.y, mo.m) + '-01'; const mTo = ym(mo.y, mo.m) + '-' + pad(new Date(mo.y, mo.m + 1, 0).getDate());
  const byDay = groupByDay(list, mFrom, mTo); const lanes = spanLanes(list);
  const laneN = Math.min(2, Math.max(0, ...Object.values(lanes).map((x) => x + 1))); // 이 달에 필요한 막대 줄 수
  const occ = lab && open ? lab.list.find((e) => e.key === open) : null;
  const dayList = byDay[sel] || [];
  const wkList = lab ? lab.list.filter((e) => e.type === '장비 예약' && e.data.equip === eq && e.date >= wk && e.date < addDays(wk, 7)) : [];
  // 등록·수정 화면을 열면 기록을 하나 넣어, 휴대폰 뒤로가기로도 일정 화면에 돌아오게 해요
  const inForm = !!form;
  useEffect(() => {
    if (!inForm) return;
    window.history.pushState({ ...window.history.state }, '');
    const pop = () => setForm(null);
    window.addEventListener('popstate', pop); return () => window.removeEventListener('popstate', pop);
  }, [inForm]);
  const leaveForm = () => window.history.back();
  const closeForm = (date) => { leaveForm(); setForm(null); setOpen(null); if (date) { setSel(date); const t = parse(date); setMo({ y: t.getFullYear(), m: t.getMonth() }); } reload(); };
  if (form) return (
    <Page theme="lab">
      <Header title={form.occ ? '일정 수정' : '일정 등록'} theme="lab" onBack={leaveForm} />
      {lab && <EventForm occ={form.occ} date={form.date} type={form.type} preset={form.preset} lab={lab} onDone={closeForm} onCancel={leaveForm} />}
    </Page>
  );
  return (
    <Page theme="lab">
      <Header title="일정" back="/lab" theme="lab" />
      <Tabs theme="lab" value={tab} onChange={setTab} options={[{ v: 'cal', l: '달력' }, { v: 'equip', l: '장비 예약 현황' }]} />
      {tab === 'cal' ? <>
        <Chips theme="lab" value={type} onChange={setType} options={['전체', ...TYPES].map((t) => ({ v: t, l: t, tag: t === '전체' ? undefined : t }))} wrap={false} size={36} />
        <div style={{ background: '#FFFFFF', borderRadius: 18, padding: '12px 10px 14px', display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <button type="button" aria-label="이전 달" onClick={() => setMo((x) => { const t = new Date(x.y, x.m - 1, 1); return { y: t.getFullYear(), m: t.getMonth() }; })} style={nav}>{Icon.left('#3E2F24')}</button>
            <div style={{ fontSize: 15, fontWeight: 700 }}>{ym(mo.y, mo.m)}</div>
            <button type="button" aria-label="다음 달" onClick={() => setMo((x) => { const t = new Date(x.y, x.m + 1, 1); return { y: t.getFullYear(), m: t.getMonth() }; })} style={nav}>{Icon.right('#3E2F24')}</button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', fontSize: 11, textAlign: 'center', color: '#7A6658' }}>{['월', '화', '수', '목', '금', '토', '일'].map((x) => <span key={x}>{x}</span>)}</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 2 }}>
            {cells.map((d, i) => { if (!d) return <span key={i} />; const evs = byDay[d] || []; const on = d === sel; const isT = d === td;
              return <button key={d} type="button" onClick={() => setSel(d)} aria-label={`${d} 일정 ${evs.length}건`} aria-pressed={on ? 'true' : 'false'} style={{ height: 52, padding: 0, minWidth: 0, border: 'none', borderRadius: 10, background: on ? '#6B5240' : 'transparent', color: on ? '#FFF' : dow(d) === 0 ? '#B4472F' : '#3E2F24', font: 'inherit', fontSize: 14, fontWeight: isT || on ? 700 : 500, cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4, boxShadow: isT && !on ? 'inset 0 0 0 1.5px #6B5240' : 'none' }}>
                {Number(d.slice(8))}
                {laneN > 0 && <span style={{ alignSelf: 'stretch', display: 'flex', flexDirection: 'column', gap: 2 }}>{Array.from({ length: laneN }, (_, k) => { const e = evs.find((x) => isSpan(x) && lanes[x.key] === k); if (!e) return <span key={k} style={{ height: 4 }} />; const b = barPart(e, d, mFrom, mTo); return <span key={k} style={{ height: 4, background: on ? '#FFF' : tagColor(e.type).fg, margin: `0 ${b.last ? 4 : -1}px 0 ${b.first ? 4 : -1}px`, borderRadius: `${b.first ? 2 : 0}px ${b.last ? 2 : 0}px ${b.last ? 2 : 0}px ${b.first ? 2 : 0}px` }} />; })}</span>}
                <span style={{ display: 'flex', gap: 2, height: 6 }}>{[...new Set(evs.filter((e) => !isSpan(e) || lanes[e.key] >= 2).map((e) => e.type))].slice(0, 4).map((t) => <span key={t} style={{ width: 6, height: 6, borderRadius: 3, background: on ? '#FFF' : tagColor(t).fg }} />)}</span>
              </button>; })}
          </div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0 4px', fontSize: 14 }}><b>{sel} ({DOW[dow(sel)]})</b><span style={{ color: '#7A6658' }}>{dayList.length}건</span></div>
        {dayList.length ? <List>{dayList.map((e) => { const p = presentersOf(e, lab.rot[e.id], lab.configs); return (
          <Row key={e.key} onClick={() => setOpen(e.key)} style={{ alignItems: 'flex-start' }}>
            <span style={{ width: 74, flexShrink: 0, fontSize: 12, fontWeight: 700, color: '#6B5240', lineHeight: 1.4 }}>{isSpan(e) ? <>{e.date.slice(5)} ~<br />{endOf(e).slice(5)}<br />{spanDays(e)}일간</> : e.start_time ? e.start_time + '\n–' + (e.end_time || '') + (overnight(e) ? ' (다음 날)' : '') : '하루 종일'}</span>
            <span style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
              <span style={{ display: 'flex', gap: 6, alignItems: 'center' }}><Tag k={e.type} label={chipLabel(e)} />{e.recurring && <span style={{ fontSize: 12, color: '#7A6658' }}>↻</span>}</span>
              <span style={{ fontSize: 15, fontWeight: 700 }}>{e.type === '장비 예약' ? `${e.data.equip} · ${nameOf(e.data.user)}` : e.title || (e.type === '미팅' ? e.data.meetKind : e.type)}</span>
              {(e.type === '미팅' || e.type === '학회') && <span style={{ fontSize: 12, color: '#7A6658' }}>{p.skipped ? '발표 없음 (미룸)' : (p.group ? p.group + ' · ' : '') + (p.presenters || []).map(nameOf).join(', ')}</span>}
              {e.data.place && <span style={{ fontSize: 12, color: '#7A6658' }}>{e.data.place}</span>}
            </span>
          </Row>); })}</List> : <Empty icon={Icon.cal('#7A6658')} text="이 날은 일정이 없어요" action={<Btn theme="lab" kind="secondary" onClick={() => setForm({ date: sel })} style={{ height: 44, fontSize: 14 }}>일정 등록</Btn>} />}
      </> : <>
        <Chips theme="lab" value={eq} onChange={setEq} options={(lab ? lab.equipment : []).map((x) => ({ v: x, l: x }))} />
        <div style={{ background: '#FFFFFF', borderRadius: 18, padding: '10px 10px 14px', display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <button type="button" aria-label="이전 주" onClick={() => setWk(addDays(wk, -7))} style={nav}>{Icon.left('#3E2F24')}</button>
            <div style={{ fontSize: 15, fontWeight: 700 }}>{wk} ~ {addDays(wk, 6).slice(5)}</div>
            <button type="button" aria-label="다음 주" onClick={() => setWk(addDays(wk, 7))} style={nav}>{Icon.right('#3E2F24')}</button>
          </div>
          <div style={{ fontSize: 12, color: '#7A6658', padding: '0 4px' }}>0시부터 24시까지 아무 칸이나 눌러 예약해요. 자정을 넘기는 예약도 돼요.</div>
          {lab && eq && <EquipGrid lab={lab} eq={eq} monday={wk} onPickEvent={(e) => setOpen(e.key)} onPickEmpty={(d, h) => setForm({ date: d, type: '장비 예약', preset: { equip: eq, h } })} />}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0 4px', fontSize: 14 }}><b>이번 주 {eq} 예약</b><span style={{ color: '#7A6658' }}>{wkList.length}건</span></div>
        {wkList.length ? <List>{wkList.map((e) => (
          <Row key={e.key} onClick={() => setOpen(e.key)}>
            <span style={{ width: 74, flexShrink: 0, fontSize: 12, fontWeight: 700, color: '#6B5240', lineHeight: 1.4, whiteSpace: 'pre-line' }}>{e.date.slice(5)} {DOW[dow(e.date)]}{'\n'}{e.start_time ? e.start_time + '–' + (e.end_time || '') + (overnight(e) ? ' (다음 날)' : '') : '하루 종일'}</span>
            <span style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}><span style={{ fontSize: 15, fontWeight: 700 }}>{nameOf(e.data.user)}</span><span style={{ fontSize: 12, color: '#7A6658' }}>{e.data.memo}</span></span>
          </Row>))}</List> : <Empty text="이번 주에는 예약이 없어요" />}
      </>}
      <div style={{ height: 40 }} />
      <Fab theme="lab" label="일정 등록" onClick={() => setForm({ date: tab === 'equip' ? today() : sel, type: tab === 'equip' ? '장비 예약' : undefined })} />
      <Sheet open={!!occ} onClose={() => { setOpen(null); router.replace('/lab/schedule?date=' + sel); }} label="일정 상세">
        {occ && <EventDetail occ={occ} lab={lab} onClose={() => setOpen(null)} onChanged={reload} onEdit={() => setForm({ occ })} onGroups={(d) => router.push('/lab/groups?from=' + d)} />}
      </Sheet>
    </Page>
  );
}
const nav = { width: 40, height: 40, border: 'none', background: 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' };
export default function P() { return <Guard theme="lab" lab><Suspense><Schedule /></Suspense></Guard>; }
