'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { supabase } from '../../../../lib/supabase';
import { useAuth } from '../../../../lib/auth';
import Guard from '../../../../lib/guard';
import { Page, Header, Card, Tag, Info, MoreMenu, Confirm, Loading } from '../../../../lib/ui';
import { noticeWhen } from '../../../../lib/room';

function Detail() {
  const { id } = useParams(); const router = useRouter();
  const { me, isAdmin, nameOf } = useAuth();
  const [n, setN] = useState(null); const [del, setDel] = useState(false);
  useEffect(() => { supabase.from('room_notices').select('*').eq('id', id).single().then(({ data }) => setN(data || false)); }, [id]);
  if (n === null) return <Page theme="room"><Header title="공지 상세" back="/room/notices" theme="room" /><Loading /></Page>;
  if (!n) return <Page theme="room"><Header title="공지 상세" back="/room/notices" theme="room" /><p>삭제된 공지예요</p></Page>;
  const can = n.author_id === me.id || isAdmin;
  return (
    <Page theme="room">
      <Header title="공지 상세" back="/room/notices" theme="room" right={<MoreMenu theme="room" canEdit={can} onEdit={() => router.push(`/room/notices/write?id=${id}`)} onDelete={() => setDel(true)} />} />
      <Card>
        <div><Tag k={n.kind} /></div>
        <h2 style={{ margin: 0, fontSize: 20 }}>{n.title}</h2>
        <div style={{ fontSize: 13, color: '#5F6458' }}>{nameOf(n.author_id)} · {n.created_at.slice(0, 10)}</div>
        <div><Info label={n.kind === '안내' ? '적용' : '날짜'}>{noticeWhen(n)}</Info></div>
        {n.body && <div style={{ fontSize: 15, lineHeight: 1.65, whiteSpace: 'pre-line' }}>{n.body}</div>}
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {n.show_main && <span style={{ fontSize: 12, padding: '4px 8px', borderRadius: 6, background: '#EEF0E8' }}>Room 메인에 표시 중</span>}
          {n.notify && <span style={{ fontSize: 12, padding: '4px 8px', borderRadius: 6, background: '#EEF0E8' }}>알림 보냄</span>}
        </div>
      </Card>
      <Confirm open={del} title="이 공지를 삭제할까요?" body="삭제하면 되돌릴 수 없어요." onCancel={() => setDel(false)} onOk={async () => { await supabase.from('room_notices').delete().eq('id', id); router.replace('/room/notices'); }} />
    </Page>
  );
}
export default function P() { return <Guard theme="room"><Detail /></Guard>; }
