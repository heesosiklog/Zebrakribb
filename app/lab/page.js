'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import Guard from '../../lib/guard';
import { Page, Header, Tag, Icon } from '../../lib/ui';
import { loadLab, isLow, chipLabel } from '../../lib/labdata';
import { presentersOf, groupByDay, spanLanes, barPart, isSpan, endOf } from '../../lib/lab';
import { loadAgenda, agendaHref } from '../../lib/agenda';
import { monthGrid, addDays, today, ym, pad, dow } from '../../lib/date';
import { noticeWhen } from '../../lib/room';
import { tagColor } from '../../lib/theme';


function Lab() {
  const { nameOf } = useAuth();
  const now = new Date();
  const [mo, setMo] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const [lab, setLab] = useState(null);
  const [notice, setNotice] = useState(null);
  const [res, setRes] = useState([]);
  const [sel, setSel] = useState(today());
  const [meet, setMeet] = useState(null); // 다음 랩미팅 {occ, items}
  useEffect(() => {
    loadLab(today(), addDays(today(), 60)).then(async (l) => { const occ = l.list.find((e) => e.type === '미팅' && e.data.meetKind === '랩미팅'); if (occ) setMeet({ occ, items: await loadAgenda(occ.id, occ.date) }); }).catch(() => {});
  }, []);
  useEffect(() => {
    supabase.from('lab_notices').select('*').or(`date.gte.${today()},date.is.null`).order('created_at', { ascending: false }).limit(1).then(({ data }) => setNotice((data || [])[0] || null));
    supabase.from('lab_resources').select('id,name,qty,low_at,order_info,category').then(({ data }) => setRes(data || []));
  }, []);
  useEffect(() => { const from = ym(mo.y, mo.m) + '-01'; const to = ym(mo.y, mo.m) + '-' + pad(new Date(mo.y, mo.m + 1, 0).getDate()); loadLab(from, to).then(setLab); }, [mo.y, mo.m]);
  const low = res.filter(isLow); const ordering = low.filter((r) => r.order_info); const needOrder = low.filter((r) => !r.order_info);
  const cells = monthGrid(mo.y, mo.m); const td = today();
  const mFrom = ym(mo.y, mo.m) + '-01'; const mTo = ym(mo.y, mo.m) + '-' + pad(new Date(mo.y, mo.m + 1, 0).getDate());
  const byDay = groupByDay(lab ? lab.list : [], mFrom, mTo); const lanes = spanLanes(lab ? lab.list : []);
  // 한 칸에 두 줄: 여러 날 일정은 정해진 줄에, 나머지는 빈 줄에
  const slotsFor = (evs) => { const s = [null, null]; evs.forEach((e) => { if (isSpan(e) && lanes[e.key] < 2) s[lanes[e.key]] = e; }); evs.filter((e) => !isSpan(e)).forEach((e) => { const i = s.indexOf(null); if (i >= 0) s[i] = e; }); return s; };
  const dayList = byDay[sel] || [];
  const tile = { background: '#FFFFFF', borderRadius: 14, minHeight: 72, padding: '10px 6px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 6, color: '#3E2F24', fontSize: 13, fontWeight: 500, textDecoration: 'none' };
  const ic = (el) => <span style={{ width: 32, height: 32, borderRadius: 10, background: '#F6DDE6', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{el}</span>;
  return (
    <Page theme="lab">
      <Header title="Zebrafish Lab" back="/" theme="lab" icons />
      <div style={{ background: '#FFFFFF', border: '1px solid #F6DDE6', borderRadius: 14, padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 6 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><div style={{ fontSize: 12, fontWeight: 700, color: '#6B5240' }}>공지사항</div><Link href="/lab/notices" style={{ fontSize: 12, color: '#6B5240', padding: '6px 0 6px 8px' }}>전체 보기</Link></div>
        {notice ? <Link href={`/lab/notices/${notice.id}`} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', textDecoration: 'none' }}><Tag k={notice.kind} /><span style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}><span style={{ fontSize: 14, fontWeight: 700 }}>{notice.title}</span><span style={{ fontSize: 12, color: '#7A6658' }}>{[noticeWhen(notice), notice.body.split('\n')[0]].filter(Boolean).join(' · ').slice(0, 70)}</span></span></Link> : <div style={{ fontSize: 13, color: '#7A6658' }}>새 공지가 없어요</div>}
      </div>
      {meet && <Link href={agendaHref(meet.occ)} style={{ background: '#FFFFFF', borderRadius: 14, padding: 14, display: 'flex', flexDirection: 'column', gap: 10, textDecoration: 'none' }}>
        <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}><span style={{ fontSize: 14, fontWeight: 700 }}>{meet.occ.date === td ? '오늘 랩미팅' : '다음 랩미팅'}</span><span style={{ fontSize: 13, color: '#7A6658' }}>{meet.occ.date}{meet.occ.start_time ? ' ' + meet.occ.start_time : ''}</span></span>
        {meet.items.length > 0 && <span style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>{meet.items.slice(0, 3).map((x) => <span key={x.id} style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}><Tag k={x.kind} /><span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: x.done ? '#7A6658' : 'inherit' }}>{x.text}</span></span>)}</span>}
        <span style={{ height: 44, borderRadius: 10, background: '#F7EDE8', color: '#6B5240', fontSize: 14, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{meet.items.length ? `안건 ${meet.items.length}건 보기 · 적기` : '안건 적기'}</span>
      </Link>}
      <nav aria-label="메뉴" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 }}>
        <Link href="/lab/notices" style={tile}>{ic(Icon.mega('#6B5240'))}<span>공지사항</span></Link>
        <Link href="/lab/schedule" style={tile}>{ic(Icon.cal('#6B5240'))}<span>일정</span></Link>
        <Link href="/lab/resources" style={tile}>{ic(Icon.book('#6B5240'))}<span>연구 자료</span></Link>
      </nav>
      {low.length > 0 && (
        <Link href="/lab/resources?low=1" style={{ display: 'flex', alignItems: 'center', gap: 10, minHeight: 52, padding: '10px 14px', borderRadius: 14, background: '#F6D3D0', color: '#8A2A22', textDecoration: 'none' }}>
          <span style={{ width: 24, height: 24, borderRadius: 12, background: '#A3361F', color: '#FFF', fontSize: 13, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>!</span>
          <span style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0, flexGrow: 1 }}><span style={{ fontSize: 14, fontWeight: 700 }}>재고 부족 {low.length}건{ordering.length ? <span style={{ fontWeight: 500 }}> · 주문 중 {ordering.length}건</span> : null}</span><span style={{ fontSize: 12, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{needOrder.length ? '주문 필요: ' + needOrder.map((r) => r.name).join(', ') : '모두 주문했어요'}</span></span>
          {Icon.chev('#8A2A22')}
        </Link>
      )}
      <div style={{ background: '#FFFFFF', borderRadius: 18, padding: '12px 10px 14px', display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <button type="button" aria-label="이전 달" onClick={() => setMo((x) => { const t = new Date(x.y, x.m - 1, 1); return { y: t.getFullYear(), m: t.getMonth() }; })} style={navBtn}>{Icon.left('#3E2F24')}</button>
          <div style={{ fontSize: 15, fontWeight: 700 }}>{ym(mo.y, mo.m)} 일정</div>
          <button type="button" aria-label="다음 달" onClick={() => setMo((x) => { const t = new Date(x.y, x.m + 1, 1); return { y: t.getFullYear(), m: t.getMonth() }; })} style={navBtn}>{Icon.right('#3E2F24')}</button>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', fontSize: 11, textAlign: 'center', color: '#7A6658' }}>{['월', '화', '수', '목', '금', '토', '일'].map((d) => <span key={d}>{d}</span>)}</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 2 }}>
          {cells.map((d, i) => {
            if (!d) return <span key={i} />;
            const evs = byDay[d] || []; const on = d === sel; const slots = slotsFor(evs); const more = evs.length - slots.filter(Boolean).length; const isT = d === td; const sun = dow(d) === 0;
            return (
              <button key={d} type="button" onClick={() => setSel(d)} aria-label={`${d} 일정 ${evs.length}건`} style={{ minHeight: 58, border: 'none', borderRadius: 8, padding: '4px 1px', background: on ? '#F7EDE8' : 'transparent', boxShadow: on ? 'inset 0 0 0 1.5px #6B5240' : 'none', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, cursor: 'pointer', font: 'inherit', minWidth: 0 }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <span style={{ width: 22, height: 22, borderRadius: 11, fontSize: 12, fontWeight: isT ? 700 : 500, display: 'flex', alignItems: 'center', justifyContent: 'center', background: isT ? '#6B5240' : 'transparent', color: isT ? '#FFF' : sun ? '#B4472F' : '#3E2F24' }}>{Number(d.slice(8))}</span>
                  {more > 0 && <span style={{ fontSize: 9, fontWeight: 700, color: '#6B5240' }}>+{more}</span>}
                </span>
                {slots.map((e, k) => { if (!e) return <span key={k} style={{ height: 14 }} />; const c = tagColor(e.type);
                  if (isSpan(e)) { const b = barPart(e, d, mFrom, mTo); return <span key={e.key} style={{ position: 'relative', alignSelf: 'stretch', height: 14, flexShrink: 0, background: c.bg, margin: `0 ${b.last ? 0 : -2}px 0 ${b.first ? 0 : -2}px`, borderRadius: `${b.first ? 4 : 0}px ${b.last ? 4 : 0}px ${b.last ? 4 : 0}px ${b.first ? 4 : 0}px` }}>{b.label && <span style={{ position: 'absolute', zIndex: 1, left: 0, top: 0, width: `calc(${b.cells * 100}% - 2px)`, padding: '0 3px', boxSizing: 'border-box', fontSize: 9, fontWeight: 700, lineHeight: '14px', color: c.fg, textAlign: 'left', overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis', pointerEvents: 'none' }}>{e.title || chipLabel(e)}</span>}</span>; }
                  return <span key={e.key} style={{ fontSize: 9, fontWeight: 700, lineHeight: '14px', padding: '0 3px', borderRadius: 4, background: c.bg, color: c.fg, maxWidth: '100%', overflow: 'hidden', whiteSpace: 'nowrap' }}>{chipLabel(e)}</span>; })}
              </button>
            );
          })}
        </div>
      </div>
      <div style={{ background: '#FFFFFF', borderRadius: 14, padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}><span style={{ fontWeight: 700 }}>{sel === td ? '오늘 · ' : ''}{sel}</span><span style={{ color: '#7A6658' }}>일정 <b style={{ color: '#6B5240' }}>{dayList.length}건</b></span></div>
        {dayList.length ? dayList.map((e) => {
          const p = lab ? presentersOf(e, lab.rot[e.id], lab.configs) : { presenters: [] };
          return <Link key={e.key} href={`/lab/schedule?date=${sel}&open=${encodeURIComponent(e.key)}`} style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13, textDecoration: 'none', padding: '4px 0' }}>
            <span style={{ width: 82, flexShrink: 0, fontWeight: 700, whiteSpace: 'nowrap', fontSize: isSpan(e) ? 12 : 13 }}>{isSpan(e) ? e.date.slice(5) + '~' + endOf(e).slice(5) : e.start_time ? e.start_time + (e.end_time ? '–' + e.end_time : '') : '하루 종일'}</span>
            <Tag k={e.type} label={chipLabel(e)} />
            <span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{e.type === '장비 예약' ? `${e.data.equip} · ${nameOf(e.data.user)}` : e.title || (p.group ? p.group + ' 발표' : '')}</span>
          </Link>;
        }) : <Link href={`/lab/schedule?date=${sel}`} style={{ fontSize: 13, color: '#7A6658' }}>일정이 없어요 · 일정 화면에서 등록</Link>}
      </div>
    </Page>
  );
}
const navBtn = { width: 40, height: 40, border: 'none', background: 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' };
export default function P() { return <Guard theme="lab" lab><Lab /></Guard>; }
