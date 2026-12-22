'use client';
import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { supabase } from '../../../lib/supabase';
import Guard from '../../../lib/guard';
import { Page, Header, List, Row, Tag, Fab, Empty, Loading, Input, Icon, Switch } from '../../../lib/ui';
import { isLow } from '../../../lib/labdata';

const CATS = ['항체', '시약·키트', '소모품', '세포주·균주', '프로토콜'];

function Resources() {
  const q0 = useSearchParams();
  const [rows, setRows] = useState(null);
  const [cat, setCat] = useState(() => { try { return sessionStorage.getItem('zk-res-cat') || '항체'; } catch (e) { return '항체'; } });
  const [q, setQ] = useState(''); const [lowOnly, setLowOnly] = useState(q0.get('low') === '1');
  useEffect(() => { supabase.from('lab_resources').select('*').order('name').then(({ data }) => setRows(data || [])); }, []);
  useEffect(() => { try { sessionStorage.setItem('zk-res-cat', cat); } catch (e) {} }, [cat]);
  const s = q.trim().toLowerCase();
  const all = rows || [];
  const list = all.filter((r) => (s ? true : r.category === cat) && (!lowOnly || isLow(r)) && (!s || [r.name, r.location, (r.extra || {}).target, (r.purchase || {}).catalog, r.category, ...(r.category === '프로토콜' ? [(r.extra || {}).writer, (r.extra || {}).nas] : [])].join(' ').toLowerCase().includes(s)));
  const lowN = (c) => all.filter((r) => r.category === c && isLow(r)).length;
  return (
    <Page theme="lab">
      <Header title="연구 자료" back="/lab" theme="lab" />
      <div style={{ position: 'relative' }}><span style={{ position: 'absolute', left: 14, top: 15 }}>{Icon.search('#7A6658')}</span><Input aria-label="검색" placeholder="이름·타깃·위치·카탈로그 번호" value={q} onChange={(e) => setQ(e.target.value)} style={{ paddingLeft: 40 }} /></div>
      {!s && <div role="tablist" className="zk-scroll" style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 2 }}>
        {CATS.map((c) => { const on = c === cat; const n = lowN(c); return (
          <button key={c} type="button" role="tab" aria-selected={on ? 'true' : 'false'} onClick={() => setCat(c)} style={{ height: 40, padding: '0 14px', borderRadius: 999, flexShrink: 0, font: 'inherit', fontSize: 14, fontWeight: 700, cursor: 'pointer', border: on ? 'none' : '1px solid #EADBD3', background: on ? '#6B5240' : '#FFF', color: on ? '#FFF' : '#3E2F24', display: 'flex', alignItems: 'center', gap: 6 }}>
            {c}{n > 0 && <span style={{ fontSize: 11, minWidth: 18, height: 18, lineHeight: '18px', borderRadius: 9, background: '#A3361F', color: '#FFF', padding: '0 5px' }}>{n}</span>}</button>); })}
      </div>}
      <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 8, fontSize: 13 }}>부족만 보기<Switch theme="lab" on={lowOnly} onChange={setLowOnly} label="부족만 보기" /></label>
      {rows === null ? <Loading /> : !list.length ? <Empty icon={Icon.book('#7A6658')} text={s ? '검색 결과가 없어요' : lowOnly ? '부족한 항목이 없어요' : `${cat}에 등록된 항목이 없어요`} /> : (
        <List>{list.map((r) => { const low = isLow(r); const o = r.order_info; return (
          <Row key={r.id} href={`/lab/resources/${r.id}`} tone={low ? '#FBE6E3' : '#FFFFFF'} style={{ alignItems: 'flex-start' }}>
            <span style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0, flexGrow: 1 }}>
              <span style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>{s && <Tag k={r.category} />}<span style={{ fontSize: 15, fontWeight: 700 }}>{r.name}</span>{(r.purchase || {}).mro && <Tag k="MRO" label="MRO" />}</span>
              <span style={{ fontSize: 12, color: '#7A6658' }}>{(r.category === '프로토콜' ? [(r.extra || {}).writer, (r.extra || {}).written] : [(r.extra || {}).target, r.location]).filter(Boolean).join(' · ')}</span>
              <span style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {low && <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 7px', borderRadius: 6, background: '#A3361F', color: '#FFF' }}>부족</span>}
                {o && <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 7px', borderRadius: 6, background: o.state === '주문함' ? '#D6E6F2' : '#F7E9B8', color: o.state === '주문함' ? '#24496B' : '#6B5310' }}>{o.state === '주문함' ? '주문함' : '주문 요청됨'}</span>}
              </span>
            </span>
            {r.category !== '프로토콜' && <span style={{ fontSize: 15, fontWeight: 700, color: low ? '#A3361F' : '#3E2F24', whiteSpace: 'nowrap' }}>{r.qty ?? '—'} {r.unit}</span>}
          </Row>); })}</List>
      )}
      <Fab href={`/lab/resources/write?cat=${encodeURIComponent(cat)}`} theme="lab" label="연구 자료 등록" />
    </Page>
  );
}
export default function P() { return <Guard theme="lab" lab><Suspense><Resources /></Suspense></Guard>; }
