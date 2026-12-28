'use client';
import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { supabase } from '../../../../lib/supabase';
import { useAuth } from '../../../../lib/auth';
import Guard from '../../../../lib/guard';
import { Page, Header, Field, Input, Area, Chips, Btn, Card, Attach, LinesEditor, List, Row, Tag, Icon, iconBtn } from '../../../../lib/ui';

const CATS = [['연락처', '비상연락망·담당자·업체 연락처'], ['먹이 주기', '유생·성어 먹이 주는 방법'], ['이용 규칙', 'Fish room 이용 규칙'], ['장비·수질', '장비 사용법·수질 기준값']];
const TARGET = { '유생': '유생 (Larva, 5–30 dpf)', '성어': '성어 (Adult, 3개월 이상)' };
const blank = (c) => ({ '연락처': { contacts: [{ name: '', role: '', phone: '' }], memo: '' }, '먹이 주기': { target: '유생', food: '', amount: '', times: '', time: '', steps: [''], caution: '' }, '이용 규칙': { rules: [''] }, '장비·수질': { table: [{ item: '', range: '', unit: '' }], steps: [''], body: '' } }[c]);

function Write() {
  const q = useSearchParams(); const id = q.get('id');
  const router = useRouter();
  const { me } = useAuth();
  const [cat, setCat] = useState(q.get('cat') || '');
  const [title, setTitle] = useState('');
  const [d, setD] = useState(cat ? blank(cat) : null);
  const [files, setFiles] = useState([]);
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  useEffect(() => { if (id) supabase.from('guide_docs').select('*').eq('id', id).single().then(({ data }) => { if (!data) return; setCat(data.category); setTitle(data.title); setD({ ...blank(data.category), ...data.data }); setFiles(data.attachments || []); }); }, [id]);
  if (!cat) return (
    <Page theme="room">
      <Header title="문서 등록" close back="/room/guide" theme="room" />
      <div style={{ fontSize: 14 }}>어떤 묶음에 올릴까요?</div>
      <List>{CATS.map(([c, h]) => <Row key={c} onClick={() => { setCat(c); setD(blank(c)); }}><Tag k={c} /><span style={{ display: 'flex', flexDirection: 'column', gap: 2, flexGrow: 1 }}><span style={{ fontWeight: 700 }}>{c}</span><span style={{ fontSize: 12, color: '#5F6458' }}>{h}</span></span>{Icon.chev('#5F6458')}</Row>)}</List>
    </Page>
  );
  if (!d) return null;
  const set = (k, v) => setD((x) => ({ ...x, [k]: v }));
  const save = async () => {
    const t = cat === '먹이 주기' ? TARGET[d.target].split(',')[0] + ') 먹이 주기' : title.trim();
    if (!t) { setErr('제목을 입력해 주세요'); return; }
    setBusy(true);
    const clean = { ...d };
    ['steps', 'rules'].forEach((k) => { if (clean[k]) clean[k] = clean[k].filter((x) => x.trim()); });
    if (clean.contacts) clean.contacts = clean.contacts.filter((c) => c.name || c.phone);
    if (clean.table) clean.table = clean.table.filter((r) => r.item);
    const row = { category: cat, title: t, data: clean, attachments: files, updated_by: me.id, updated_at: new Date().toISOString() };
    const r = id ? await supabase.from('guide_docs').update(row).eq('id', id).select().single() : await supabase.from('guide_docs').insert(row).select().single();
    setBusy(false);
    if (r.error) { setErr(r.error.message); return; }
    router.replace(id ? `/room/guide/${id}` : '/room/guide');
  };
  const pickContacts = async () => {
    try { const res = await navigator.contacts.select(['name', 'tel'], { multiple: true }); set('contacts', [...d.contacts.filter((c) => c.name || c.phone), ...res.map((c) => ({ name: (c.name || [''])[0], role: '', phone: (c.tel || [''])[0] }))]); } catch (e) {}
  };
  const canPick = typeof navigator !== 'undefined' && 'contacts' in navigator;
  return (
    <Page theme="room">
      <Header title={(id ? '문서 수정' : '문서 등록') + ' · ' + cat} close back={id ? `/room/guide/${id}` : '/room/guide'} theme="room" />
      {cat !== '먹이 주기' && <Field label="제목" required error={err}><Input value={title} onChange={(e) => setTitle(e.target.value)} /></Field>}
      {cat === '연락처' && <>
        <Field label="연락처">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {d.contacts.map((c, i) => (
              <Card key={i} style={{ padding: 12, gap: 8 }}>
                <div style={{ display: 'flex', gap: 8 }}><Input placeholder="이름" value={c.name} onChange={(e) => set('contacts', d.contacts.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} /><Input placeholder="역할" value={c.role} onChange={(e) => set('contacts', d.contacts.map((x, j) => (j === i ? { ...x, role: e.target.value } : x)))} />
                  <button type="button" aria-label="연락처 삭제" onClick={() => set('contacts', d.contacts.filter((_, j) => j !== i))} style={{ ...iconBtn, marginLeft: 0, flexShrink: 0 }}>{Icon.close('#5F6458')}</button></div>
                <Input type="tel" inputMode="tel" placeholder="전화번호" value={c.phone} onChange={(e) => set('contacts', d.contacts.map((x, j) => (j === i ? { ...x, phone: e.target.value } : x)))} />
              </Card>))}
            <div style={{ display: 'grid', gridTemplateColumns: canPick ? '1fr 1fr' : '1fr', gap: 8 }}>
              <Btn theme="room" kind="dashed" onClick={() => set('contacts', [...d.contacts, { name: '', role: '', phone: '' }])} style={{ height: 44, fontSize: 14 }}>+ 직접 추가</Btn>
              {canPick && <Btn theme="room" kind="secondary" onClick={pickContacts} style={{ height: 44, fontSize: 14 }}>휴대폰 연락처</Btn>}
            </div>
          </div>
        </Field>
        <Field label="메모"><Area value={d.memo} onChange={(e) => set('memo', e.target.value)} /></Field>
      </>}
      {cat === '먹이 주기' && <>
        <Field label="대상"><Chips theme="room" value={d.target} onChange={(v) => set('target', v)} options={Object.entries(TARGET).map(([v, l]) => ({ v, l }))} /></Field>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <Field label="먹이 종류"><Input value={d.food} onChange={(e) => set('food', e.target.value)} /></Field>
          <Field label="1회 양"><Input value={d.amount} onChange={(e) => set('amount', e.target.value)} /></Field>
          <Field label="하루 횟수"><Input value={d.times} onChange={(e) => set('times', e.target.value)} /></Field>
          <Field label="시간"><Input value={d.time} onChange={(e) => set('time', e.target.value)} placeholder="09:00, 17:00" /></Field>
        </div>
        <Field label="주는 방법"><LinesEditor value={d.steps} onChange={(v) => set('steps', v)} /></Field>
        <Field label="주의사항"><Area value={d.caution} onChange={(e) => set('caution', e.target.value)} /></Field>
        <Field label="사진"><Attach theme="room" photosOnly value={files} onChange={setFiles} folder="guide" /></Field>
        {err && <div role="alert" style={{ color: '#A3361F', fontSize: 13 }}>{err}</div>}
      </>}
      {cat === '이용 규칙' && <Field label="규칙 (한 줄씩)" hint="왼쪽 ≡ 를 끌면 순서를 바꿀 수 있어요"><LinesEditor sortable value={d.rules} onChange={(v) => set('rules', v)} /></Field>}
      {cat === '장비·수질' && <>
        <Field label="기준값">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {d.table.map((r, i) => (
              <div key={i} style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 0.8fr 44px', gap: 6 }}>
                {['item', 'range', 'unit'].map((k) => <Input key={k} placeholder={{ item: '항목', range: '범위', unit: '단위' }[k]} value={r[k]} onChange={(e) => set('table', d.table.map((x, j) => (j === i ? { ...x, [k]: e.target.value } : x)))} />)}
                <button type="button" aria-label="행 삭제" onClick={() => set('table', d.table.filter((_, j) => j !== i))} style={{ ...iconBtn, marginLeft: 0 }}>{Icon.close('#5F6458')}</button>
              </div>))}
            <Btn theme="room" kind="dashed" onClick={() => set('table', [...d.table, { item: '', range: '', unit: '' }])} style={{ height: 44 }}>+</Btn>
          </div>
        </Field>
        <Field label="사용 순서"><LinesEditor value={d.steps} onChange={(v) => set('steps', v)} /></Field>
        <Field label="설명"><Area value={d.body} onChange={(e) => set('body', e.target.value)} /></Field>
        <Field label="첨부"><Attach theme="room" value={files} onChange={setFiles} folder="guide" /></Field>
      </>}
      <Btn theme="room" onClick={save} disabled={busy}>{id ? '저장' : '등록'}</Btn>
    </Page>
  );
}
export default function P() { return <Guard theme="room"><Suspense><Write /></Suspense></Guard>; }
