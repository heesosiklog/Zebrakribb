'use client';
import { useEffect, useState } from 'react';
import { supabase } from '../../../lib/supabase';
import { useAuth } from '../../../lib/auth';
import Guard from '../../../lib/guard';
import { Page, Header, Chips, List, Row, Tag, Fab, Empty, Loading, Section, Icon } from '../../../lib/ui';
import { noticeWhen } from '../../../lib/room';
import { today } from '../../../lib/date';

function Notices() {
  const { nameOf } = useAuth();
  const [rows, setRows] = useState(null);
  const [f, setF] = useState('전체');
  useEffect(() => { supabase.from('room_notices').select('*').order('created_at', { ascending: false }).then(({ data }) => setRows(data || [])); }, []);
  const td = today();
  const list = (rows || []).filter((n) => f === '전체' || n.kind === f);
  const upcoming = list.filter((n) => !n.date || n.date >= td || n.kind === '안내').sort((a, b) => (a.date || '9').localeCompare(b.date || '9'));
  const past = list.filter((n) => !upcoming.includes(n));
  const item = (n) => (
    <Row key={n.id} href={`/room/notices/${n.id}`} style={{ alignItems: 'flex-start' }}>
      <Tag k={n.kind} />
      <span style={{ display: 'flex', flexDirection: 'column', gap: 3, minWidth: 0 }}>
        <span style={{ fontSize: 15, fontWeight: 700 }}>{n.title}</span>
        {noticeWhen(n) && <span style={{ fontSize: 12 }}>{noticeWhen(n)}</span>}
        <span style={{ fontSize: 12, color: '#5F6458' }}>{nameOf(n.author_id)} · {n.created_at.slice(0, 10)}</span>
      </span>
    </Row>
  );
  return (
    <Page theme="room">
      <Header title="공지사항" back="/room" theme="room" />
      <Chips theme="room" value={f} onChange={setF} options={['전체', '점검', '일정', '안내'].map((k) => ({ v: k, l: k, tag: k }))} />
      {rows === null ? <Loading /> : !list.length ? <Empty icon={Icon.mega('#5F6458')} text="아직 공지사항이 없어요" /> : <>
        {upcoming.length > 0 && <Section title="예정"><List>{upcoming.map(item)}</List></Section>}
        {past.length > 0 && <Section title="지난 공지"><List>{past.map(item)}</List></Section>}
      </>}
      <Fab href="/room/notices/write" theme="room" label="공지 등록" />
    </Page>
  );
}
export default function P() { return <Guard theme="room"><Notices /></Guard>; }
