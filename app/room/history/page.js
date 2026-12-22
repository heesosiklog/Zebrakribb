'use client';
import { useEffect, useState } from 'react';
import { supabase } from '../../../lib/supabase';
import { useAuth } from '../../../lib/auth';
import Guard from '../../../lib/guard';
import { Page, Header, Tabs, List, Loading, Empty } from '../../../lib/ui';
import { today, addDays, hm, dateOf, diffDays, DOW, dow } from '../../../lib/date';
import { dayKind, slotsOf, slotLabel } from '../../../lib/room';

function History() {
  const { nameOf } = useAuth();
  const [tab, setTab] = useState('feed');
  const [d, setD] = useState(null);
  useEffect(() => {
    const from = addDays(today(), -30);
    Promise.all([
      supabase.from('duty').select('*').gte('date', addDays(from, -1)).lte('date', today()),
      supabase.from('feeding_done').select('*').gte('date', addDays(from, -1)),
      supabase.from('holidays').select('*').gte('date', addDays(from, -4)),
      supabase.from('filter_changes').select('*').order('done_at', { ascending: false }).limit(60)
    ]).then(([a, b, c, e]) => setD({ duty: a.data || [], done: b.data || [], hol: c.data || [], filter: e.data || [] }));
  }, []);
  if (!d) return <Page theme="room"><Header title="기록" back="/room" theme="room" /><Loading /></Page>;
  const hol = {}; d.hol.forEach((h) => { hol[h.date] = h.name; });
  const days = []; const seen = new Set();
  for (let i = 0; i <= 30; i++) { const day = addDays(today(), -i); const k = dayKind(day, hol); if (seen.has(k.key)) continue; seen.add(k.key); days.push({ day, k }); }
  const who = (key, s) => (d.duty.find((r) => r.date === key && r.slot === s) || {}).user_id;
  const done = (key, s) => d.done.find((r) => r.date === key && r.slot === s);
  return (
    <Page theme="room">
      <Header title="기록" back="/room" theme="room" />
      <Tabs theme="room" value={tab} onChange={setTab} options={[{ v: 'feed', l: '먹이 주기' }, { v: 'filter', l: '필터 교체' }]} />
      {tab === 'feed' ? <List>{days.map(({ day, k }) => (
        <div key={k.key} style={{ background: '#FFF', borderRadius: 14, padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{ fontSize: 13, fontWeight: 700 }}>{k.key}{k.kind === 'we' ? ' 주말' : ' (' + DOW[dow(day)] + ')'}{k.kind === 'hol' ? ' · ' + k.name : ''}</div>
          {slotsOf(k).map((s) => { const x = done(k.key, s); const w = who(k.key, s); const late = !x && !!w && (k.key < today() || s === 'am'); return (
            <div key={s} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
              <span><span style={{ color: '#5F6458' }}>{slotLabel(k, s)}</span> {nameOf(who(k.key, s)) || (k.skip ? '편성 없음' : '미정')}</span>
              <span style={{ fontWeight: 700, color: x ? '#4A5A43' : late ? '#B4472F' : '#5F6458' }}>{x ? '완료 ' + hm(x.done_at) + (x.user_id !== w ? ' · ' + nameOf(x.user_id) : '') : late ? '미완료' : w ? '대기' : '—'}</span>
            </div>); })}
        </div>))}</List>
      : !d.filter.length ? <Empty text="필터 교체 기록이 없어요" /> : <List>{d.filter.map((f, i) => { const prev = d.filter[i + 1]; return (
        <div key={f.id} style={{ background: '#FFF', borderRadius: 14, padding: '12px 14px', display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
          <span><b>{dateOf(f.done_at)}</b> {hm(f.done_at)} · {nameOf(f.user_id)}</span>
          <span style={{ color: '#5F6458' }}>{prev ? diffDays(dateOf(prev.done_at), dateOf(f.done_at)) + '일 만' : ''}</span>
        </div>); })}</List>}
    </Page>
  );
}
export default function P() { return <Guard theme="room"><History /></Guard>; }
