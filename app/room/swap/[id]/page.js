'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { supabase } from '../../../../lib/supabase';
import { useAuth } from '../../../../lib/auth';
import Guard from '../../../../lib/guard';
import { notify } from '../../../../lib/notify';
import { Page, Header, Card, Btn, Loading, Flash } from '../../../../lib/ui';
import { dow, DOW, when, addDays } from '../../../../lib/date';
import { weekClash } from '../../../../lib/room';

const slotName = (d, s) => (s === 'am' ? '오전' : s === 'pm' ? '오후' : dow(d) === 6 ? '주말' : '공휴일');

function Receive() {
  const { id } = useParams(); const router = useRouter();
  const { me, members, nameOf } = useAuth();
  const [r, setR] = useState(null); const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false); const [warn, setWarn] = useState([]);
  useEffect(() => { supabase.from('swap_requests').select('*').eq('id', id).single().then(({ data }) => setR(data || false)); }, [id]);
  // 수락하면 같은 주에 주말 당번과 평일 당번이 겹치는지 미리 안내 (막지는 않아요)
  useEffect(() => {
    if (!r || r.status !== '대기' || r.from_user === me.id) return;
    const ds = [r.my_date, r.their_date].filter(Boolean).sort(); const a = addDays(ds[0], -10); const b = addDays(ds[ds.length - 1], 10);
    Promise.all([supabase.from('duty').select('*').gte('date', a).lte('date', b), supabase.from('holidays').select('*').gte('date', a).lte('date', b)]).then(([{ data: d }, { data: h }]) => {
      const duty = {}; (d || []).forEach((x) => { duty[x.date + '|' + x.slot] = x.user_id; });
      const hol = {}; (h || []).forEach((x) => { hol[x.date] = x.name; });
      const swap = r.mode === 'swap' && r.their_date;
      duty[r.my_date + '|' + r.my_slot] = me.id; if (swap) duty[r.their_date + '|' + r.their_slot] = r.from_user;
      const out = []; const c1 = weekClash(duty, hol, me.id, r.my_date, r.my_slot); if (c1) out.push([me.id, r.my_date, c1]);
      const c2 = swap ? weekClash(duty, hol, r.from_user, r.their_date, r.their_slot) : null; if (c2) out.push([r.from_user, r.their_date, c2]);
      setWarn(out);
    });
  }, [r, me.id]);
  if (r === null) return <Page theme="room"><Header title="교대 요청" back="/room" theme="room" /><Loading /></Page>;
  if (!r) return <Page theme="room"><Header title="교대 요청" back="/room" theme="room" /><p>요청을 찾을 수 없어요</p></Page>;
  const mineToAnswer = r.status === '대기' && r.from_user !== me.id && (!r.to_user || r.to_user === me.id);
  const accept = async () => {
    setBusy(true);
    const { data: cur } = await supabase.from('swap_requests').select('status').eq('id', id).single();
    if (!cur || cur.status !== '대기') { setMsg('이미 처리된 요청이에요'); setBusy(false); return; }
    await supabase.from('duty').upsert({ date: r.my_date, slot: r.my_slot, user_id: me.id });
    if (r.mode === 'swap' && r.their_date) await supabase.from('duty').upsert({ date: r.their_date, slot: r.their_slot, user_id: r.from_user });
    await supabase.from('swap_requests').update({ status: '수락', accepted_by: me.id }).eq('id', id);
    await notify({ members: members.filter((m) => m.id === r.from_user), pref: 'swap', space: 'room', kind: '교대 수락', text: `${me.name}님이 ${r.my_date} ${slotName(r.my_date, r.my_slot)} 교대를 수락했어요`, link: '/room', meId: me.id });
    router.replace('/room');
  };
  const reject = async () => {
    if (r.to_user === me.id) {
      await supabase.from('swap_requests').update({ status: '거절' }).eq('id', id);
      await notify({ members: members.filter((m) => m.id === r.from_user), pref: 'swap', space: 'room', kind: '교대 거절', text: `${me.name}님이 ${r.my_date} 교대 요청을 거절했어요`, link: '/room/swap', meId: me.id });
    }
    router.replace('/room');
  };
  const line = (l, v) => <div style={{ display: 'flex', gap: 12, padding: '10px 0', borderBottom: '1px solid #F1F3E8' }}><span style={{ width: 64, color: '#5F6458', fontSize: 14 }}>{l}</span><span style={{ fontWeight: 700, fontSize: 15 }}>{v}</span></div>;
  return (
    <Page theme="room">
      <Header title="교대 요청" back="/room" theme="room" />
      <Card>
        <div style={{ fontSize: 13, color: '#5F6458' }}>{nameOf(r.from_user)} · {when(r.created_at)} · {r.mode === 'swap' ? '서로 바꿔요' : '대신 맡아 주세요'}{r.to_user ? '' : ' (누구나)'}</div>
        <div>
          {line('내가 맡음', `${r.my_date} (${DOW[dow(r.my_date)]}) ${slotName(r.my_date, r.my_slot)}`)}
          {r.mode === 'swap' && r.their_date && line('넘겨줌', `${r.their_date} (${DOW[dow(r.their_date)]}) ${slotName(r.their_date, r.their_slot)}`)}
        </div>
        {r.memo && <div style={{ fontSize: 14, lineHeight: 1.6, whiteSpace: 'pre-line', background: '#F1F3E8', borderRadius: 10, padding: 12 }}>{r.memo}</div>}
        {r.status !== '대기' && <div style={{ fontWeight: 700 }}>{r.status}{r.accepted_by ? ' · ' + nameOf(r.accepted_by) : ''}</div>}
      </Card>
      {mineToAnswer && warn.map(([u, x, y]) => <div key={u} role="alert" style={{ background: '#F7E9B8', color: '#6B5310', borderRadius: 12, padding: '10px 12px', fontSize: 13, lineHeight: 1.5 }}>수락하면 {nameOf(u)}님이 같은 주에 평일과 주말 당번을 모두 맡게 돼요 ({[x, y].sort().join(', ')})</div>)}
      <Flash text={msg} />
      {mineToAnswer && <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        <Btn theme="room" kind="secondary" onClick={reject}>{r.to_user ? '거절' : '넘기기'}</Btn>
        <Btn theme="room" onClick={accept} disabled={busy}>수락</Btn>
      </div>}
    </Page>
  );
}
export default function P() { return <Guard theme="room"><Receive /></Guard>; }
