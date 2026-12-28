'use client';
import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { supabase } from '../../../../lib/supabase';
import { useAuth } from '../../../../lib/auth';
import Guard from '../../../../lib/guard';
import { notify } from '../../../../lib/notify';
import { Page, Header, Field, Input, Area, Chips, Btn, SwitchRow, Card, Attach, TimeInput, DateInput } from '../../../../lib/ui';
import { today, nowHM, pad } from '../../../../lib/date';

const KINDS = ['누수', '장비 고장', '수질', '기타'];
const local = (ts) => { const t = new Date(ts); return [t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate()), pad(t.getHours()) + ':' + pad(t.getMinutes())]; };

function Write() {
  const q = useSearchParams(); const id = q.get('id');
  const router = useRouter();
  const { me, members } = useAuth();
  const [f, setF] = useState({ kind: '누수', title: '', body: '', d: today(), t: nowHM(), location: '', water: { ph: '', ec: '', temp: '', other: '' }, photos: [], notify: null });
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  useEffect(() => { if (id) supabase.from('room_issues').select('*').eq('id', id).single().then(({ data }) => { if (!data) return; const [d, t] = local(data.found_at); setF({ ...data, d, t, water: data.water || { ph: '', ec: '', temp: '', other: '' }, notify: data.notify }); }); }, [id]);
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const nOn = f.notify === null ? f.kind !== '기타' : f.notify;
  const save = async () => {
    if (!f.title.trim()) { setErr('제목을 입력해 주세요'); return; }
    setBusy(true);
    const row = { kind: f.kind, title: f.title.trim(), body: f.body, found_at: new Date(f.d + 'T' + (f.t || '00:00')).toISOString(), location: f.location, water: f.kind === '수질' ? f.water : null, photos: f.photos, notify: nOn };
    const r = id ? await supabase.from('room_issues').update(row).eq('id', id).select().single() : await supabase.from('room_issues').insert(row).select().single();
    setBusy(false);
    if (r.error) { setErr(r.error.message); return; }
    if (!id && nOn) notify({ members, pref: 'issue', space: 'room', kind: '문제 신고 · ' + f.kind, text: row.title + (row.location ? ' (' + row.location + ')' : ''), link: `/room/issues/${r.data.id}`, meId: me.id });
    router.replace(id ? `/room/issues/${id}` : '/room/issues');
  };
  const w = (k) => (e) => set('water', { ...f.water, [k]: e.target.value });
  return (
    <Page theme="room">
      <Header title={id ? '신고 수정' : '신고 등록'} close back={id ? `/room/issues/${id}` : '/room/issues'} theme="room" />
      <Field label="종류"><Chips theme="room" value={f.kind} onChange={(v) => setF((x) => ({ ...x, kind: v, notify: null }))} options={KINDS.map((k) => ({ v: k, l: k, tag: k }))} /></Field>
      {f.kind === '수질' && <Card style={{ gap: 10 }}>
        <div style={{ fontSize: 13, fontWeight: 700 }}>수질 값</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 }}>
          <Field label="pH"><Input inputMode="decimal" value={f.water.ph} onChange={w('ph')} /></Field>
          <Field label="전도도 µS/cm"><Input inputMode="decimal" value={f.water.ec} onChange={w('ec')} /></Field>
          <Field label="온도 °C"><Input inputMode="decimal" value={f.water.temp} onChange={w('temp')} /></Field>
        </div>
        <Field label="그 밖의 값"><Input value={f.water.other} onChange={w('other')} placeholder="예: 암모니아 0.5 ppm" /></Field>
      </Card>}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <Field label="발견 일자"><DateInput theme="room" label="발견 일자" value={f.d} onChange={(v) => set('d', v)} clearable={false} /></Field>
        <Field label="시간"><TimeInput theme="room" label="시간" value={f.t} onChange={(v) => set('t', v)} /></Field>
      </div>
      <Field label="위치"><Input value={f.location} onChange={(e) => set('location', e.target.value)} placeholder="예: 3번 랙 2층" /></Field>
      <Field label="제목" required error={err}><Input value={f.title} onChange={(e) => set('title', e.target.value)} /></Field>
      <Field label="설명"><Area value={f.body} onChange={(e) => set('body', e.target.value)} /></Field>
      <Field label="사진"><Attach theme="room" photosOnly value={f.photos} onChange={(v) => set('photos', v)} folder="issues" /></Field>
      <Card style={{ padding: '4px 16px' }}><SwitchRow theme="room" label="멤버에게 바로 알림" help="누수·장비 고장·수질은 기본으로 켜져 있어요" on={nOn} onChange={(v) => set('notify', v)} /></Card>
      <Btn theme="room" onClick={save} disabled={busy}>{id ? '저장' : '등록'}</Btn>
    </Page>
  );
}
export default function P() { return <Guard theme="room"><Suspense><Write /></Suspense></Guard>; }
