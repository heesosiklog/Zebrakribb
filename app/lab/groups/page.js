'use client';
import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { supabase } from '../../../lib/supabase';
import { useAuth } from '../../../lib/auth';
import Guard from '../../../lib/guard';
import { Page, Header, Card, Btn, Field, Input, Flash, useFlash, Section, List, Confirm, DateInput } from '../../../lib/ui';
import { groupsAt, nextGroupName } from '../../../lib/lab';
import { today } from '../../../lib/date';

function Groups() {
  const q = useSearchParams();
  const { labMembers, nameOf } = useAuth();
  const [cfg, setCfg] = useState(null);
  const [from, setFrom] = useState(q.get('from') && q.get('from') > today() ? q.get('from') : (q.get('from') || today()));
  const [draft, setDraft] = useState([]);
  const [pick, setPick] = useState('');
  const [flash, show] = useFlash();
  const [cancel, setCancel] = useState(null);
  const load = async () => { const { data } = await supabase.from('pgroup_configs').select('*').order('from_date'); setCfg(data || []); return data || []; };
  useEffect(() => { load().then((c) => { const g = groupsAt(c, from).map((x) => ({ name: x.name, members: (x.members || []).slice() })); setDraft(g); setPick((g[0] || {}).name || ''); }); }, []);
  useEffect(() => { if (cfg) { const g = groupsAt(cfg, from).map((x) => ({ name: x.name, members: (x.members || []).slice() })); setDraft(g); if (!g.find((x) => x.name === pick)) setPick((g[0] || {}).name || ''); } }, [from]);
  if (!cfg) return <Page theme="lab"><Header title="발표 그룹 관리" back="/lab/schedule" theme="lab" /></Page>;
  const sorted = draft.slice().sort((a, b) => a.name.localeCompare(b.name));
  const cur = draft.find((g) => g.name === pick);
  const inGroup = (u) => (draft.find((g) => g.members.includes(u)) || {}).name;
  const toggle = (u) => setDraft((D) => D.map((g) => (g.name === pick ? { ...g, members: g.members.includes(u) ? g.members.filter((x) => x !== u) : [...g.members, u] } : { ...g, members: g.members.filter((x) => x !== u) })));
  const add = () => { const n = nextGroupName(draft.map((g) => g.name)); setDraft([...draft, { name: n, members: [] }]); setPick(n); };
  const remove = () => { const rest = draft.filter((g) => g.name !== pick); setDraft(rest); setPick((rest[0] || {}).name || ''); };
  const unassigned = labMembers.filter((m) => !inGroup(m.id));
  const save = async () => {
    const { error } = await supabase.from('pgroup_configs').upsert({ from_date: from, groups: sorted });
    if (error) { show(error.message); return; }
    await load(); show(`${from}부터 적용돼요. 지난 발표는 그대로예요.`);
  };
  const scheduled = cfg.filter((c) => c.from_date > today());
  return (
    <Page theme="lab">
      <Header title="발표 그룹 관리" back="/lab/schedule" theme="lab" />
      <div style={{ fontSize: 14, color: '#5C4A3D', lineHeight: 1.55 }}>그룹을 누른 뒤 아래에서 멤버를 넣고 빼세요. 다른 그룹 사람을 누르면 이 그룹으로 옮겨져요.</div>
      <Flash text={flash} />
      <List>{sorted.map((g) => { const on = g.name === pick; return (
        <button key={g.name} type="button" aria-pressed={on ? 'true' : 'false'} onClick={() => setPick(g.name)} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 14, borderRadius: 14, border: on ? '2px solid #6B5240' : '1px solid #EADBD3', background: '#FFF', font: 'inherit', color: 'inherit', textAlign: 'left', cursor: 'pointer' }}>
          <span style={{ fontWeight: 700, fontSize: 16, width: 44 }}>{g.name}</span>
          <span style={{ fontSize: 14, color: g.members.length ? '#3E2F24' : '#7A6658' }}>{g.members.length ? g.members.map(nameOf).join(', ') : '멤버 없음 (순서에서 건너뜀)'}</span>
        </button>); })}</List>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        <Btn theme="lab" kind="dashed" onClick={add} style={{ height: 44, fontSize: 14 }}>+ 그룹 추가</Btn>
        <Btn theme="lab" kind="dangerOutline" onClick={remove} disabled={!cur} style={{ height: 44, fontSize: 14 }}>{cur ? cur.name + ' 삭제' : '그룹 삭제'}</Btn>
      </div>
      {cur && <Card>
        <div style={{ fontSize: 14, fontWeight: 700 }}>{cur.name} 멤버</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {labMembers.map((m) => { const on = cur.members.includes(m.id); const other = !on && inGroup(m.id); return (
            <button key={m.id} type="button" role="checkbox" aria-checked={on ? 'true' : 'false'} onClick={() => toggle(m.id)} style={{ height: 40, padding: '0 14px', borderRadius: 999, font: 'inherit', fontSize: 14, fontWeight: 700, cursor: 'pointer', border: on ? 'none' : '1px solid #EADBD3', background: on ? '#6B5240' : '#FFF', color: on ? '#FFF' : '#3E2F24' }}>{m.name}{other ? ` (${other})` : ''}</button>); })}
        </div>
      </Card>}
      {unassigned.length > 0 && <div style={{ background: '#F7E9B8', color: '#6B5310', borderRadius: 12, padding: '10px 12px', fontSize: 13, lineHeight: 1.5 }}>그룹 없는 Lab 멤버: {unassigned.map((m) => m.name).join(', ')}</div>}
      <Field label="적용 시작일" hint="이 날 미팅부터 새 구성으로 발표해요. 순서는 직전 발표 그룹의 다음 그룹부터 이어져요."><DateInput theme="lab" label="적용 시작일" value={from} onChange={(v) => setFrom(v)} clearable={false} /></Field>
      <Btn theme="lab" onClick={save}>저장</Btn>
      {scheduled.length > 0 && <Section title="예정된 변경"><List>{scheduled.map((c) => (
        <div key={c.from_date} style={{ background: '#FFF', borderRadius: 14, padding: '12px 14px', display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ display: 'flex', flexDirection: 'column', gap: 3, flexGrow: 1, minWidth: 0 }}><b style={{ fontSize: 14 }}>{c.from_date}부터</b><span style={{ fontSize: 12, color: '#7A6658' }}>{(c.groups || []).map((g) => g.name + ' ' + (g.members || []).map(nameOf).join('·')).join(' / ')}</span></span>
          <button type="button" onClick={() => setCancel(c)} style={{ border: 'none', background: 'transparent', font: 'inherit', color: '#A3361F', fontSize: 14, padding: 8, cursor: 'pointer' }}>취소</button>
        </div>))}</List></Section>}
      <Confirm open={!!cancel} title="예정된 변경을 취소할까요?" body={cancel ? cancel.from_date + '부터 적용하려던 구성을 지워요.' : ''} okLabel="변경 취소" onCancel={() => setCancel(null)} onOk={async () => { await supabase.from('pgroup_configs').delete().eq('from_date', cancel.from_date); setCancel(null); await load(); show('예정된 변경을 취소했어요'); }} />
    </Page>
  );
}
export default function P() { return <Guard theme="lab" lab><Suspense><Groups /></Suspense></Guard>; }
