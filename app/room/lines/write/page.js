'use client';
import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { supabase } from '../../../../lib/supabase';
import { useAuth } from '../../../../lib/auth';
import Guard from '../../../../lib/guard';
import { Page, Header, Field, Input, Area, Chips, Btn, Card, Sheet, List, Row, Tag, MemberChips, DateInput } from '../../../../lib/ui';

function Pick({ open, onClose, onPick, lines, nameOf, members, meId, title }) {
  const [who, setWho] = useState('all'); const [q, setQ] = useState('');
  const s = q.trim().toLowerCase();
  const list = lines.filter((l) => l.status !== '폐사' && (who === 'all' || l.owner_id === who) && (!s || [l.name, '#' + l.tag, l.genotype].join(' ').toLowerCase().includes(s)));
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      <Chips value={who} onChange={setWho} options={[{ v: 'all', l: '전체' }, ...members.map((m) => ({ v: m.id, l: m.id === meId ? '나' : m.name }))]} />
      <Input placeholder="이름·태그·유전자형" value={q} onChange={(e) => setQ(e.target.value)} aria-label="검색" />
      <List>{list.length ? list.map((l) => (
        <Row key={l.id} onClick={() => { onPick(l.id); onClose(); }} tone="#F7F5F0">
          <span style={{ display: 'flex', flexDirection: 'column', gap: 2 }}><span style={{ fontWeight: 700 }}>#{l.tag} {l.name} <Tag k={l.kind} /></span><span style={{ fontSize: 12, color: '#5F6458' }}>{l.genotype} · {nameOf(l.owner_id)}</span></span>
        </Row>)) : <div style={{ fontSize: 13, color: '#5F6458', padding: 8 }}>유지 중인 계통이 없어요</div>}</List>
    </Sheet>
  );
}

function Write() {
  const q = useSearchParams(); const id = q.get('id');
  const router = useRouter();
  const { me, members, nameOf } = useAuth();
  const [lines, setLines] = useState([]);
  const [f, setF] = useState(null);
  const [ownerEdit, setOwnerEdit] = useState(false);
  const [pick, setPick] = useState(null);
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  useEffect(() => {
    supabase.from('fish_lines').select('*').order('tag', { ascending: false }).then(({ data }) => {
      setLines(data || []);
      if (id) { const x = (data || []).find((l) => String(l.id) === String(id)); if (x) setF({ ...x, dob: x.dob || '', cross_info: x.cross_info || {} }); }
      else setF({ tag: ((data || [])[0] ? data[0].tag : 0) + 1, name: '', kind: 'Tg', genotype: '', dob: '', female: 0, male: 0, cross_type: '없음', cross_info: {}, owner_id: me.id, status: '유지', note: '' });
    });
  }, [id]);
  if (!f) return <Page theme="room"><Header title="계통" close back="/room/lines" theme="room" /></Page>;
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const ci = (k, v) => set('cross_info', { ...f.cross_info, [k]: v });
  const num = (v) => Math.max(0, parseInt(v || '0', 10) || 0);
  const save = async () => {
    if (!f.name.trim()) { setErr('계통 이름을 입력해 주세요'); return; }
    setBusy(true);
    const row = { tag: num(f.tag), name: f.name.trim(), kind: f.kind, genotype: f.genotype, dob: f.dob || null, female: num(f.female), male: num(f.male), cross_type: f.cross_type, cross_info: f.cross_type === '없음' ? null : f.cross_info, owner_id: f.owner_id, status: f.status, note: f.note };
    const r = id ? await supabase.from('fish_lines').update(row).eq('id', id).select().single() : await supabase.from('fish_lines').insert({ ...row, log: [{ at: new Date().toISOString(), by: me.id, text: '등록' }] }).select().single();
    setBusy(false);
    if (r.error) { setErr(r.error.message); return; }
    router.replace(id ? `/room/lines/${id}` : '/room/lines');
  };
  const lineName = (lid) => { const l = lines.find((x) => x.id === lid); return l ? `#${l.tag} ${l.name}` : '고르기'; };
  return (
    <Page theme="room">
      <Header title={id ? '계통 수정' : '계통 등록'} close back={id ? `/room/lines/${id}` : '/room/lines'} theme="room" />
      <Card>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ display: 'flex', flexDirection: 'column', gap: 2 }}><span style={{ fontSize: 12, color: '#5F6458' }}>담당자</span><span style={{ fontSize: 16, fontWeight: 700 }}>{nameOf(f.owner_id)}{f.owner_id === me.id ? ' (나)' : ''}</span></span>
          <button type="button" onClick={() => setOwnerEdit(!ownerEdit)} style={{ height: 36, padding: '0 14px', borderRadius: 8, border: '1px solid #DDE2D3', background: '#FFF', font: 'inherit', fontWeight: 700, color: '#4A5A43', cursor: 'pointer' }}>변경</button>
        </div>
        {ownerEdit && <MemberChips theme="room" multi={false} members={members} meId={me.id} value={f.owner_id} onChange={(v) => { set('owner_id', v); setOwnerEdit(false); }} />}
      </Card>
      <div style={{ display: 'grid', gridTemplateColumns: '110px 1fr', gap: 10 }}>
        <Field label="태그 #"><Input inputMode="numeric" value={f.tag} onChange={(e) => set('tag', e.target.value)} /></Field>
        <Field label="상태"><Chips theme="room" value={f.status} onChange={(v) => set('status', v)} options={['유지', '폐사']} /></Field>
      </div>
      <Field label="계통 이름" required error={err}><Input value={f.name} onChange={(e) => set('name', e.target.value)} placeholder="예: Tg(mpeg1:EGFP)" /></Field>
      <Field label="종류"><Chips theme="room" value={f.kind} onChange={(v) => set('kind', v)} options={['Tg', 'Mutant', 'WT'].map((k) => ({ v: k, l: k, tag: k }))} /></Field>
      <Field label="유전자형"><Input value={f.genotype} onChange={(e) => set('genotype', e.target.value)} /></Field>
      <Field label="출생일"><DateInput theme="room" label="출생일" value={f.dob} onChange={(v) => set('dob', v)} /></Field>
      <Field label={`개체 수 (합계 ${num(f.female) + num(f.male)})`}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>♀<Input inputMode="numeric" value={f.female} onChange={(e) => set('female', e.target.value)} aria-label="암컷 수" /></label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>♂<Input inputMode="numeric" value={f.male} onChange={(e) => set('male', e.target.value)} aria-label="수컷 수" /></label>
        </div>
      </Field>
      <Field label="교배"><Chips theme="room" value={f.cross_type} onChange={(v) => setF((x) => ({ ...x, cross_type: v, cross_info: {} }))} options={['없음', 'Incross', 'Outcross']} /></Field>
      {f.cross_type === 'Incross' && <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <Field label="사용한 ♀ 수"><Input inputMode="numeric" value={f.cross_info.f || ''} onChange={(e) => ci('f', e.target.value)} /></Field>
        <Field label="사용한 ♂ 수"><Input inputMode="numeric" value={f.cross_info.m || ''} onChange={(e) => ci('m', e.target.value)} /></Field>
      </div>}
      {f.cross_type === 'Outcross' && <div style={{ display: 'grid', gap: 10 }}>
        <Field label="♀ 계통"><Btn kind="secondary" theme="room" onClick={() => setPick('f')} style={{ height: 48, justifyContent: 'flex-start', fontSize: 15 }}>{lineName(f.cross_info.f)}</Btn></Field>
        <Field label="♂ 계통"><Btn kind="secondary" theme="room" onClick={() => setPick('m')} style={{ height: 48, justifyContent: 'flex-start', fontSize: 15 }}>{lineName(f.cross_info.m)}</Btn></Field>
      </div>}
      <Field label="비고"><Area value={f.note} onChange={(e) => set('note', e.target.value)} /></Field>
      <Btn theme="room" onClick={save} disabled={busy}>{id ? '저장' : '등록'}</Btn>
      <Pick open={!!pick} title={pick === 'f' ? '♀ 계통 고르기' : '♂ 계통 고르기'} onClose={() => setPick(null)} onPick={(v) => ci(pick, v)} lines={lines.filter((l) => String(l.id) !== String(id))} nameOf={nameOf} members={members} meId={me.id} />
    </Page>
  );
}
export default function P() { return <Guard theme="room"><Suspense><Write /></Suspense></Guard>; }
