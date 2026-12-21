'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { supabase } from '../../../../lib/supabase';
import { useAuth } from '../../../../lib/auth';
import Guard from '../../../../lib/guard';
import { Page, Header, Card, Tag, Info, MoreMenu, Confirm, Loading, Btn, Section, Input } from '../../../../lib/ui';
import { crossText } from '../../../../lib/room';
import { when } from '../../../../lib/date';

function Detail() {
  const { id } = useParams(); const router = useRouter();
  const { me, isAdmin, nameOf } = useAuth();
  const [l, setL] = useState(null); const [all, setAll] = useState([]);
  const [del, setDel] = useState(false); const [dead, setDead] = useState(false);
  const [edit, setEdit] = useState(false); const [cnt, setCnt] = useState({ f: 0, m: 0 });
  const load = async () => { const { data } = await supabase.from('fish_lines').select('*'); setAll(data || []); const x = (data || []).find((y) => String(y.id) === String(id)); setL(x || false); if (x) setCnt({ f: x.female, m: x.male }); };
  useEffect(() => { load(); }, [id]);
  if (l === null) return <Page theme="room"><Header title="계통 상세" back="/room/lines" theme="room" /><Loading /></Page>;
  if (!l) return <Page theme="room"><Header title="계통 상세" back="/room/lines" theme="room" /><p>삭제된 계통이에요</p></Page>;
  const can = l.owner_id === me.id || l.author_id === me.id || isAdmin;
  const isDead = l.status === '폐사';
  const log = (text) => [...(l.log || []), { at: new Date().toISOString(), by: me.id, text }];
  const saveCnt = async () => { await supabase.from('fish_lines').update({ female: cnt.f, male: cnt.m, log: log(`개체 수 ♀${l.female}·♂${l.male} → ♀${cnt.f}·♂${cnt.m}`) }).eq('id', id); setEdit(false); load(); };
  const step = (k, d) => setCnt((c) => ({ ...c, [k]: Math.max(0, c[k] + d) }));
  const stepper = (k, label) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <span style={{ width: 20, fontWeight: 700 }}>{label}</span>
      <button type="button" aria-label={label + ' 빼기'} onClick={() => step(k, -1)} style={stBtn}>−</button>
      <Input inputMode="numeric" value={cnt[k]} onChange={(e) => setCnt((c) => ({ ...c, [k]: Math.max(0, parseInt(e.target.value || '0', 10) || 0) }))} style={{ width: 70, textAlign: 'center' }} aria-label={label + ' 수'} />
      <button type="button" aria-label={label + ' 더하기'} onClick={() => step(k, 1)} style={stBtn}>+</button>
    </div>
  );
  return (
    <Page theme="room">
      <Header title="계통 상세" back="/room/lines" theme="room" right={<MoreMenu theme="room" canEdit={can} onEdit={() => router.push(`/room/lines/write?id=${id}`)} onDelete={() => setDel(true)} />} />
      <Card style={{ background: isDead ? '#E6E7E2' : '#FFFFFF' }}>
        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}><span style={{ fontWeight: 700, color: '#5F6458' }}>#{l.tag}</span>{isDead ? <Tag k="폐사" label="폐사" style={{ background: '#C9CBC4', color: '#3D3F39' }} /> : <><Tag k={l.kind} /><Tag k="유지" label="유지" /></>}</div>
        <h2 style={{ margin: 0, fontSize: 20 }}>{l.name}</h2>
        <div>
          <Info label="유전자형">{l.genotype}</Info>
          <Info label="출생일">{l.dob}</Info>
          <Info label="담당자">{nameOf(l.owner_id)}</Info>
          <Info label="교배">{crossText(l, nameOf, all)}</Info>
          <Info label="비고">{l.note}</Info>
        </div>
      </Card>
      <Card>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: 14, fontWeight: 700 }}>개체 수</span>
          {!edit && <button type="button" onClick={() => setEdit(true)} style={{ border: 'none', background: 'transparent', font: 'inherit', color: '#4A5A43', fontWeight: 700, padding: 8, cursor: 'pointer' }}>변경</button>}
        </div>
        {!edit ? <div style={{ fontSize: 18, fontWeight: 700 }}>♀{l.female} · ♂{l.male} <span style={{ fontSize: 14, fontWeight: 400, color: '#5F6458' }}>합계 {l.female + l.male}</span></div> : <>
          {stepper('f', '♀')}{stepper('m', '♂')}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}><Btn theme="room" kind="secondary" onClick={() => { setEdit(false); setCnt({ f: l.female, m: l.male }); }} style={{ height: 44 }}>취소</Btn><Btn theme="room" onClick={saveCnt} style={{ height: 44 }}>저장</Btn></div>
        </>}
      </Card>
      {(l.log || []).length > 0 && <Section title="변경 기록"><Card style={{ gap: 6 }}>{(l.log || []).slice().reverse().map((g, i) => <div key={i} style={{ fontSize: 13, lineHeight: 1.5 }}><span style={{ color: '#5F6458' }}>{when(g.at)} · {nameOf(g.by)}</span><br />{g.text}</div>)}</Card></Section>}
      {can && <Btn theme="room" kind={isDead ? 'secondary' : 'dangerOutline'} onClick={() => (isDead ? supabase.from('fish_lines').update({ status: '유지', log: log('유지로 되돌림') }).eq('id', id).then(load) : setDead(true))}>{isDead ? '유지로 되돌리기' : '폐사로 변경'}</Btn>}
      <Confirm open={dead} title="폐사로 바꿀까요?" body="목록 맨 아래에 회색으로 보여요. 나중에 되돌릴 수 있어요." okLabel="폐사로 변경" onCancel={() => setDead(false)} onOk={async () => { await supabase.from('fish_lines').update({ status: '폐사', log: log('폐사로 변경') }).eq('id', id); setDead(false); load(); }} />
      <Confirm open={del} title="이 계통을 삭제할까요?" body="삭제하면 되돌릴 수 없어요." onCancel={() => setDel(false)} onOk={async () => { await supabase.from('fish_lines').delete().eq('id', id); router.replace('/room/lines'); }} />
    </Page>
  );
}
const stBtn = { width: 44, height: 44, borderRadius: 10, border: '1px solid #DDE2D3', background: '#FFF', fontSize: 20, fontWeight: 700, color: '#4A5A43', cursor: 'pointer' };
export default function P() { return <Guard theme="room"><Detail /></Guard>; }
