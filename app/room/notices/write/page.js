'use client';
import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { supabase } from '../../../../lib/supabase';
import { useAuth } from '../../../../lib/auth';
import Guard from '../../../../lib/guard';
import { notify } from '../../../../lib/notify';
import { Page, Header, Field, Input, Area, Chips, Btn, SwitchRow, Card, TimeInput, DateInput } from '../../../../lib/ui';
import { today } from '../../../../lib/date';

const DEF_NOTIFY = { '점검': true, '일정': false, '안내': true };

function Write() {
  const q = useSearchParams(); const id = q.get('id');
  const router = useRouter();
  const { me, members } = useAuth();
  const [f, setF] = useState({ kind: '점검', title: '', date: today(), start_time: '', end_time: '', body: '', show_main: true, notify: null });
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  useEffect(() => { if (id) supabase.from('room_notices').select('*').eq('id', id).single().then(({ data }) => data && setF({ ...data, start_time: data.start_time || '', end_time: data.end_time || '', date: data.date || '' })); }, [id]);
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const nOn = f.notify === null ? DEF_NOTIFY[f.kind] : f.notify;
  const save = async () => {
    if (!f.title.trim()) { setErr('제목을 입력해 주세요'); return; }
    setBusy(true);
    const row = { kind: f.kind, title: f.title.trim(), date: f.date || null, start_time: f.kind === '안내' ? null : f.start_time || null, end_time: f.kind === '안내' ? null : f.end_time || null, body: f.body, show_main: f.show_main, notify: nOn };
    const r = id ? await supabase.from('room_notices').update(row).eq('id', id).select().single() : await supabase.from('room_notices').insert(row).select().single();
    setBusy(false);
    if (r.error) { setErr(r.error.message); return; }
    if (nOn) notify({ members, pref: 'room_notice', space: 'room', kind: '공지 · ' + f.kind, text: (id ? '공지 수정: ' : '') + row.title, link: `/room/notices/${r.data.id}`, meId: me.id });
    router.replace(id ? `/room/notices/${id}` : '/room/notices');
  };
  return (
    <Page theme="room">
      <Header title={id ? '공지 수정' : '공지 등록'} close back={id ? `/room/notices/${id}` : '/room/notices'} theme="room" />
      <Field label="종류"><Chips theme="room" value={f.kind} onChange={(v) => setF((x) => ({ ...x, kind: v, notify: null }))} options={['점검', '일정', '안내'].map((k) => ({ v: k, l: k, tag: k }))} /></Field>
      <Field label="제목" required error={err}><Input value={f.title} onChange={(e) => set('title', e.target.value)} /></Field>
      <Field label={f.kind === '안내' ? '언제부터 적용' : '날짜'}><DateInput theme="room" value={f.date || ''} onChange={(v) => set('date', v)} /></Field>
      {f.kind !== '안내' && <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <Field label="시작 (선택)"><TimeInput theme="room" label="시작 (선택)" value={f.start_time} onChange={(v) => set('start_time', v)} /></Field>
        <Field label="끝 (선택)"><TimeInput theme="room" label="끝 (선택)" value={f.end_time} onChange={(v) => set('end_time', v)} /></Field>
      </div>}
      <Field label="내용"><Area value={f.body} onChange={(e) => set('body', e.target.value)} /></Field>
      <Card style={{ gap: 0, padding: '4px 16px' }}>
        <SwitchRow theme="room" label="Room 메인에 표시" help="메인 위 공지 카드에 보여요" on={f.show_main} onChange={(v) => set('show_main', v)} />
        <SwitchRow theme="room" label="멤버에게 알림 보내기" help="점검·안내는 기본으로 켜져 있어요" on={nOn} onChange={(v) => set('notify', v)} />
      </Card>
      <Btn theme="room" onClick={save} disabled={busy}>{id ? '저장' : '등록'}</Btn>
    </Page>
  );
}
export default function P() { return <Guard theme="room"><Suspense><Write /></Suspense></Guard>; }
