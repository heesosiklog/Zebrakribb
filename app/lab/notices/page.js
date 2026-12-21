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
  const [rows, setRows] = useState(null); const [f, setF] = useState('전체');
  useEffect(() => { supabase.from('lab_notices').select('*').order('created_at', { ascending: false }).then(({ data }) => setRows(data || [])); }, []);
  const td = today();
  const list = (rows || []).filter((n) => f === '전체' || n.kind === f);
  const up = list.filter((n) => !n.date || n.date >= td || n.kind === '안내');
  const past = list.filter((n) => !up.includes(n));
  const item = (n) => (
    <Row key={n.id} href={`/lab/notices/${n.id}`} style={{ alignItems: 'flex-start' }}>
      <Tag k={n.kind} />
      <span style={{ display: 'flex', flexDirection: 'column', gap: 3, minWidth: 0 }}>
        <span style={{ fontSize: 15, fontWeight: 700 }}>{n.title}</span>
        {noticeWhen(n) && <span style={{ fontSize: 12 }}>{noticeWhen(n)}</span>}
        {n.body && <span style={{ fontSize: 12, color: '#5C4A3D', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{n.body.split('\n')[0]}</span>}
        <span style={{ fontSize: 12, color: '#7A6658' }}>{nameOf(n.author_id)}{n.auto ? ' · 일정에서 자동 등록' : ''} · {n.created_at.slice(0, 10)}</span>
      </span>
    </Row>
  );
  return (
    <Page theme="lab">
      <Header title="공지사항" back="/lab" theme="lab" />
      <Chips theme="lab" value={f} onChange={setF} options={['전체', '일정 변경', '안내', '공유', '요청'].map((k) => ({ v: k, l: k, tag: k === '전체' ? undefined : k }))} />
      {rows === null ? <Loading /> : !list.length ? <Empty icon={Icon.mega('#7A6658')} text="아직 공지사항이 없어요" /> : <>
        {up.length > 0 && <Section title="예정"><List>{up.map(item)}</List></Section>}
        {past.length > 0 && <Section title="지난 공지"><List>{past.map(item)}</List></Section>}
      </>}
      <Fab href="/lab/notices/write" theme="lab" label="공지 등록" />
    </Page>
  );
}
export default function P() { return <Guard theme="lab" lab><Notices /></Guard>; }
