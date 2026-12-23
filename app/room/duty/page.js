'use client';
import { useEffect, useState } from 'react';
import { supabase } from '../../../lib/supabase';
import { useAuth } from '../../../lib/auth';
import Guard from '../../../lib/guard';
import { Page, Header, Btn, Flash, useFlash, Input, Switch } from '../../../lib/ui';
import { DutyCalendar, loadDuty } from '../../../lib/dutycal';
import { dutyMonth, slotsOf, slotLabel, autoFill, weekClash, SLOT_TIME } from '../../../lib/room';
import { today } from '../../../lib/date';

function Duty() {
  const { me, members, nameOf } = useAuth();
  const now = new Date();
  const [ym, setYm] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const [base, setBase] = useState({ duty: {}, hol: {} });
  const [edits, setEdits] = useState({}); // 'key|slot' -> uid | ''
  const [holEdits, setHolEdits] = useState({}); // date -> name | null
  const [sel, setSel] = useState(null); const [slot, setSlot] = useState('am');
  const [flash, show] = useFlash(); const [busy, setBusy] = useState(false);
  useEffect(() => { loadDuty(supabase, ym.y, ym.m, 70).then(setBase); setEdits({}); setHolEdits({}); setSel(null); }, [ym.y, ym.m]);
  const hol = { ...base.hol }; Object.entries(holEdits).forEach(([d, n]) => { if (n === null) delete hol[d]; else hol[d] = n; });
  const duty = { ...base.duty }; Object.entries(edits).forEach(([k, v]) => { duty[k] = v || null; });
  const cells = dutyMonth(ym.y, ym.m, hol);
  const cell = sel ? cells.find((c) => c && c.d === sel) : null;
  const slots = cell ? slotsOf(cell.k) : [];
  const curSlot = slots.includes(slot) ? slot : slots[0];
  const excluded = (m, d) => m.no_duty && (!m.no_duty_until || d <= m.no_duty_until);
  const exNotes = members.filter((m) => m.no_duty && (!m.no_duty_until || m.no_duty_until >= today()));
  const fill = () => {
    const future = cells.filter((c) => c && c.end >= today());
    const { add, blocked, extra } = autoFill(future, duty, hol, members);
    setEdits((e) => ({ ...e, ...add }));
    const n = Object.keys(add).length;
    const hd = future.filter((c) => c.k.skip && !duty[c.k.key + '|we']).map((c) => c.d.slice(5));
    show([n ? `빈 칸 ${n}개를 채웠어요. 저장을 눌러야 반영돼요.` : blocked.length ? '' : '채울 빈 칸이 없어요',
      extra ? `이어지는 ${extra.slice(0, 10)} 주말 당번(${nameOf(add[extra])})도 함께 정했어요.` : '',
      blocked.length ? `${blocked.length}칸은 그 주에 겹치지 않는 사람이 없어 비워 뒀어요 (${blocked.map((k) => k.slice(5, 10)).join(', ')}).` : '',
      hd.length ? `공휴일(${hd.join(', ')})은 비워 뒀어요. 필요하면 직접 넣어 주세요.` : ''].filter(Boolean).join(' '));
  };
  const save = async () => {
    setBusy(true);
    const up = []; const del = [];
    Object.entries(edits).forEach(([k, v]) => { const [date, s] = k.split('|'); if (v) up.push({ date, slot: s, user_id: v }); else del.push({ date, s }); });
    if (up.length) await supabase.from('duty').upsert(up);
    for (const x of del) await supabase.from('duty').delete().eq('date', x.date).eq('slot', x.s);
    for (const [d, n] of Object.entries(holEdits)) { if (n === null) await supabase.from('holidays').delete().eq('date', d); else await supabase.from('holidays').upsert({ date: d, name: n || '공휴일' }); }
    setBusy(false); setEdits({}); setHolEdits({}); loadDuty(supabase, ym.y, ym.m, 70).then(setBase);
    show('저장했어요 · Room 달력에 반영돼요');
  };
  const dirty = Object.keys(edits).length + Object.keys(holEdits).length;
  return (
    <Page theme="room">
      <Header title="당번 편성" back="/room" theme="room" right={<span style={{ fontSize: 12, fontWeight: 700, padding: '4px 8px', borderRadius: 6, background: '#D9C8F0', color: '#3E3357' }}>관리자</span>} />
      <div style={{ background: '#FFFFFF', borderRadius: 18, padding: '12px 10px 14px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <Btn theme="room" kind="dashed" onClick={fill} style={{ height: 40, fontSize: 13, margin: '0 6px' }}>빈 날짜를 순서대로 채우기</Btn>
        {exNotes.map((m) => <div key={m.id} style={{ margin: '0 6px', display: 'flex', gap: 6, fontSize: 12, color: '#5F6458', lineHeight: 1.45 }}><span style={{ flexShrink: 0, fontSize: 11, fontWeight: 700, padding: '1px 6px', borderRadius: 5, background: '#EFEFE8' }}>당번 제외</span><span>{m.name} · {m.no_duty_until ? m.no_duty_until + '까지 순서 채우기에서 건너뛰어요 (그 뒤엔 자동으로 다시 들어가요)' : '순서 채우기에서 건너뛰어요'}. 직접 넣을 수는 있어요.</span></div>)}
        <DutyCalendar y={ym.y} m={ym.m} duty={duty} hol={hol} meId={me.id} nameOf={nameOf} selected={sel} onPick={(c) => { setSel(c.d); setSlot(slotsOf(c.k)[0]); }}
          onMonth={(n) => { if (dirty && !confirm('저장하지 않은 변경이 있어요. 다른 달로 갈까요?')) return; const t = new Date(ym.y, ym.m + n, 1); setYm({ y: t.getFullYear(), m: t.getMonth() }); }} />
      </div>
      <Flash text={flash} tone="#E3E8DA" />
      {cell && (
        <div style={{ background: '#FFFFFF', borderRadius: 18, padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 15, fontWeight: 700 }}>{cell.d}{cell.end !== cell.d ? '–' + cell.end.slice(8) + ' · 주말' : cell.k.kind === 'hol' ? ' · 공휴일' : ''}</span>
            {cell.k.kind !== 'we' && <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>공휴일<Switch theme="room" on={cell.k.kind === 'hol'} label="공휴일" onChange={(v) => setHolEdits((h) => ({ ...h, [cell.d]: v ? '공휴일' : null }))} /></label>}
          </div>
          {cell.k.kind === 'hol' && holEdits[cell.d] !== undefined && holEdits[cell.d] !== null && <Input aria-label="공휴일 이름" placeholder="공휴일 이름 (예: 설날)" value={holEdits[cell.d] === '공휴일' ? '' : holEdits[cell.d]} onChange={(e) => setHolEdits((h) => ({ ...h, [cell.d]: e.target.value || '공휴일' }))} />}
          {slots.map((s) => { const on = s === curSlot; const who = duty[cell.k.key + '|' + s]; return (
            <button key={s} type="button" role="radio" aria-checked={on ? 'true' : 'false'} onClick={() => setSlot(s)} style={{ display: 'flex', alignItems: 'center', gap: 12, height: 52, padding: '0 14px', borderRadius: 12, font: 'inherit', color: '#4A5A43', cursor: 'pointer', background: '#FFF', border: on ? '2px solid #4A5A43' : '1px solid #DDE2D3' }}>
              <span style={{ fontSize: 12, fontWeight: 700, padding: '4px 10px', borderRadius: 8, background: s === 'pm' ? '#C9D3BC' : '#EEF0E8' }}>{slotLabel(cell.k, s)}</span>
              <span style={{ flex: 1, textAlign: 'left', fontSize: 15, fontWeight: 700 }}>{who ? nameOf(who) : '담당자 선택'}</span>
              <span style={{ fontSize: 12, color: '#5F6458' }}>{s === 'we' ? '하루 1명' : SLOT_TIME[s]}</span>
            </button>); })}
          <div style={{ fontSize: 13, fontWeight: 700 }}>{slotLabel(cell.k, curSlot)} 담당자</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 }}>
            {[...members, { id: '', name: '비우기' }].map((m) => {
              const k = cell.k.key + '|' + curSlot; const on = m.id && duty[k] === m.id; const ex = m.id && excluded(m, cell.d); const clash = m.id && !ex && !on ? weekClash(duty, hol, m.id, cell.k.key, curSlot) : null;
              return <button key={m.id || 'none'} type="button" aria-pressed={on ? 'true' : 'false'} onClick={() => setEdits((e) => ({ ...e, [k]: m.id }))}
                style={{ height: 44, borderRadius: 10, font: 'inherit', fontSize: ex || clash ? 13 : 14, fontWeight: 700, cursor: 'pointer', minWidth: 0, overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis',
                  ...(on ? { border: 'none', background: '#4A5A43', color: '#FFF' } : !m.id ? { border: '1px dashed #B9C2AC', background: 'transparent', color: '#5F6458' } : ex || clash ? { border: '1px solid #E3E5DC', background: '#EFEFE8', color: '#7A7F72' } : { border: '1px solid #DDE2D3', background: '#FFF', color: '#4A5A43' }) }}>
                {clash ? m.name + (cell.k.kind === 'we' ? ' · 평일' : ' · 주말') : m.id === me.id ? m.name + ' (나)' : ex ? m.name + ' · 제외' : m.name}</button>;
            })}
          </div>
          {(() => { const w = duty[cell.k.key + '|' + curSlot]; const c = w && weekClash(duty, hol, w, cell.k.key, curSlot); return c ? <div role="alert" style={{ fontSize: 12, lineHeight: 1.45, color: '#A3361F', fontWeight: 700 }}>{nameOf(w)}님은 같은 주 {c} {cell.k.kind === 'we' ? '당번' : '주말 당번'}이기도 해요</div> : null; })()}
          <div style={{ fontSize: 12, lineHeight: 1.45, color: '#5F6458' }}>{cell.k.skip ? '공휴일은 순서 채우기에서 빠져요. 당번이 필요하면 직접 넣어 주세요.' : cell.k.kind === 'we' ? '"평일" 표시: 같은 주 월~금 당번인 사람' : '"주말" 표시: 같은 주 주말 당번인 사람'}</div>
        </div>
      )}
      <Btn theme="room" onClick={save} disabled={busy || !dirty}>{dirty ? `저장 (${dirty})` : '저장'}</Btn>
    </Page>
  );
}
export default function P() { return <Guard theme="room" admin><Duty /></Guard>; }
