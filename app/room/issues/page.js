'use client';
import { useEffect, useState } from 'react';
import { supabase } from '../../../lib/supabase';
import { useAuth } from '../../../lib/auth';
import Guard from '../../../lib/guard';
import { Page, Header, Chips, List, Row, Tag, Fab, Empty, Loading, Icon } from '../../../lib/ui';
import { when } from '../../../lib/date';

function Issues() {
  const { nameOf } = useAuth();
  const [rows, setRows] = useState(null);
  const [f, setF] = useState('미해결');
  useEffect(() => { supabase.from('room_issues').select('*').order('found_at', { ascending: false }).then(({ data }) => setRows(data || [])); }, []);
  const list = (rows || []).filter((x) => f === '전체' || (f === '미해결' ? x.status !== '해결' : x.status === f));
  const cnt = (k) => (rows || []).filter((x) => (k === '미해결' ? x.status !== '해결' : x.status === k)).length;
  return (
    <Page theme="room">
      <Header title="문제 신고" back="/room" theme="room" />
      <Chips theme="room" value={f} onChange={setF} options={['미해결', '접수', '처리 중', '해결', '전체'].map((k) => ({ v: k, l: k === '전체' ? k : `${k} ${cnt(k)}`, tag: k }))} />
      {rows === null ? <Loading /> : !list.length ? <Empty icon={Icon.warn('#5F6458')} text={f === '미해결' ? '해결 안 된 문제가 없어요' : '해당하는 신고가 없어요'} /> : (
        <List>{list.map((x) => {
          const last = (x.log || []).slice(-1)[0];
          return (
            <Row key={x.id} href={`/room/issues/${x.id}`} style={{ alignItems: 'flex-start' }}>
              <span style={{ display: 'flex', flexDirection: 'column', gap: 5, minWidth: 0, flexGrow: 1 }}>
                <span style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}><Tag k={x.status} /><Tag k={x.kind} />{x.location && <span style={{ fontSize: 12, color: '#5F6458', alignSelf: 'center' }}>{x.location}</span>}</span>
                <span style={{ fontSize: 15, fontWeight: 700 }}>{x.title}</span>
                <span style={{ fontSize: 12, color: '#5F6458' }}>{when(x.found_at)} · {nameOf(x.author_id)}{last ? ` · ${nameOf(last.by)} ${last.status === '해결' ? '해결' : '확인'}` : ''}</span>
              </span>
              {Icon.chev('#5F6458')}
            </Row>
          );
        })}</List>
      )}
      <Fab href="/room/issues/write" theme="room" label="신고 등록" />
    </Page>
  );
}
export default function P() { return <Guard theme="room"><Issues /></Guard>; }
