'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { supabase } from '../../../../lib/supabase';
import { useAuth } from '../../../../lib/auth';
import Guard from '../../../../lib/guard';
import { Page, Header, Card, Tag, MoreMenu, Confirm, Loading, Files, Section, NumberedRows, Empty } from '../../../../lib/ui';

function Detail() {
  const { id } = useParams(); const router = useRouter();
  const { me, isAdmin, nameOf } = useAuth();
  const [x, setX] = useState(null); const [del, setDel] = useState(false);
  useEffect(() => { supabase.from('guide_docs').select('*').eq('id', id).single().then(({ data }) => setX(data || false)); }, [id]);
  if (x === null) return <Page theme="room"><Header title="매뉴얼" back="/room/guide" theme="room" /><Loading /></Page>;
  if (!x) return <Page theme="room"><Header title="매뉴얼" back="/room/guide" theme="room" /><p>삭제된 문서예요</p></Page>;
  const d = x.data || {};
  const can = x.author_id === me.id || isAdmin;
  const ol = (arr) => <ol style={{ margin: 0, paddingLeft: 22, display: 'flex', flexDirection: 'column', gap: 6, fontSize: 15, lineHeight: 1.55 }}>{arr.map((s, i) => <li key={i}>{s}</li>)}</ol>;
  return (
    <Page theme="room">
      <Header title="매뉴얼" back="/room/guide" theme="room" right={<MoreMenu theme="room" canEdit={can} onEdit={() => router.push(`/room/guide/write?id=${id}`)} onDelete={() => setDel(true)} />} />
      <Card>
        <div><Tag k={x.category} /></div>
        <h2 style={{ margin: 0, fontSize: 20 }}>{x.title}</h2>
        <div style={{ fontSize: 12, color: '#5F6458' }}>{x.updated_at.slice(0, 10)} 업데이트 · {nameOf(x.updated_by || x.author_id)}</div>
      </Card>
      {x.category === '연락처' && <>
        <Card style={{ gap: 0 }}>{(d.contacts || []).map((c, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 0', borderBottom: '1px solid #F1F3E8' }}>
            <span style={{ display: 'flex', flexDirection: 'column', gap: 2, flexGrow: 1 }}><span style={{ fontWeight: 700 }}>{c.name} <span style={{ fontWeight: 400, fontSize: 13, color: '#5F6458' }}>{c.role}</span></span><span style={{ fontSize: 14 }}>{c.phone}</span></span>
            {c.phone && <a href={'tel:' + c.phone.replace(/[^0-9+]/g, '')} style={{ height: 40, padding: '0 14px', borderRadius: 10, background: '#4A5A43', color: '#FFF', display: 'flex', alignItems: 'center', fontWeight: 700, fontSize: 14, textDecoration: 'none' }}>전화</a>}
          </div>))}</Card>
        {d.memo && <Card><div style={{ whiteSpace: 'pre-line', lineHeight: 1.6 }}>{d.memo}</div></Card>}
      </>}
      {x.category === '먹이 주기' && <>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          {[['먹이 종류', d.food], ['1회 양', d.amount], ['하루 횟수', d.times], ['시간', d.time]].map(([l, v]) => <Card key={l} style={{ gap: 4, padding: 12 }}><span style={{ fontSize: 12, color: '#5F6458' }}>{l}</span><span style={{ fontWeight: 700 }}>{v || '—'}</span></Card>)}
        </div>
        {(d.steps || []).length > 0 && <Section title="주는 방법"><Card>{ol(d.steps)}</Card></Section>}
        {d.caution && <div style={{ background: '#F7E9B8', color: '#6B5310', borderRadius: 14, padding: 14, whiteSpace: 'pre-line', lineHeight: 1.6 }}><b>주의사항</b><br />{d.caution}</div>}
      </>}
      {x.category === '이용 규칙' && ((d.rules || []).length ? <NumberedRows theme="room" items={d.rules} /> : <Empty text="아직 적힌 규칙이 없어요" />)}
      {x.category === '장비·수질' && <>
        {(d.table || []).length > 0 && <Section title="기준값"><Card style={{ gap: 0, padding: '6px 16px' }}>{d.table.map((r, i) => <div key={i} style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 0.6fr', gap: 8, padding: '10px 0', borderBottom: '1px solid #F1F3E8', fontSize: 14 }}><b>{r.item}</b><span>{r.range}</span><span style={{ color: '#5F6458' }}>{r.unit}</span></div>)}</Card></Section>}
        {(d.steps || []).length > 0 && <Section title="사용 순서"><Card>{ol(d.steps)}</Card></Section>}
        {d.body && <Card><div style={{ whiteSpace: 'pre-line', lineHeight: 1.6 }}>{d.body}</div></Card>}
      </>}
      <Files files={x.attachments} />
      <Confirm open={del} title="이 문서를 삭제할까요?" body="삭제하면 되돌릴 수 없어요." onCancel={() => setDel(false)} onOk={async () => { await supabase.from('guide_docs').delete().eq('id', id); router.replace('/room/guide'); }} />
    </Page>
  );
}
export default function P() { return <Guard theme="room"><Detail /></Guard>; }
