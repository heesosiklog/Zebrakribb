'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { supabase } from '../../../../lib/supabase';
import { useAuth } from '../../../../lib/auth';
import Guard from '../../../../lib/guard';
import { notify } from '../../../../lib/notify';
import { Page, Header, Card, Tag, Info, MoreMenu, Confirm, Loading, Files, Links, Section, Btn, Input, Field, Area, SwitchRow, Sheet, Flash, useFlash } from '../../../../lib/ui';
import { isLow, STOCK_CATS } from '../../../../lib/labdata';
import { today, addDays, when } from '../../../../lib/date';

function Detail() {
  const { id } = useParams(); const router = useRouter();
  const { me, isAdmin, labMembers, nameOf } = useAuth();
  const [r, setR] = useState(null); const [del, setDel] = useState(false);
  const [qtyEdit, setQtyEdit] = useState(null);
  const [req, setReq] = useState(null); const [inbound, setInbound] = useState(null);
  const [flash, show] = useFlash();
  const load = () => supabase.from('lab_resources').select('*').eq('id', id).single().then(({ data }) => setR(data || false));
  useEffect(() => { load(); }, [id]);
  if (r === null) return <Page theme="lab"><Header title="연구 자료 상세" back="/lab/resources" theme="lab" /><Loading /></Page>;
  if (!r) return <Page theme="lab"><Header title="연구 자료 상세" back="/lab/resources" theme="lab" /><p>삭제된 항목이에요</p></Page>;
  const can = r.author_id === me.id || isAdmin;
  const low = isLow(r); const stock = STOCK_CATS.includes(r.category); const o = r.order_info;
  const x = r.extra || {}; const p = r.purchase || {};
  const update = async (ch) => { const { data, error } = await supabase.from('lab_resources').update({ ...ch, updated_at: new Date().toISOString() }).eq('id', id).select().single(); if (error) { show(error.message); return null; } setR(data); return data; };
  const setQty = async (v) => {
    const before = isLow(r);
    const d = await update({ qty: Math.max(0, Number(v)) });
    if (d && !before && isLow(d)) notify({ members: labMembers, pref: 'stock', space: 'lab', kind: '재고 부족', text: `${d.name} 재고가 부족해요 (${d.qty} ${d.unit})`, link: `/lab/resources/${id}`, meId: me.id });
  };
  const sendReq = async () => {
    const info = { state: '요청됨', amount: req.amount, need: req.need, memo: req.memo, by: me.id, at: new Date().toISOString() };
    if (!(await update({ order_info: info }))) return;
    if (req.notice) {
      await supabase.from('lab_notices').insert({ kind: '요청', title: `${r.name} 주문 요청`, date: req.need || null, body: [`주문 수량: ${req.amount || '-'}`, `남은 양: ${r.qty ?? '-'} ${r.unit}`, req.memo].filter(Boolean).join('\n'), notify: true, res_id: r.id });
      notify({ members: labMembers, pref: 'lab_notice', space: 'lab', kind: '공지 · 요청', text: `${r.name} 주문 요청 (${req.need}까지)`, link: `/lab/resources/${id}`, meId: me.id });
    }
    setReq(null); show('주문을 요청했어요');
  };
  const steps = ['요청됨', '주문함', '입고'];
  const cur = o ? steps.indexOf(o.state) : -1;
  return (
    <Page theme="lab">
      <Header title="연구 자료 상세" back="/lab/resources" theme="lab" right={<MoreMenu theme="lab" canEdit={can} onEdit={() => router.push(`/lab/resources/write?id=${id}`)} onDelete={() => setDel(true)} />} />
      <Card>
        <div style={{ display: 'flex', gap: 6 }}><Tag k={r.category} />{p.mro && <Tag k="MRO" label="MRO" />}{x.kind && <Tag k="x" label={x.kind} />}</div>
        <h2 style={{ margin: 0, fontSize: 20 }}>{r.name}</h2>
        <div>
          <Info label="타깃">{x.target}</Info><Info label="숙주">{x.host}</Info><Info label="표지">{x.label}</Info><Info label="희석 배율">{x.dilution}</Info>
          <Info label="보관 위치">{r.location}</Info><Info label="계대">{x.passage}</Info><Info label="동결 날짜">{x.frozen}</Info><Info label="배양 조건">{x.culture}</Info>
          {r.category === '프로토콜' && <><Info label="작성자">{x.writer}</Info><Info label="작성일자">{x.written}</Info><Info label="나스 위치">{x.nas}</Info></>}
        </div>
      </Card>
      <Flash text={flash} />
      {r.category !== '프로토콜' && (
        <Card style={{ background: low ? '#FBE6E3' : '#FFF' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><span style={{ fontSize: 14, fontWeight: 700 }}>남은 양</span>{low && <span style={{ fontSize: 12, fontWeight: 700, padding: '2px 8px', borderRadius: 6, background: '#A3361F', color: '#FFF' }}>부족</span>}</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button type="button" aria-label="하나 빼기" onClick={() => setQty((Number(r.qty) || 0) - 1)} style={stBtn}>−</button>
            {qtyEdit === null ? <button type="button" onClick={() => setQtyEdit(String(r.qty ?? ''))} style={{ flexGrow: 1, height: 48, border: '1px solid #EADBD3', borderRadius: 12, background: '#FFF', font: 'inherit', fontSize: 22, fontWeight: 700, color: low ? '#A3361F' : '#3E2F24', cursor: 'pointer' }}>{r.qty ?? '—'} <span style={{ fontSize: 14, fontWeight: 500 }}>{r.unit}</span></button>
              : <Input autoFocus inputMode="decimal" value={qtyEdit} onChange={(e) => setQtyEdit(e.target.value)} onBlur={() => { if (qtyEdit !== '') setQty(qtyEdit); setQtyEdit(null); }} aria-label="남은 양" style={{ textAlign: 'center', fontSize: 20 }} />}
            <button type="button" aria-label="하나 더하기" onClick={() => setQty((Number(r.qty) || 0) + 1)} style={stBtn}>+</button>
          </div>
          <div style={{ fontSize: 12, color: '#7A6658' }}>부족 기준 {r.low_at ?? '없음'} {r.low_at !== null ? r.unit + ' 이하' : ''}{r.last_in ? ` · 최근 입고 ${r.last_in.at.slice(0, 10)} · +${r.last_in.amount} · ${nameOf(r.last_in.by)}` : ''}</div>
        </Card>
      )}
      {stock && (
        <Card>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 14, fontWeight: 700 }}>주문</span>
            <span style={{ fontSize: 12, fontWeight: 700, padding: '3px 8px', borderRadius: 6, ...(o ? (o.state === '주문함' ? { background: '#D6E6F2', color: '#24496B' } : { background: '#F7E9B8', color: '#6B5310' }) : low ? { background: '#F6D3D0', color: '#8A2A22' } : { background: '#EFEAE4', color: '#7A6658' }) }}>{o ? o.state : low ? '주문 필요' : '주문 없음'}</span>
          </div>
          {o && <>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 4 }}>
              {steps.map((s, i) => <div key={s} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}><span style={{ height: 6, borderRadius: 3, background: i <= cur ? '#6B5240' : '#EADBD3' }} /><span style={{ fontSize: 12, fontWeight: i === cur ? 700 : 400, color: i <= cur ? '#3E2F24' : '#7A6658' }}>{s}</span></div>)}
            </div>
            <div style={{ fontSize: 13, lineHeight: 1.6 }}>
              수량 <b>{o.amount || '-'}</b> · 필요한 날 <b>{o.need || '-'}</b><br />
              요청 {nameOf(o.by)} · {when(o.at)}{o.ordered_by ? <><br />주문 {nameOf(o.ordered_by)} · {when(o.ordered_at)}</> : null}
              {o.memo ? <><br />{o.memo}</> : null}
            </div>
            {o.state === '요청됨' ? <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <Btn theme="lab" kind="secondary" onClick={() => update({ order_info: null }).then(() => show('요청을 취소했어요'))} style={{ height: 44, fontSize: 14 }}>요청 취소</Btn>
              <Btn theme="lab" onClick={() => update({ order_info: { ...o, state: '주문함', ordered_by: me.id, ordered_at: new Date().toISOString() } }).then(() => show('주문했어요로 바꿨어요'))} style={{ height: 44, fontSize: 14 }}>주문했어요</Btn>
            </div> : <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <Btn theme="lab" kind="secondary" onClick={() => update({ order_info: { ...o, state: '요청됨', ordered_by: null, ordered_at: null } })} style={{ height: 44, fontSize: 14 }}>주문 취소</Btn>
              <Btn theme="lab" onClick={() => setInbound('')} style={{ height: 44, fontSize: 14 }}>입고 처리</Btn>
            </div>}
          </>}
          {!o && <Btn theme="lab" kind={low ? 'primary' : 'secondary'} onClick={() => setReq({ amount: '', need: addDays(today(), 7), memo: '', notice: true })} style={{ height: 44, fontSize: 14 }}>주문 요청</Btn>}
        </Card>
      )}
      {stock && r.category !== '세포주·균주' && (p.brand || p.vendor || p.catalog || p.lot) && <Section title="구매 정보"><Card style={{ gap: 0 }}><Info label="브랜드">{p.brand}</Info><Info label="구매대행">{p.vendor}</Info><Info label="카탈로그">{p.catalog}</Info><Info label="로트">{p.lot}</Info><Info label="MRO">{p.mro ? '예' : '아니요'}</Info></Card></Section>}
      {r.category === '프로토콜' && (x.steps || []).length > 0 && <Section title="순서"><Card><ol style={{ margin: 0, paddingLeft: 22, display: 'flex', flexDirection: 'column', gap: 6, lineHeight: 1.55 }}>{x.steps.filter(Boolean).map((s, i) => <li key={i}>{s}</li>)}</ol></Card></Section>}
      {x.memo && <Section title="메모"><Card><div style={{ whiteSpace: 'pre-line', lineHeight: 1.6 }}>{x.memo}</div></Card></Section>}
      {(x.links || []).length > 0 && <Section title={r.category === '프로토콜' ? '참고 링크' : '관련 링크'}><Links links={x.links} /></Section>}
      <Files files={r.attachments} />
      <Sheet open={!!req} onClose={() => setReq(null)} title="주문 요청">
        {req && <>
          <Field label="주문 수량"><Input value={req.amount} onChange={(e) => setReq({ ...req, amount: e.target.value })} placeholder="예: 2개, 1 box" /></Field>
          <Field label="필요한 날"><Input type="date" value={req.need} onChange={(e) => setReq({ ...req, need: e.target.value })} /></Field>
          <Field label="메모"><Area rows={2} style={{ minHeight: 70 }} value={req.memo} onChange={(e) => setReq({ ...req, memo: e.target.value })} /></Field>
          <SwitchRow theme="lab" label="공지사항에 '요청'으로 올리기" help="필요한 날이 공지의 기한이 돼요" on={req.notice} onChange={(v) => setReq({ ...req, notice: v })} />
          <Btn theme="lab" onClick={sendReq}>요청 보내기</Btn>
        </>}
      </Sheet>
      <Sheet open={inbound !== null} onClose={() => setInbound(null)} title="입고 처리">
        <Field label={`입고한 양 (${r.unit})`}><Input autoFocus inputMode="decimal" value={inbound || ''} onChange={(e) => setInbound(e.target.value)} /></Field>
        <div style={{ fontSize: 13, color: '#7A6658' }}>남은 양에 더하고 주문 기록을 마쳐요</div>
        <Btn theme="lab" disabled={!inbound} onClick={async () => { const n = Number(inbound) || 0; await update({ qty: (Number(r.qty) || 0) + n, order_info: null, last_in: { amount: n, by: me.id, at: new Date().toISOString() } }); setInbound(null); show(`입고했어요 (+${n} ${r.unit})`); }}>입고</Btn>
      </Sheet>
      <Confirm open={del} title="이 항목을 삭제할까요?" body="삭제하면 되돌릴 수 없어요." onCancel={() => setDel(false)} onOk={async () => { await supabase.from('lab_resources').delete().eq('id', id); router.replace('/lab/resources'); }} />
    </Page>
  );
}
const stBtn = { width: 48, height: 48, borderRadius: 12, border: '1px solid #EADBD3', background: '#FFF', fontSize: 22, fontWeight: 700, color: '#6B5240', cursor: 'pointer', flexShrink: 0 };
export default function P() { return <Guard theme="lab" lab><Detail /></Guard>; }
