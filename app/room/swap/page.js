'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../../../lib/supabase';
import { useAuth } from '../../../lib/auth';
import Guard from '../../../lib/guard';
import { notify } from '../../../lib/notify';
import { Page, Header, Field, Chips, Btn, Area, Select, Card, Section, List, Row, Empty, Confirm } from '../../../lib/ui';
import { today, addDays, dow, DOW } from '../../../lib/date';

const slotName = (d, s) => (s === 'am' ? '오전' : s === 'pm' ? '오후' : dow(d) === 6 ? '주말' : '공휴일');
const label = (r) => `${r.date} (${DOW[dow(r.date)]}) ${slotName(r.date, r.slot)}`;

function Swap() {
  const { me, members, nameOf } = useAuth();
  const router = useRouter();
  const [mine, setMine] = useState([]); const [all, setAll] = useState([]); const [sent, setSent] = useState([]);
  const [pick, setPick] = useState(''); const [mode, setMode] = useState('give'); const [to, setTo] = useState('');
  const [their, setTheir] = useState(''); const [memo, setMemo] = useState('');
  const [err, setErr] = useState(''); const [cancel, setCancel] = useState(null);
  const load = async () => {
    const { data } = await supabase.from('duty').select('*').gte('date', addDays(today(), -1)).lte('date', addDays(today(), 75)).order('date');
    const rows = (data || []).filter((r) => r.user_id && (r.date >= today() || (r.slot === 'we' && addDays(r.date, 1) >= today())));
    setAll(rows); setMine(rows.filter((r) => r.user_id === me.id));
    const { data: s } = await supabase.from('swap_requests').select('*').eq('from_user', me.id).eq('status', '대기').order('created_at', { ascending: false });
    setSent(s || []);
  };
  useEffect(() => { load(); }, []);
  const others = members.filter((m) => m.id !== me.id);
  const theirList = all.filter((r) => r.user_id === to);
  const send = async () => {
    const m = mine.find((r) => r.date + '|' + r.slot === pick);
    if (!m) return setErr('바꿀 내 당번을 골라 주세요');
    if (mode === 'swap' && !to) return setErr('바꿀 사람을 골라 주세요');
    if (mode === 'swap' && !their) return setErr('내가 대신 맡을 날을 골라 주세요');
    const t = mode === 'swap' ? theirList.find((r) => r.date + '|' + r.slot === their) : null;
    const row = { mode, to_user: to || null, my_date: m.date, my_slot: m.slot, their_date: t ? t.date : null, their_slot: t ? t.slot : null, memo };
    const { data, error } = await supabase.from('swap_requests').insert(row).select().single();
    if (error) return setErr(error.message);
    const text = `${me.name}님의 교대 요청: ${label(m)}${t ? ' ↔ ' + label(t) : ' 대신 맡아 주세요'}`;
    await notify({ members: to ? members.filter((x) => x.id === to) : others, pref: 'swap', space: 'room', kind: '교대 요청', text, link: `/room/swap/${data.id}`, meId: me.id });
    router.replace('/room');
  };
  return (
    <Page theme="room">
      <Header title="교대 요청" back="/room" theme="room" />
      <Field label="바꿀 내 당번">
        {mine.length ? <Select value={pick} onChange={setPick} options={[{ v: '', l: '당번을 골라 주세요' }, ...mine.map((r) => ({ v: r.date + '|' + r.slot, l: label(r) }))]} /> : <Empty text="앞으로 맡은 당번이 없어요" />}
      </Field>
      <Field label="방식"><Chips theme="room" value={mode} onChange={(v) => { setMode(v); if (v === 'swap' && !to && others[0]) setTo(''); setTheir(''); }} options={[{ v: 'give', l: '대신 맡아 주세요' }, { v: 'swap', l: '서로 바꿔요' }]} /></Field>
      <Field label="받을 사람" hint={mode === 'give' && !to ? '누구나: 먼저 수락한 사람이 맡아요' : ''}>
        <Chips theme="room" value={to} onChange={(v) => { setTo(v); setTheir(''); }} options={[...(mode === 'give' ? [{ v: '', l: '누구나' }] : []), ...others.map((m) => ({ v: m.id, l: m.name }))]} />
      </Field>
      {mode === 'swap' && to && <Field label={`${nameOf(to)}님 당번 중 내가 맡을 날`}>
        {theirList.length ? <Select value={their} onChange={setTheir} options={[{ v: '', l: '날짜를 골라 주세요' }, ...theirList.map((r) => ({ v: r.date + '|' + r.slot, l: label(r) }))]} /> : <div style={{ fontSize: 13, color: '#5F6458' }}>{nameOf(to)}님의 남은 당번이 없어요</div>}
      </Field>}
      <Field label="메모"><Area value={memo} onChange={(e) => setMemo(e.target.value)} rows={3} style={{ minHeight: 80 }} /></Field>
      {err && <div role="alert" style={{ color: '#A3361F', fontSize: 13, fontWeight: 700 }}>{err}</div>}
      <Btn theme="room" onClick={send} disabled={!mine.length}>요청 보내기</Btn>
      {sent.length > 0 && <Section title="보낸 요청 (대기 중)"><List>{sent.map((s) => (
        <Row key={s.id} onClick={() => setCancel(s)}>
          <span style={{ display: 'flex', flexDirection: 'column', gap: 2, flexGrow: 1 }}><span style={{ fontWeight: 700, fontSize: 14 }}>{s.my_date} {slotName(s.my_date, s.my_slot)}{s.their_date ? ' ↔ ' + s.their_date : ''}</span><span style={{ fontSize: 12, color: '#5F6458' }}>{s.to_user ? nameOf(s.to_user) + '에게' : '누구나'} · {s.mode === 'swap' ? '서로 바꿔요' : '대신 맡아 주세요'}</span></span>
          <span style={{ fontSize: 13, color: '#A3361F' }}>취소</span>
        </Row>))}</List></Section>}
      <Confirm open={!!cancel} title="이 요청을 취소할까요?" okLabel="요청 취소" onCancel={() => setCancel(null)} onOk={async () => { await supabase.from('swap_requests').update({ status: '취소' }).eq('id', cancel.id); setCancel(null); load(); }} />
    </Page>
  );
}
export default function P() { return <Guard theme="room"><Swap /></Guard>; }
