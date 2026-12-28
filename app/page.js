'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import Guard from '../lib/guard';
import { Page, HeaderIcons, Icon } from '../lib/ui';
import { today, greeting, addDays } from '../lib/date';
import { dayKind, slotsOf, slotLabel } from '../lib/room';
import { expand, overrideMap } from '../lib/lab';

function Home() {
  const { me, hasLab, nameOf } = useAuth();
  const router = useRouter();
  const [duty, setDuty] = useState('');
  const [labCount, setLabCount] = useState(null);
  useEffect(() => { if (!hasLab) router.replace('/room'); else if (!me.onboarded) router.replace('/onboarding'); }, [hasLab, me, router]);
  useEffect(() => {
    const d = today();
    (async () => {
      const { data: hols } = await supabase.from('holidays').select('*').gte('date', addDays(d, -4)).lte('date', addDays(d, 4));
      const hol = {}; (hols || []).forEach((h) => { hol[h.date] = h.name; });
      const k = dayKind(d, hol);
      const { data } = await supabase.from('duty').select('*').eq('date', k.key);
      const by = {}; (data || []).forEach((r) => { by[r.slot] = r.user_id; });
      setDuty(k.skip && !by.we ? '공휴일 · 편성 없음' : slotsOf(k).map((s) => slotLabel(k, s) + ' ' + (nameOf(by[s]) || '미정')).join(' · '));
      if (hasLab) {
        const { data: ev } = await supabase.from('lab_events').select('*').lte('date', d).or(`repeat.neq.none,date.eq.${d},data->>end_date.gte.${d}`);
        const { data: ov } = await supabase.from('lab_event_overrides').select('*').lte('date', d);
        setLabCount(expand(ev || [], overrideMap(ov), d, d).length);
      }
    })();
  }, [hasLab, nameOf]);
  if (!hasLab) return null;
  const card = (bg) => ({ background: bg, borderRadius: 22, padding: 22, display: 'flex', flexDirection: 'column', gap: 14, minHeight: 196, textDecoration: 'none' });
  return (
    <Page theme="home">
      <header style={{ height: 52, display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 'env(safe-area-inset-top)' }}>
        <div style={{ fontSize: 15, fontWeight: 700, letterSpacing: '0.08em' }}>ZEBRAKRIBB</div>
        <div style={{ display: 'flex', alignItems: 'center' }}><HeaderIcons theme="home" /></div>
      </header>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, padding: '12px 0 8px' }}>
        <div style={{ fontSize: 13, color: '#7A6658' }}>{today()}</div>
        <h1 style={{ margin: 0, fontSize: 26, lineHeight: 1.35 }}>{me.name}님,<br />{greeting()}</h1>
      </div>
      <Link href="/room" style={card('#4A5A43')}>
        <span style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ width: 48, height: 48, borderRadius: 14, background: 'rgba(241,243,232,0.14)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{Icon.fish('#F1F3E8', 28)}</span>{Icon.chev('#F1F3E8')}</span>
        <span style={{ display: 'flex', flexDirection: 'column', gap: 4 }}><span style={{ fontSize: 24, fontWeight: 700, color: '#F1F3E8' }}>Zebrafish Room</span><span style={{ fontSize: 13, color: '#D9C8F0' }}>매뉴얼 · 문제 신고 · 계통</span></span>
        <span style={{ marginTop: 'auto', background: 'rgba(241,243,232,0.12)', borderRadius: 12, padding: '10px 12px', display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: 13 }}><span style={{ color: '#D9C8F0' }}>오늘의 먹이 주기</span><span style={{ fontWeight: 700, color: '#F1F3E8', textAlign: 'right' }}>{duty || '…'}</span></span>
      </Link>
      <Link href="/lab" style={card('#6B5240')}>
        <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}><span style={{ width: 48, height: 48, borderRadius: 14, background: 'rgba(251,235,218,0.14)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{Icon.flask('#FBEBDA', 28)}</span><span style={{ fontSize: 12, fontWeight: 500, color: '#F8BED7', background: 'rgba(248,190,215,0.14)', padding: '4px 10px', borderRadius: 999 }}>팀 전용</span></span>
        <span style={{ display: 'flex', flexDirection: 'column', gap: 4 }}><span style={{ fontSize: 24, fontWeight: 700, color: '#FBEBDA' }}>Zebrafish Lab</span><span style={{ fontSize: 13, color: '#F8BED7' }}>공지사항 · 일정 · 연구 자료</span></span>
        <span style={{ marginTop: 'auto', background: 'rgba(251,235,218,0.12)', borderRadius: 12, padding: '10px 12px', display: 'flex', justifyContent: 'space-between', fontSize: 13 }}><span style={{ color: '#F8BED7' }}>오늘의 일정</span><span style={{ fontWeight: 700, color: '#FBEBDA' }}>{labCount === null ? '…' : labCount + '건'}</span></span>
      </Link>
    </Page>
  );
}
export default function P() { return <Guard><Home /></Guard>; }
