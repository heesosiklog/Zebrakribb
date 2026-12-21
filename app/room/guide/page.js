'use client';
import { useEffect, useState } from 'react';
import { supabase } from '../../../lib/supabase';
import { useAuth } from '../../../lib/auth';
import Guard from '../../../lib/guard';
import { Page, Header, List, Row, Tag, Fab, Empty, Loading, Input, Section, Icon } from '../../../lib/ui';
import { today, addDays } from '../../../lib/date';

const CATS = ['연락처', '먹이 주기', '이용 규칙', '장비·수질'];

function Guide() {
  const { nameOf } = useAuth();
  const [rows, setRows] = useState(null); const [q, setQ] = useState('');
  useEffect(() => { supabase.from('guide_docs').select('*').order('updated_at', { ascending: false }).then(({ data }) => setRows(data || [])); }, []);
  const s = q.trim().toLowerCase();
  const hit = (d) => !s || (d.title + ' ' + JSON.stringify(d.data)).toLowerCase().includes(s);
  const fresh = addDays(today(), -3);
  return (
    <Page theme="room">
      <Header title="매뉴얼" back="/room" theme="room" />
      <div style={{ position: 'relative' }}><span style={{ position: 'absolute', left: 14, top: 15 }}>{Icon.search('#5F6458')}</span><Input aria-label="문서 검색" placeholder="문서 검색" value={q} onChange={(e) => setQ(e.target.value)} style={{ paddingLeft: 40 }} /></div>
      {rows === null ? <Loading /> : !rows.length ? <Empty icon={Icon.doc('#5F6458')} text={'아직 매뉴얼이 없어요\n먹이 주기 방법, 이용 규칙, 연락처를 올려 두세요'} /> : CATS.map((c) => {
        const list = rows.filter((d) => d.category === c && hit(d));
        if (!list.length) return null;
        return (
          <Section key={c} title={c}>
            <List>{list.map((d) => (
              <Row key={d.id} href={`/room/guide/${d.id}`}>
                <span style={{ display: 'flex', flexDirection: 'column', gap: 3, minWidth: 0, flexGrow: 1 }}>
                  <span style={{ display: 'flex', gap: 6, alignItems: 'center' }}><span style={{ fontSize: 15, fontWeight: 700 }}>{d.title}</span>{d.updated_at.slice(0, 10) >= fresh && <span style={{ fontSize: 10, fontWeight: 700, color: '#FFF', background: '#B4472F', borderRadius: 4, padding: '1px 5px' }}>NEW</span>}</span>
                  <span style={{ fontSize: 12, color: '#5F6458' }}>{d.updated_at.slice(0, 10)} 업데이트 · {nameOf(d.updated_by || d.author_id)}</span>
                </span>
                {Icon.chev('#5F6458')}
              </Row>))}</List>
          </Section>
        );
      })}
      {rows && s && !rows.some(hit) && <Empty text="검색 결과가 없어요" />}
      <Fab href="/room/guide/write" theme="room" label="문서 등록" />
    </Page>
  );
}
export default function P() { return <Guard theme="room"><Guide /></Guard>; }
