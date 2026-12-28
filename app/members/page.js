'use client';
import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import Guard from '../../lib/guard';
import { notify } from '../../lib/notify';
import { groupsAt } from '../../lib/lab';
import { today, addDays } from '../../lib/date';
import { Page, Header, Switch, SwitchRow, Sheet, Btn, Flash, useFlash, Input, Chips, DateInput } from '../../lib/ui';

function Members() {
  const { me, allMembers, refresh } = useAuth();
  const [sheet, setSheet] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [flash, show] = useFlash();
  const [cfg, setCfg] = useState([]);
  const [duties, setDuties] = useState({});
  const M = allMembers.filter((m) => !m.removed);
  useEffect(() => {
    supabase.from('pgroup_configs').select('*').then(({ data }) => setCfg(data || []));
    supabase.from('duty').select('user_id').gte('date', today()).then(({ data }) => { const c = {}; (data || []).forEach((r) => { if (r.user_id) c[r.user_id] = (c[r.user_id] || 0) + 1; }); setDuties(c); });
  }, []);
  const groupName = (id) => (groupsAt(cfg, today()).find((g) => (g.members || []).includes(id)) || {}).name || '';
  const admins = M.filter((m) => m.is_admin).length;

  const upd = async (m, ch, msg) => {
    const { error } = await supabase.from('profiles').update({ ...ch, seen_by_admin: true }).eq('id', m.id);
    if (error) { show(error.message); return false; }
    await refresh(); if (msg) show(msg); return true;
  };
  // 발표 그룹에서 빼기: 오늘부터 적용되는 새 구성 저장
  const dropFromGroups = async (id) => {
    const g = groupsAt(cfg, today());
    if (!g.some((x) => (x.members || []).includes(id))) return;
    const next = g.map((x) => ({ ...x, members: (x.members || []).filter((u) => u !== id) }));
    await supabase.from('pgroup_configs').upsert({ from_date: today(), groups: next });
    const { data } = await supabase.from('pgroup_configs').select('*'); setCfg(data || []);
  };
  const labOn = async (m) => {
    if (await upd(m, { lab_access: true }, `${m.name}님이 Lab 그룹에 들어갔어요. 발표 그룹은 일정 › 발표 그룹 관리에서 정해 주세요.`))
      notify({ members: [m], space: 'home', kind: 'Lab 접근', text: 'Zebrafish Lab이 열렸어요', link: '/', meId: me.id });
  };
  const toggleLab = (m) => (m.lab_access ? setConfirm({ kind: 'lab', m }) : labOn(m));
  const S = M.find((m) => m.id === sheet);
  useEffect(() => { if (S && !S.seen_by_admin) supabase.from('profiles').update({ seen_by_admin: true }).eq('id', S.id).then(() => refresh()); }, [sheet]);

  const badge = (t, bg, fg) => <span key={t} style={{ fontSize: 11, fontWeight: 700, padding: '2px 6px', borderRadius: 6, background: bg, color: fg }}>{t}</span>;
  const row = (m) => (
    <div key={m.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px 10px 10px', background: '#FFFFFF', borderRadius: 14 }}>
      <button type="button" onClick={() => { setSheet(m.id); setConfirm(null); }} aria-label={m.name + ' 관리 열기'} style={{ border: 'none', background: 'transparent', padding: '2px 0', font: 'inherit', color: 'inherit', textAlign: 'left', cursor: 'pointer', flexGrow: 1, minWidth: 0, display: 'flex', alignItems: 'center', gap: 10 }}>
        <span style={{ width: 40, height: 40, borderRadius: 20, background: '#E8DCCD', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, color: '#6B5240', flexShrink: 0 }}>{m.name.slice(0, 1)}</span>
        <span style={{ display: 'flex', flexDirection: 'column', gap: 3, minWidth: 0 }}>
          <span style={{ display: 'flex', gap: 4, alignItems: 'center', flexWrap: 'wrap' }}>
            <span style={{ fontSize: 15, fontWeight: 700 }}>{m.name}{m.id === me.id ? ' (나)' : ''}</span>
            {!m.seen_by_admin && !m.is_admin && badge('NEW', '#F6DDE6', '#7A2E52')}
            {m.is_admin && badge('관리자', '#E8DCCD', '#6B5240')}
            {m.no_duty && badge(m.no_duty_until ? '당번 제외 ~' + m.no_duty_until.slice(5) : '당번 제외', '#EFEAE4', '#7A6658')}
          </span>
          <span style={{ fontSize: 12, color: '#7A6658', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.lab_access ? (groupName(m.id) ? '발표 ' + groupName(m.id) : '발표 그룹 없음') + ' · ' : ''}{m.email}</span>
        </span>
      </button>
      <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
        <Switch on={m.lab_access} onChange={() => toggleLab(m)} label={m.name + ' Lab 접근'} />
        <span style={{ fontSize: 11, color: '#7A6658' }}>Lab</span>
      </span>
    </div>
  );
  const lab = M.filter((m) => m.lab_access);
  const gen = M.filter((m) => !m.lab_access).sort((a, b) => (a.seen_by_admin ? 1 : 0) - (b.seen_by_admin ? 1 : 0));
  const newN = gen.filter((m) => !m.seen_by_admin).length;

  const C = confirm; const CM = C && C.m;
  return (
    <Page theme="home">
      <Header title="멤버 관리" back="/me" right={<span style={{ fontSize: 12, fontWeight: 500, color: '#6B5240', background: '#E8DCCD', padding: '4px 10px', borderRadius: 999 }}>관리자</span>} />
      <div style={{ fontSize: 14, color: '#7A6658', lineHeight: 1.5 }}>Lab 접근을 켜면 Lab 그룹으로, 끄면 일반 그룹으로 옮겨져요. 이름을 누르면 관리자·당번·내보내기를 바꿀 수 있어요.</div>
      <Flash text={flash} />
      {[['Lab 그룹', lab, 'Room + Lab'], ['일반 그룹', gen, newN ? '새로 가입 ' + newN + '명' : 'Room만']].map(([t, list, note]) => (
        <section key={t} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', padding: '0 4px' }}><h2 style={{ margin: 0, fontSize: 14 }}>{t} <span style={{ fontWeight: 500, color: '#7A6658' }}>{list.length}명</span></h2><span style={{ fontSize: 12, color: '#7A6658' }}>{note}</span></div>
          {list.length ? list.map(row) : <div style={{ background: '#FFFFFF', borderRadius: 14, padding: 16, fontSize: 13, color: '#7A6658', textAlign: 'center' }}>{t}에 아무도 없어요</div>}
        </section>
      ))}

      <Sheet open={!!S && !C} onClose={() => setSheet(null)} label={S ? S.name + ' 관리' : ''}>
        {S && <>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ width: 44, height: 44, borderRadius: 22, background: '#E8DCCD', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 16, color: '#6B5240' }}>{S.name.slice(0, 1)}</span>
            <span style={{ display: 'flex', flexDirection: 'column', gap: 2 }}><span style={{ fontSize: 17, fontWeight: 700 }}>{S.name}</span><span style={{ fontSize: 12, color: '#7A6658' }}>{S.email} · {S.created_at.slice(0, 10)} 가입</span></span>
          </div>
          <div>
            <SwitchRow label="Lab 접근" help={S.lab_access ? 'Lab 그룹 · 끄면 일반 그룹으로 옮겨져요' : '일반 그룹 · 켜면 Lab 그룹으로 옮겨져요'} on={S.lab_access} onChange={() => toggleLab(S)} />
            <SwitchRow label="관리자" help={S.is_admin && admins <= 1 ? '관리자가 최소 1명은 있어야 해서 해제할 수 없어요' : '멤버 관리·당번 편성을 할 수 있어요 (여러 명 가능)'} on={S.is_admin} disabled={S.is_admin && admins <= 1}
              onChange={(v) => upd(S, { is_admin: v }, S.name + (v ? '님을 관리자로 지정했어요.' : '님의 관리자를 해제했어요.'))} />
            <SwitchRow label="먹이 주기 당번에서 빼기" help={S.no_duty ? '당번 편성의 "빈 날짜 순서대로 채우기"에서 건너뛰어요' : '켜면 앞으로 순서 채우기에서 빠져요 (이미 맡은 날은 그대로)'} on={S.no_duty}
              onChange={(v) => upd(S, { no_duty: v, no_duty_until: null }, S.name + (v ? '님을 당번 순서에서 뺐어요. 이미 맡은 날은 그대로예요.' : '님을 다시 당번 순서에 넣었어요.'))} />
            {S.no_duty && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '8px 0 4px' }}>
                <div style={{ fontSize: 13, fontWeight: 700 }}>빼 두는 기간</div>
                <Chips value={S.no_duty_until ? 'until' : ''} onChange={(v) => upd(S, { no_duty_until: v ? (S.no_duty_until || addDays(today(), 30)) : null })} options={[{ v: '', l: '기한 없이' }, { v: 'until', l: '날짜까지' }]} />
                {S.no_duty_until && <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14 }}><span style={{ color: '#7A6658', flexShrink: 0 }}>마지막 날</span><DateInput theme="home" min={today()} label="마지막 날" value={S.no_duty_until} onChange={(v) => v && upd(S, { no_duty_until: v })} clearable={false} /></div>}
                <div style={{ fontSize: 12, color: '#7A6658', lineHeight: 1.45 }}>{S.no_duty_until ? S.no_duty_until + '까지 빠지고, 다음 날부터 자동으로 당번 순서에 다시 들어가요.' : '다시 끌 때까지 계속 빠져 있어요. 휴학·출장처럼 기간이 정해져 있으면 "날짜까지"를 고르세요.'}</div>
              </div>
            )}
          </div>
          {S.id !== me.id && <Btn kind="secondary" onClick={() => setConfirm({ kind: 'pw', m: S })}>비밀번호 초기화</Btn>}
          <Btn kind="dangerOutline" disabled={S.id === me.id} onClick={() => setConfirm({ kind: 'kick', m: S })}>내보내기</Btn>
          {S.id === me.id && <div style={{ fontSize: 12, color: '#7A6658', textAlign: 'center' }}>나 자신은 내보낼 수 없어요</div>}
        </>}
      </Sheet>

      <Sheet open={!!C} onClose={() => setConfirm(null)} label="확인">
        {C && C.kind === 'lab' && <>
          <div style={{ fontSize: 17, fontWeight: 700 }}>{CM.name}님의 Lab 접근을 끌까요?</div>
          <div style={{ fontSize: 14, color: '#5C4A3D', lineHeight: 1.55 }}>일반 그룹으로 옮겨지고 Zebrafish Lab이 닫혀요.{groupName(CM.id) ? <><br />오늘부터 발표 {groupName(CM.id)}에서도 빠져요. 지난 발표 기록은 그대로예요.</> : null}</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <Btn kind="secondary" onClick={() => setConfirm(null)}>취소</Btn>
            <Btn onClick={async () => { const g = groupName(CM.id); await dropFromGroups(CM.id); await upd(CM, { lab_access: false }, `${CM.name}님이 일반 그룹으로 옮겨졌어요${g ? ' (' + g + '에서 빠짐)' : ''}.`); setConfirm(null); setSheet(null); }}>끄기</Btn>
          </div>
        </>}
        {C && C.kind === 'pw' && <>
          <div style={{ fontSize: 17, fontWeight: 700 }}>{CM.name}님의 비밀번호를 초기화할까요?</div>
          <div style={{ fontSize: 14, color: '#5C4A3D', lineHeight: 1.55 }}>임시 비밀번호 6자리가 만들어져요. 지금 쓰던 비밀번호는 더 이상 쓸 수 없고, 임시 비밀번호로 로그인하면 새 비밀번호를 정하게 돼요.</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <Btn kind="secondary" onClick={() => setConfirm(null)}>취소</Btn>
            <Btn onClick={async () => {
              const { data: { session } } = await supabase.auth.getSession();
              const r = await fetch('/api/reset-password', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + (session ? session.access_token : '') }, body: JSON.stringify({ userId: CM.id }) }).then((x) => x.json()).catch(() => ({ ok: false, reason: '인터넷 연결을 확인해 주세요' }));
              if (r.ok) setConfirm({ kind: 'pwDone', m: CM, temp: r.temp }); else { show('초기화하지 못했어요: ' + r.reason); setConfirm(null); }
            }}>초기화</Btn>
          </div>
        </>}
        {C && C.kind === 'pwDone' && <>
          <div style={{ fontSize: 17, fontWeight: 700 }}>{CM.name}님의 임시 비밀번호</div>
          <div style={{ fontSize: 34, fontWeight: 700, letterSpacing: '0.2em', textAlign: 'center', padding: '10px 0', background: '#F5EFE6', borderRadius: 12 }}>{C.temp}</div>
          <div style={{ fontSize: 14, color: '#5C4A3D', lineHeight: 1.55 }}>{CM.name}님에게 알려 주세요. 이 번호로 로그인하면 새 비밀번호를 정하는 화면이 떠요. 창을 닫으면 다시 볼 수 없어요.</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <Btn kind="secondary" onClick={() => { navigator.clipboard && navigator.clipboard.writeText(C.temp); show('복사했어요'); }}>복사</Btn>
            <Btn onClick={() => { setConfirm(null); setSheet(null); }}>닫기</Btn>
          </div>
        </>}
        {C && C.kind === 'kick' && <>
          <div style={{ fontSize: 17, fontWeight: 700 }}>{CM.name}님을 내보낼까요?</div>
          <div style={{ fontSize: 14, color: '#5C4A3D', lineHeight: 1.55, whiteSpace: 'pre-line' }}>{'로그인해도 아무것도 볼 수 없고 멤버 목록에서 빠져요.\n' + (duties[CM.id] ? `앞으로 맡은 먹이 주기 당번 ${duties[CM.id]}개는 빈칸으로 남아요. 당번 편성에서 채워 주세요.\n` : '') + (groupName(CM.id) ? `발표 ${groupName(CM.id)}에서도 빠져요.\n` : '') + '쓴 공지·신고·기록은 이름과 함께 그대로 남아요.'}</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <Btn kind="secondary" onClick={() => setConfirm(null)}>취소</Btn>
            <Btn kind="danger" onClick={async () => {
              const n = duties[CM.id] || 0;
              await supabase.from('duty').update({ user_id: null }).eq('user_id', CM.id).gte('date', today());
              await dropFromGroups(CM.id);
              await upd(CM, { removed: true, is_admin: false, lab_access: false }, `${CM.name}님을 내보냈어요.${n ? ' 비게 된 당번 ' + n + '개는 당번 편성에서 채워 주세요.' : ''}`);
              setConfirm(null); setSheet(null);
            }}>내보내기</Btn>
          </div>
        </>}
      </Sheet>
    </Page>
  );
}
export default function P() { return <Guard admin><Members /></Guard>; }
