'use client';
import { Suspense, useCallback, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { supabase } from '../../../lib/supabase';
import { useAuth } from '../../../lib/auth';
import Guard from '../../../lib/guard';
import { Page, Header, Card, Tag, Info, Btn, Field, Input, Area, Icon, Empty, Loading, Flash, useFlash, Confirm } from '../../../lib/ui';
import { loadLab } from '../../../lib/labdata';
import { presentersOf } from '../../../lib/lab';
import { loadAgenda, nextMeeting, prevMeeting, carryTarget, agendaHref } from '../../../lib/agenda';
import { addDays, dow, DOW, today } from '../../../lib/date';
import { tagColor } from '../../../lib/theme';

// 글 속의 https:// 주소는 누를 수 있게
const withLinks = (s) => s.split(/(https?:\/\/[^\s<>"']+)/g).map((x, i) => (i % 2 ? <a key={i} href={x} target="_blank" rel="noopener noreferrer" style={{ color: '#6B5240', textDecoration: 'underline' }}>{x}</a> : x));
const small = { height: 44, fontSize: 13, padding: 0 };

function Agenda() {
  const q = useSearchParams(); const router = useRouter();
  const id = Number(q.get('e')); const date = q.get('d') || '';
  const { me, isAdmin, nameOf } = useAuth();
  const [lab, setLab] = useState(null);
  const [items, setItems] = useState(null);
  const [form, setForm] = useState(null); // {id?, kind, text, detail}
  const [res, setRes] = useState(null); // {id, text}
  const [del, setDel] = useState(null);
  const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  const [flash, show] = useFlash();
  const reload = useCallback(() => loadAgenda(id, date).then(setItems).catch(() => { setItems([]); setErr('안건을 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.'); }), [id, date]);
  useEffect(() => { if (/^\d{4}-\d{2}-\d{2}$/.test(date)) loadLab(addDays(date, -200), addDays(date > today() ? date : today(), 200)).then(setLab); else setLab({ list: [], events: [], ovm: {} }); }, [date]);
  useEffect(() => { setItems(null); setForm(null); setRes(null); setErr(''); if (id && date) reload(); }, [reload, id, date]);

  if (!lab) return <Page theme="lab"><Header title="안건" back="/lab" theme="lab" /><Loading /></Page>;
  const occ = lab.list.find((e) => e.id === id && e.date === date && e.type === '미팅');
  if (!occ) return <Page theme="lab"><Header title="안건" back="/lab" theme="lab" /><Empty text="이 미팅을 찾을 수 없어요" /></Page>;
  const kind = occ.data.meetKind || '미팅'; const td = today();
  const pr = presentersOf(occ, lab.rot[occ.id], lab.configs);
  const prev = prevMeeting(lab, occ); const next = nextMeeting(lab, occ); const target = carryTarget(lab, occ);
  const list = items || []; const left = list.filter((x) => !x.done).length;

  const run = async (p, msg) => {
    if (busy) return false;
    setBusy(true); setErr('');
    const { error } = await p; await reload(); setBusy(false);
    if (error) { setErr(error.message); return false; }
    if (msg) show(msg);
    return true;
  };
  const upd = (x, ch, msg) => run(supabase.from('lab_agenda').update(ch).eq('id', x.id), msg);
  const submit = async () => {
    const r = { kind: form.kind, text: form.text.trim(), detail: form.detail.trim() };
    if (!r.text) { setErr('내용을 입력해 주세요'); return; }
    if (await run(form.id ? supabase.from('lab_agenda').update(r).eq('id', form.id) : supabase.from('lab_agenda').insert({ ...r, event_id: id, date }))) setForm(null);
  };
  const tab = (e, label, on) => (
    <button key={label} type="button" disabled={!e} aria-pressed={on ? 'true' : 'false'} onClick={() => e && !on && router.replace(agendaHref(e))}
      style={{ height: 56, borderRadius: 12, border: 'none', font: 'inherit', cursor: e && !on ? 'pointer' : 'default', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 2, background: on ? '#6B5240' : '#FFFFFF', color: on ? '#FFFFFF' : e ? '#6B5240' : '#7A6658' }}>
      <span style={{ fontSize: 11 }}>{label}</span><span style={{ fontSize: 15, fontWeight: 700 }}>{e ? e.date.slice(5) : '없음'}</span>
    </button>
  );
  return (
    <Page theme="lab">
      <Header title={occ.title || kind} back="/lab" theme="lab" />
      <div role="group" aria-label="미팅 날짜" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 }}>
        {tab(prev, '이전 미팅')}{tab(occ, date === td ? '오늘' : date < td ? '지난 미팅' : '이 미팅', true)}{tab(next, '다음 미팅')}
      </div>
      <Card style={{ gap: 0, padding: '4px 16px' }}>
        <Info label="시간">{date} ({DOW[dow(date)]}){occ.start_time ? ` · ${occ.start_time}${occ.end_time ? '–' + occ.end_time : ''}` : ''}</Info>
        <Info label="발표자">{pr.skipped ? '발표 없음 (다음 미팅으로 미룸)' : [pr.group, (pr.presenters || []).map(nameOf).join(', ')].filter(Boolean).join(' · ')}</Info>
        <Info label="장소">{occ.data.place}</Info>
      </Card>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '4px 4px 0' }}>
        <h2 style={{ margin: 0, fontSize: 16 }}>안건 {list.length}건</h2>
        <span style={{ fontSize: 13, color: '#7A6658' }}>{list.length ? (left ? `남은 안건 ${left}건` : '모두 끝났어요') : ''}</span>
      </div>
      {err && <div role="alert" style={{ color: '#A3361F', fontSize: 13, fontWeight: 700 }}>{err}</div>}
      {!items ? <Loading /> : list.map((x) => { const mine = (x.author_id === me.id || isAdmin) && !x.done; const writing = res && res.id === x.id; return (
        <div key={x.id} style={{ background: '#FFFFFF', borderRadius: 14, padding: '6px 14px 12px 6px', display: 'flex', gap: 2 }}>
          <button type="button" disabled={busy} aria-pressed={x.done ? 'true' : 'false'} aria-label={x.text + (x.done ? ' 끝남 취소' : ' 끝남으로 표시')} onClick={() => upd(x, { done: !x.done })} style={{ width: 44, height: 44, flexShrink: 0, border: 'none', background: 'transparent', cursor: 'pointer', padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <span style={{ width: 24, height: 24, borderRadius: 7, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', border: `2px solid ${x.done ? '#6B5240' : '#A8968A'}`, background: x.done ? '#6B5240' : '#FFFFFF' }}>{x.done && Icon.check('#FFFFFF')}</span>
          </button>
          <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 6, paddingTop: 11 }}>
            <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}><Tag k={x.kind} /><span style={{ fontSize: 15, fontWeight: 700, lineHeight: 1.4, minWidth: 0, overflowWrap: 'anywhere', color: x.done ? '#7A6658' : '#3E2F24' }}>{x.text}</span></div>
            {x.detail && <div style={{ fontSize: 13, lineHeight: 1.5, color: '#5C4A3D', whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>{withLinks(x.detail)}</div>}
            <div style={{ fontSize: 12, color: '#7A6658' }}>{nameOf(x.author_id) || '(나간 멤버)'}{x.from_date ? ` · ${x.from_date.slice(5)} 미팅에서 넘어옴` : ''}</div>
            {x.result && !writing && <div style={{ background: '#F7EDE8', borderRadius: 10, padding: '10px 12px', fontSize: 13, lineHeight: 1.5, overflowWrap: 'anywhere' }}><b>결론</b> {x.result}</div>}
            {writing && <>
              <Field label="결론"><Input autoFocus value={res.text} placeholder="정한 내용을 한 줄로" onChange={(e) => setRes({ ...res, text: e.target.value })} /></Field>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}><Btn theme="lab" kind="secondary" onClick={() => setRes(null)} style={small}>취소</Btn><Btn theme="lab" disabled={busy || !res.text.trim()} onClick={async () => { if (await upd(x, { result: res.text.trim(), done: true })) setRes(null); }} style={small}>저장</Btn></div>
            </>}
            {!x.done && !writing && (x.kind === '논의' ? <div style={{ display: 'grid', gridTemplateColumns: target ? '1fr 1fr' : '1fr', gap: 8 }}>
              <Btn theme="lab" onClick={() => setRes({ id: x.id, text: x.result })} style={{ ...small, background: '#F6DDE6', color: '#7A2E52' }}>결론 적기</Btn>
              {target && <Btn theme="lab" kind="secondary" disabled={busy} onClick={() => upd(x, { event_id: target.id, date: target.date, from_date: date }, `${target.date.slice(5)} 미팅으로 옮겼어요`)} style={small}>다음 미팅으로</Btn>}
            </div> : null)}
            {mine && !writing && <div style={{ display: 'flex', justifyContent: 'flex-end', margin: '-2px -10px -8px 0' }}>
              <button type="button" onClick={() => { setForm({ id: x.id, kind: x.kind, text: x.text, detail: x.detail }); setErr(''); }} style={{ ...txt, color: '#6B5240' }}>수정</button>
              <button type="button" onClick={() => setDel(x)} style={{ ...txt, color: '#A3361F' }}>삭제</button>
            </div>}
          </div>
        </div>); })}
      {items && !list.length && !form && <Empty text="아직 안건이 없어요" />}
      <Flash text={flash} tone="#F6DDE6" />
      {!form && date >= td && <Btn theme="lab" kind="dashed" aria-label="안건 등록" onClick={() => { setForm({ kind: '공유', text: '', detail: '' }); setErr(''); }}>{Icon.plus('#6B5240')}</Btn>}
      {form && <Card style={{ gap: 12 }}>
        <h2 style={{ margin: 0, fontSize: 16 }}>{form.id ? '안건 수정' : '안건 등록'}</h2>
        <div role="radiogroup" aria-label="종류" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          {['공유', '논의'].map((k) => { const c = tagColor(k); const on = form.kind === k; return <button key={k} type="button" role="radio" aria-checked={on ? 'true' : 'false'} onClick={() => setForm({ ...form, kind: k })} style={{ height: 44, borderRadius: 12, font: 'inherit', fontSize: 14, fontWeight: 700, cursor: 'pointer', background: c.bg, color: c.fg, border: `2px solid ${on ? c.fg : c.bg}` }}>{k}</button>; })}
        </div>
        <Field label="내용" required><Input value={form.text} placeholder="한 줄로 적어 주세요" onChange={(e) => setForm({ ...form, text: e.target.value })} /></Field>
        <Field label="자세한 내용·링크 (선택)"><Area rows={3} style={{ minHeight: 84 }} value={form.detail} onChange={(e) => setForm({ ...form, detail: e.target.value })} /></Field>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}><Btn theme="lab" kind="secondary" onClick={() => { setForm(null); setErr(''); }} style={{ height: 48 }}>취소</Btn><Btn theme="lab" disabled={busy} onClick={submit} style={{ height: 48 }}>{form.id ? '저장' : '등록'}</Btn></div>
      </Card>}
      <Confirm open={!!del} title="이 안건을 삭제할까요?" body="삭제하면 되돌릴 수 없어요." busy={busy} onCancel={() => setDel(null)} onOk={async () => { await run(supabase.from('lab_agenda').delete().eq('id', del.id), '삭제했어요'); setDel(null); setForm(null); }} />
    </Page>
  );
}
const txt = { height: 44, border: 'none', background: 'transparent', font: 'inherit', fontSize: 13, fontWeight: 700, cursor: 'pointer', padding: '0 10px' };
export default function P() { return <Guard theme="lab" lab><Suspense><Agenda /></Suspense></Guard>; }
