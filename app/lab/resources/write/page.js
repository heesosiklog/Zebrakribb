'use client';
import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { supabase } from '../../../../lib/supabase';
import { useAuth } from '../../../../lib/auth';
import { today } from '../../../../lib/date';
import Guard from '../../../../lib/guard';
import { Page, Header, Field, Input, Area, Chips, Btn, Card, Attach, LinksEditor, cleanLinks, SwitchRow } from '../../../../lib/ui';

const CATS = ['항체', '시약·키트', '소모품', '세포주·균주', '프로토콜'];
const UNIT = { '항체': 'µL', '시약·키트': '개', '소모품': '개', '세포주·균주': '바이알' };

function Write() {
  const q = useSearchParams(); const id = q.get('id');
  const router = useRouter(); const { me } = useAuth();
  const [f, setF] = useState({ category: CATS.includes(q.get('cat')) ? q.get('cat') : '항체', name: '', qty: '', unit: '', low_at: '', location: '', purchase: {}, extra: {}, attachments: [] });
  const [err, setErr] = useState(''); const [linkErr, setLinkErr] = useState(''); const [busy, setBusy] = useState(false);
  useEffect(() => { if (id) supabase.from('lab_resources').select('*').eq('id', id).single().then(({ data }) => data && setF({ ...data, qty: data.qty ?? '', low_at: data.low_at ?? '', purchase: data.purchase || {}, extra: data.extra || {} })); }, [id]);
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const p = (k, v) => set('purchase', { ...f.purchase, [k]: v });
  const x = (k, v) => set('extra', { ...f.extra, [k]: v });
  const c = f.category; const proto = c === '프로토콜'; const stock = !proto;
  // 새 프로토콜은 작성자 = 나, 작성일자 = 오늘이 기본 (고칠 수 있어요)
  const writer = f.extra.writer ?? (id ? '' : me.name); const written = f.extra.written ?? (id ? '' : today());
  const save = async () => {
    setErr(''); setLinkErr('');
    if (!f.name.trim()) return setErr('이름을 입력해 주세요');
    const { links, bad } = cleanLinks(f.extra.links);
    if (bad) return setLinkErr(`링크 주소를 확인해 주세요: ${bad}`);
    const extra = { ...f.extra, links };
    if (proto) Object.assign(extra, { writer: writer.trim(), written, nas: (f.extra.nas || '').trim() });
    setBusy(true);
    const num = (v) => (v === '' || v === null || v === undefined ? null : Number(v));
    const row = { category: c, name: f.name.trim(), qty: stock ? num(f.qty) : null, unit: stock ? f.unit || UNIT[c] : '', low_at: stock ? num(f.low_at) : null, location: f.location, purchase: ['항체', '시약·키트', '소모품'].includes(c) ? f.purchase : {}, extra, attachments: f.attachments, updated_at: new Date().toISOString() };
    const r = id ? await supabase.from('lab_resources').update(row).eq('id', id).select().single() : await supabase.from('lab_resources').insert(row).select().single();
    setBusy(false);
    if (r.error) return setErr(r.error.message);
    router.replace(`/lab/resources/${r.data.id}`);
  };
  return (
    <Page theme="lab">
      <Header title={id ? '연구 자료 수정' : '연구 자료 등록'} close back={id ? `/lab/resources/${id}` : '/lab/resources'} theme="lab" />
      {!id && <Field label="종류"><Chips theme="lab" value={c} onChange={(v) => set('category', v)} options={CATS.map((k) => ({ v: k, l: k, tag: k }))} /></Field>}
      <Field label="이름" required error={err}><Input value={f.name} onChange={(e) => set('name', e.target.value)} /></Field>
      {c === '항체' && <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <Field label="타깃"><Input value={f.extra.target || ''} onChange={(e) => x('target', e.target.value)} /></Field>
        <Field label="숙주"><Input value={f.extra.host || ''} onChange={(e) => x('host', e.target.value)} placeholder="Rabbit, Mouse…" /></Field>
        <Field label="표지"><Input value={f.extra.label || ''} onChange={(e) => x('label', e.target.value)} placeholder="HRP, Alexa 488…" /></Field>
        <Field label="희석 배율"><Input value={f.extra.dilution || ''} onChange={(e) => x('dilution', e.target.value)} placeholder="1:500" /></Field>
      </div>}
      {c === '세포주·균주' && <>
        <Field label="구분"><Chips theme="lab" value={f.extra.kind || '세포주'} onChange={(v) => x('kind', v)} options={['세포주', '균주']} /></Field>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <Field label="계대"><Input value={f.extra.passage || ''} onChange={(e) => x('passage', e.target.value)} placeholder="P12" /></Field>
          <Field label="동결 날짜"><Input type="date" value={f.extra.frozen || ''} onChange={(e) => x('frozen', e.target.value)} /></Field>
        </div>
        <Field label="배양 조건"><Input value={f.extra.culture || ''} onChange={(e) => x('culture', e.target.value)} placeholder="RPMI 1640 + 10% FBS, 37°C" /></Field>
      </>}
      {stock && <>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
          <Field label="남은 양"><Input inputMode="decimal" value={f.qty} onChange={(e) => set('qty', e.target.value)} /></Field>
          <Field label="단위"><Input value={f.unit} placeholder={UNIT[c]} onChange={(e) => set('unit', e.target.value)} /></Field>
          <Field label="부족 기준"><Input inputMode="decimal" value={f.low_at} onChange={(e) => set('low_at', e.target.value)} /></Field>
        </div>
        <div style={{ fontSize: 12, color: '#7A6658', marginTop: -6 }}>남은 양이 부족 기준 이하이면 "부족"으로 표시해요</div>
      </>}
      {c !== '프로토콜' && <Field label="보관 위치"><Input value={f.location} onChange={(e) => set('location', e.target.value)} placeholder="예: -20 °C 냉동고 2칸" /></Field>}
      {['항체', '시약·키트', '소모품'].includes(c) && <Card>
        <div style={{ fontSize: 13, fontWeight: 700 }}>구매 정보</div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <Field label="브랜드"><Input value={f.purchase.brand || ''} onChange={(e) => p('brand', e.target.value)} /></Field>
          <Field label="구매대행업체"><Input value={f.purchase.vendor || ''} onChange={(e) => p('vendor', e.target.value)} /></Field>
          <Field label="카탈로그 번호"><Input value={f.purchase.catalog || ''} onChange={(e) => p('catalog', e.target.value)} /></Field>
          {c !== '소모품' && <Field label="로트"><Input value={f.purchase.lot || ''} onChange={(e) => p('lot', e.target.value)} /></Field>}
        </div>
        <SwitchRow theme="lab" label="MRO" help="MRO로 구매하는 품목" on={!!f.purchase.mro} onChange={(v) => p('mro', v)} />
      </Card>}
      {c === '프로토콜' && <>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
          <Field label="작성자"><Input value={writer} onChange={(e) => x('writer', e.target.value)} /></Field>
          <Field label="작성일자"><Input type="date" value={written} onChange={(e) => x('written', e.target.value)} /></Field>
        </div>
        <Field label="참고 링크" error={linkErr}><LinksEditor value={f.extra.links} onChange={(v) => { setLinkErr(''); x('links', v); }} /></Field>
        <Field label="나스 위치"><Input value={f.extra.nas || ''} onChange={(e) => x('nas', e.target.value)} placeholder="예: 프로토콜/Zebrafish/파일 이름" /></Field>
      </>}
      {c !== '프로토콜' && <Field label="메모"><Area value={f.extra.memo || ''} onChange={(e) => x('memo', e.target.value)} rows={3} style={{ minHeight: 80 }} /></Field>}
      {!proto && <Field label="관련 링크 (제품 링크)" error={linkErr}><LinksEditor value={f.extra.links} onChange={(v) => { setLinkErr(''); x('links', v); }} /></Field>}
      {(f.attachments || []).length > 0 && <Field label="전에 올린 파일"><Attach theme="lab" listOnly value={f.attachments} onChange={(v) => set('attachments', v)} /></Field>}
      <Btn theme="lab" onClick={save} disabled={busy}>{id ? '저장' : '등록'}</Btn>
    </Page>
  );
}
export default function P() { return <Guard theme="lab" lab><Suspense><Write /></Suspense></Guard>; }
