'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { supabase } from '../../../../lib/supabase';
import { useAuth } from '../../../../lib/auth';
import Guard from '../../../../lib/guard';
import { Page, Header, Card, Tag, Info, MoreMenu, Confirm, Loading, Btn } from '../../../../lib/ui';
import { noticeWhen } from '../../../../lib/room';

function Detail() {
  const { id } = useParams(); const router = useRouter();
  const { me, isAdmin, nameOf } = useAuth();
  const [n, setN] = useState(null); const [del, setDel] = useState(false);
  useEffect(() => { supabase.from('lab_notices').select('*').eq('id', id).single().then(({ data }) => setN(data || false)); }, [id]);
  if (n === null) return <Page theme="lab"><Header title="공지 상세" back="/lab/notices" theme="lab" /><Loading /></Page>;
  if (!n) return <Page theme="lab"><Header title="공지 상세" back="/lab/notices" theme="lab" /><p>삭제된 공지예요</p></Page>;
  const can = n.author_id === me.id || isAdmin;
  return (
    <Page theme="lab">
      <Header title="공지 상세" back="/lab/notices" theme="lab" right={<MoreMenu theme="lab" canEdit={can} onEdit={() => router.push(`/lab/notices/write?id=${id}`)} onDelete={() => setDel(true)} />} />
      <Card>
        <div><Tag k={n.kind} /></div>
        <h2 style={{ margin: 0, fontSize: 20 }}>{n.title}</h2>
        <div style={{ fontSize: 13, color: '#7A6658' }}>{nameOf(n.author_id)} · {n.created_at.slice(0, 10)}{n.auto ? ' · 일정에서 자동 등록' : ''}</div>
        <div><Info label={{ '안내': '적용', '요청': '기한' }[n.kind] || '날짜'}>{noticeWhen(n)}</Info></div>
        {n.body && <div style={{ fontSize: 15, lineHeight: 1.65, whiteSpace: 'pre-line' }}>{n.body}</div>}
      </Card>
      {n.event_id && <Btn theme="lab" kind="secondary" href={`/lab/schedule?date=${n.event_date || n.date}&open=${encodeURIComponent(n.event_id + '@' + (n.event_date || n.date))}`}>일정에서 보기</Btn>}
      {n.res_id && <Btn theme="lab" kind="secondary" href={`/lab/resources/${n.res_id}`}>연구 자료에서 보기</Btn>}
      <Confirm open={del} title="이 공지를 삭제할까요?" body="삭제하면 되돌릴 수 없어요." onCancel={() => setDel(false)} onOk={async () => { await supabase.from('lab_notices').delete().eq('id', id); router.replace('/lab/notices'); }} />
    </Page>
  );
}
export default function P() { return <Guard theme="lab" lab><Detail /></Guard>; }
