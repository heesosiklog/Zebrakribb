'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import Guard from '../../lib/guard';
import { Page, Header, Tag, Icon, Btn, Confirm } from '../../lib/ui';
import { DutyCalendar, loadDuty } from '../../lib/dutycal';
import { dayKind, slotsOf, slotLabel, SLOT_TIME, noticeWhen } from '../../lib/room';
import { today, hm, dateOf, when } from '../../lib/date';


function Room() {
  const { me, isAdmin, hasLab, nameOf } = useAuth();
  const router = useRouter();
  const [notices, setNotices] = useState([]);
  const [open, setOpen] = useState(0);
  const [swaps, setSwaps] = useState([]);
  const [cal, setCal] = useState({ y: new Date().getFullYear(), m: new Date().getMonth(), duty: {}, hol: {} });
  const [done, setDone] = useState({});
  const [filter, setFilter] = useState(null);
  const [undo, setUndo] = useState(null);
  const td = today();

  useEffect(() => { if (!hasLab && !me.onboarded) router.replace('/onboarding'); }, [hasLab, me, router]);
  const loadToday = async () => {
    const [{ data: f }, { data: fl }] = await Promise.all([
      supabase.from('feeding_done').select('*').eq('date', dayKind(td, cal.hol).key),
      supabase.from('filter_changes').select('*').order('done_at', { ascending: false }).limit(1)
    ]);
    const d = {}; (f || []).forEach((r) => { d[r.slot] = r; }); setDone(d); setFilter((fl || [])[0] || null);
  };
  useEffect(() => {
    supabase.from('room_notices').select('*').eq('show_main', true).or(`date.gte.${td},date.is.null`).order('date', { ascending: true }).limit(3).then(({ data }) => setNotices(data || []));
    supabase.from('room_issues').select('id', { count: 'exact', head: true }).neq('status', '해결').then(({ count }) => setOpen(count || 0));
    supabase.from('swap_requests').select('*').eq('status', '대기').neq('from_user', me.id).or(`to_user.eq.${me.id},to_user.is.null`).then(({ data }) => setSwaps(data || []));
  }, []);
  useEffect(() => { loadDuty(supabase, cal.y, cal.m).then((r) => setCal((c) => ({ ...c, ...r }))); }, [cal.y, cal.m]);
  useEffect(() => { loadToday(); }, [cal.hol]);

  const k = dayKind(td, cal.hol);
  const isThisMonth = cal.y === new Date().getFullYear() && cal.m === new Date().getMonth();
  const [todayDuty, setTodayDuty] = useState({});
  useEffect(() => { supabase.from('duty').select('*').eq('date', k.key).then(({ data }) => { const o = {}; (data || []).forEach((r) => { o[r.slot] = r.user_id; }); setTodayDuty(o); }); }, [k.key]);

  const markDone = async (s) => {
    if (done[s]) { if (done[s].user_id === me.id || isAdmin) { await supabase.from('feeding_done').delete().eq('date', k.key).eq('slot', s); loadToday(); } return; }
    await supabase.from('feeding_done').insert({ date: k.key, slot: s }); loadToday();
  };
  const changeFilter = async () => {
    if (filter && dateOf(filter.done_at) === td && filter.user_id === me.id) { setUndo(filter); return; }
    await supabase.from('filter_changes').insert({}); loadToday();
  };
  const tile = { background: '#FFFFFF', borderRadius: 14, minHeight: 72, padding: '10px 6px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 6, color: '#4A5A43', fontSize: 13, fontWeight: 500, textDecoration: 'none', position: 'relative' };
  const ic = (el) => <span style={{ width: 32, height: 32, borderRadius: 10, background: '#EEF0E8', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>{el}</span>;
  const sw = swaps[0];
  return (
    <Page theme="room">
      <Header title="Zebrafish Room" back={hasLab ? '/' : null} theme="room" icons />
      <div style={{ background: '#FFFFFF', border: '1px solid #DDE2D3', borderRadius: 14, padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 6 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ fontSize: 12, fontWeight: 700 }}>공지사항</div>
          <Link href="/room/notices" style={{ fontSize: 12, padding: '6px 0 6px 8px' }}>전체 보기</Link>
        </div>
        {notices.length ? notices.map((n) => (
          <Link key={n.id} href={`/room/notices/${n.id}`} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', padding: '8px 0', textDecoration: 'none' }}>
            <Tag k={n.kind} />
            <span style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}><span style={{ fontSize: 14, fontWeight: 700 }}>{n.title}</span><span style={{ fontSize: 12, color: '#5F6458' }}>{[noticeWhen(n), n.body.split('\n')[0]].filter(Boolean).join(' · ').slice(0, 60)}</span></span>
          </Link>
        )) : <div style={{ fontSize: 13, color: '#5F6458', padding: '6px 0' }}>다가오는 공지가 없어요</div>}
      </div>
      <nav aria-label="메뉴" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 }}>
        <Link href="/room/guide" style={tile}>{ic(Icon.doc('#6B7F5E'))}<span>매뉴얼</span></Link>
        <Link href="/room/issues" style={tile}>{ic(<>{Icon.warn('#6B7F5E')}{open > 0 && <span aria-label={`미해결 ${open}건`} style={{ position: 'absolute', top: -6, right: -8, minWidth: 18, height: 18, borderRadius: 9, background: '#B4472F', color: '#FFF', fontSize: 11, fontWeight: 700, lineHeight: '18px', textAlign: 'center', padding: '0 4px' }}>{open}</span>}</>)}<span>문제 신고</span></Link>
        <Link href="/room/lines" style={tile}>{ic(Icon.fish('#6B7F5E', 18))}<span>계통</span></Link>
      </nav>
      {sw && (
        <Link href={`/room/swap/${sw.id}`} style={{ background: '#F1EAFA', borderRadius: 14, padding: '12px 14px', display: 'flex', alignItems: 'center', gap: 12, color: '#3E3357', textDecoration: 'none' }}>
          {Icon.swap('#3E3357')}
          <span style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}><span style={{ fontSize: 14, fontWeight: 700 }}>교대 요청 {swaps.length}건</span><span style={{ fontSize: 12, color: '#5F5478' }}>{nameOf(sw.from_user)} · {sw.my_date} {sw.my_slot === 'am' ? '오전' : sw.my_slot === 'pm' ? '오후' : ''}{sw.mode === 'swap' && sw.their_date ? ' ↔ ' + sw.their_date : ''}</span></span>
          {Icon.chev('#3E3357')}
        </Link>
      )}
      <div style={{ background: '#FFFFFF', borderRadius: 18, padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ fontSize: 14, fontWeight: 500 }}>오늘의 먹이 주기 · {td}</div>
          <Link href="/room/history" style={{ fontSize: 13, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 2, padding: '6px 0 6px 8px' }}>기록{Icon.chev('#4A5A43')}</Link>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${slotsOf(k).length}, minmax(0, 1fr))`, gap: 8 }}>
          {slotsOf(k).map((s) => {
            const who = todayDuty[s]; const d = done[s]; const pm = s === 'pm';
            return (
              <div key={s} style={{ background: pm ? '#C9D3BC' : '#EEF0E8', color: pm ? '#3A4733' : '#4A5A43', borderRadius: 12, padding: 12, display: 'flex', flexDirection: 'column', gap: 8, boxShadow: who === me.id ? 'inset 0 0 0 2px #9C86C4' : 'none' }}>
                <span style={{ fontSize: 12 }}>{slotLabel(k, s)} · {SLOT_TIME[s]}</span>
                <span style={{ fontSize: 20, fontWeight: 700 }}>{who ? nameOf(who) : k.skip ? '편성 없음' : '미정'}</span>
                <button type="button" onClick={() => markDone(s)} aria-pressed={d ? 'true' : 'false'} style={{ height: 36, border: 'none', borderRadius: 8, font: 'inherit', fontSize: 13, fontWeight: 700, cursor: 'pointer', background: d ? '#FFFFFF' : '#4A5A43', color: d ? '#4A5A43' : '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
                  {d ? <>{Icon.check('#4A5A43')}{hm(d.done_at)} {nameOf(d.user_id)}</> : '완료'}
                </button>
              </div>
            );
          })}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, borderTop: '1px solid #EEF0E8', paddingTop: 10 }}>
          <span style={{ display: 'flex', flexDirection: 'column', gap: 2 }}><span style={{ fontSize: 13, fontWeight: 700 }}>필터 교체</span><span style={{ fontSize: 12, color: '#5F6458' }}>{filter ? '최근 교체 ' + when(filter.done_at) + ' · ' + nameOf(filter.user_id) : '기록 없음'}</span></span>
          <button type="button" onClick={changeFilter} style={{ height: 36, padding: '0 14px', borderRadius: 8, border: '1px solid #4A5A43', background: '#FFFFFF', color: '#4A5A43', font: 'inherit', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>{filter && dateOf(filter.done_at) === td && filter.user_id === me.id ? '교체함 ✓' : '교체'}</button>
        </div>
      </div>
      <div style={{ background: '#FFFFFF', borderRadius: 18, padding: '12px 10px 14px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <DutyCalendar y={cal.y} m={cal.m} duty={cal.duty} hol={cal.hol} meId={me.id} nameOf={nameOf}
          onMonth={(n) => setCal((c) => { const t = new Date(c.y, c.m + n, 1); return { ...c, y: t.getFullYear(), m: t.getMonth() }; })} />
        <div style={{ display: 'grid', gridTemplateColumns: isAdmin ? '1fr 1fr' : '1fr', gap: 8 }}>
          {isAdmin && <Btn theme="room" kind="secondary" href="/room/duty" style={{ height: 44, fontSize: 14 }}>{Icon.edit('#4A5A43')}당번 편성</Btn>}
          <Btn theme="room" kind="secondary" href="/room/swap" style={{ height: 44, fontSize: 14 }}>{Icon.swap('#4A5A43')}교대 요청</Btn>
        </div>
      </div>
      <Confirm open={!!undo} title="필터 교체 기록을 취소할까요?" body={undo ? when(undo.done_at) + ' 기록을 지워요.' : ''} okLabel="취소하기" onCancel={() => setUndo(null)} onOk={async () => { await supabase.from('filter_changes').delete().eq('id', undo.id); setUndo(null); loadToday(); }} />
    </Page>
  );
}
export default function P() { return <Guard theme="room"><Room /></Guard>; }
