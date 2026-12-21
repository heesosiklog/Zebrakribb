'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { supabase } from '../../../../lib/supabase';
import { useAuth } from '../../../../lib/auth';
import Guard from '../../../../lib/guard';
import { Page, Header, Card, Tag, Info, MoreMenu, Confirm, Loading, Files, Section } from '../../../../lib/ui';
import { when } from '../../../../lib/date';
import { tagColor } from '../../../../lib/theme';

function Detail() {
  const { id } = useParams(); const router = useRouter();
  const { me, isAdmin, nameOf } = useAuth();
  const [x, setX] = useState(null); const [del, setDel] = useState(false);
  const load = () => supabase.from('room_issues').select('*').eq('id', id).single().then(({ data }) => setX(data || false));
  useEffect(() => { load(); }, [id]);
  if (x === null) return <Page theme="room"><Header title="신고 상세" back="/room/issues" theme="room" /><Loading /></Page>;
  if (!x) return <Page theme="room"><Header title="신고 상세" back="/room/issues" theme="room" /><p>삭제된 신고예요</p></Page>;
  const can = x.author_id === me.id || isAdmin;
  const setStatus = async (s) => {
    if (s === x.status) return;
    const log = [...(x.log || []), { status: s, by: me.id, at: new Date().toISOString() }];
    await supabase.from('room_issues').update({ status: s, log }).eq('id', id); load();
  };
  const w = x.water || {};
  return (
    <Page theme="room">
      <Header title="신고 상세" back="/room/issues" theme="room" right={<MoreMenu theme="room" canEdit={can} onEdit={() => router.push(`/room/issues/write?id=${id}`)} onDelete={() => setDel(true)} />} />
      <Card>
        <div style={{ display: 'flex', gap: 6 }}><Tag k={x.status} /><Tag k={x.kind} /></div>
        <h2 style={{ margin: 0, fontSize: 20 }}>{x.title}</h2>
        <div>
          <Info label="발견">{when(x.found_at)}</Info>
          <Info label="위치">{x.location}</Info>
          {x.kind === '수질' && <Info label="수질 값">{[w.ph && 'pH ' + w.ph, w.ec && w.ec + ' µS/cm', w.temp && w.temp + ' °C', w.other].filter(Boolean).join(' · ')}</Info>}
          <Info label="올린 사람">{nameOf(x.author_id)} · {when(x.created_at)}</Info>
          <Info label="처리">{(x.log || []).map((l) => `${nameOf(l.by)} ${l.status === '해결' ? '해결' : l.status === '처리 중' ? '처리 중' : '확인'} (${when(l.at)})`).join('\n')}</Info>
        </div>
        {x.body && <div style={{ fontSize: 15, lineHeight: 1.65, whiteSpace: 'pre-line' }}>{x.body}</div>}
        <Files files={x.photos} />
      </Card>
      <Section title="상태 변경">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 }}>
          {['접수', '처리 중', '해결'].map((s) => { const c = tagColor(s); const on = x.status === s; return (
            <button key={s} type="button" aria-pressed={on ? 'true' : 'false'} onClick={() => setStatus(s)} style={{ height: 48, borderRadius: 12, font: 'inherit', fontSize: 15, fontWeight: 700, cursor: 'pointer', background: on ? c.bg : '#FFFFFF', color: c.fg, border: on ? `2px solid ${c.fg}` : '1px solid #DDE2D3' }}>{s}</button>); })}
        </div>
        <div style={{ fontSize: 12, color: '#5F6458' }}>바꾸면 내 이름으로 기록돼요</div>
      </Section>
      <Confirm open={del} title="이 신고를 삭제할까요?" body="삭제하면 되돌릴 수 없어요." onCancel={() => setDel(false)} onOk={async () => { await supabase.from('room_issues').delete().eq('id', id); router.replace('/room/issues'); }} />
    </Page>
  );
}
export default function P() { return <Guard theme="room"><Detail /></Guard>; }
