'use client';
import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { supabase } from '../../../../lib/supabase';
import { useAuth } from '../../../../lib/auth';
import Guard from '../../../../lib/guard';
import { notify } from '../../../../lib/notify';
import { Page, Header, Field, Input, Area, Chips, Btn, SwitchRow, Card, TimeInput, DateInput } from '../../../../lib/ui';
import { today } from '../../../../lib/date';

const DEF = { '일정 변경': true, '안내': true, '공유': false, '요청': true };
const DATE_LABEL = { '일정 변경': '날짜', '안내': '언제부터 적용', '공유': '날짜', '요청': '기한 (까지)' };

function Write() {
  const q = useSearchParams(); const id = q.get('id');
  const router = useRouter();
  const { me, labMembers } = useAuth();
  const [f, setF] = useState({ kind: '안내', title: '', date: today(), start_time: '', end_time: '', body: '', notify: null });
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  useEffect(() => { if (id) supabase.from('lab_notices').select('*').eq('id', id).single().then(({ data }) => data && setF({ ...data, date: data.date || '', start_time: data.start_time || '', end_time: data.end_time || '' })); }, [id]);
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const nOn = f.notify === null ? DEF[f.kind] : f.notify;
  const save = async () => {
    if (!f.title.trim()) return setErr('제목을 입력해 주세요');
    setBusy(true);
    const row = { kind: f.kind, title: f.title.trim(), date: f.date || null, start_time: f.kind === '일정 변경' ? f.start_time || null : null, end_time: f.kind === '일정 변경' ? f.end_time || null : null, body: f.body, notify: nOn };
    const r = id ? await supabase.from('lab_notices').update(row).eq('id', id).select().single() : await supabase.from('lab_notices').insert(row).select().single();
    setBusy(false);
    if (r.error) return setErr(r.error.message);
    if (nOn) notify({ members: labMembers, pref: 'lab_notice', space: 'lab', kind: '공지 · ' + f.kind, text: (id ? '공지 수정: ' : '') + row.title, link: `/lab/notices/${r.data.id}`, meId: me.id });
    router.replace(id ? `/lab/notices/${id}` : '/lab/notices');
  };
  return (
    <Page theme="lab">
      <Header title={id ? '공지 수정' : '공지 등록'} close back={id ? `/lab/notices/${id}` : '/lab/notices'} theme="lab" />
      <Field label="종류"><Chips theme="lab" value={f.kind} onChange={(v) => setF((x) => ({ ...x, kind: v, notify: null }))} options={['일정 변경', '안내', '공유', '요청'].map((k) => ({ v: k, l: k, tag: k }))} /></Field>
      <Field label="제목" required error={err}><Input value={f.title} onChange={(e) => set('title', e.target.value)} /></Field>
      <Field label={DATE_LABEL[f.kind]}><DateInput theme="lab" value={f.date} onChange={(v) => set('date', v)} /></Field>
      {f.kind === '일정 변경' && <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <Field label="시작"><TimeInput theme="lab" label="시작" value={f.start_time} onChange={(v) => set('start_time', v)} /></Field>
        <Field label="끝"><TimeInput theme="lab" label="끝" value={f.end_time} onChange={(v) => set('end_time', v)} /></Field>
      </div>}
      <Field label="내용"><Area value={f.body} onChange={(e) => set('body', e.target.value)} /></Field>
      <Card style={{ padding: '4px 16px' }}><SwitchRow theme="lab" label="멤버에게 알림 보내기" help="일정 변경·안내·요청은 기본으로 켜져 있어요" on={nOn} onChange={(v) => set('notify', v)} /></Card>
      <Btn theme="lab" onClick={save} disabled={busy}>{id ? '저장' : '등록'}</Btn>
    </Page>
  );
}
export default function P() { return <Guard theme="lab" lab><Suspense><Write /></Suspense></Guard>; }
