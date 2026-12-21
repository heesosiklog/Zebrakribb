'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase, useGoogleEnabled } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import Guard from '../../lib/guard';
import { PREFS, prefOn } from '../../lib/notify';
import { enablePush, pushState } from '../../lib/push';
import { Page, Header, Card, Btn, Input, SwitchRow, Confirm, Icon, Flash, useFlash } from '../../lib/ui';

function Me() {
  const { me, hasLab, isAdmin, members, refresh, signOut } = useAuth();
  const router = useRouter();
  const [editName, setEditName] = useState(false);
  const [name, setName] = useState(me.name);
  const [ids, setIds] = useState([]);
  const [logout, setLogout] = useState(false);
  const [perm, setPerm] = useState('');
  const [flash, show] = useFlash();
  const newCount = members.filter((m) => !m.seen_by_admin && !m.is_admin).length;
  useEffect(() => { supabase.auth.getUserIdentities().then(({ data }) => setIds((data && data.identities) || [])); setPerm(pushState()); }, []);
  const google = ids.find((i) => i.provider === 'google');
  const googleOn = useGoogleEnabled();
  const saveName = async () => { if (!name.trim()) return; await supabase.from('profiles').update({ name: name.trim() }).eq('id', me.id); await refresh(); setEditName(false); show('이름을 바꿨어요'); };
  const setPref = async (k, v) => { await supabase.from('profiles').update({ prefs: { ...(me.prefs || {}), [k]: v } }).eq('id', me.id); await refresh(); };
  const linkGoogle = async () => { const { error } = await supabase.auth.linkIdentity({ provider: 'google', options: { redirectTo: location.origin + '/me' } }); if (error) show('연결하지 못했어요: ' + error.message); };
  const unlinkGoogle = async () => { const { error } = await supabase.auth.unlinkIdentity(google); if (error) show('해제하지 못했어요: ' + error.message); else { setIds(ids.filter((i) => i !== google)); show('Google 연결을 해제했어요'); } };
  const row = { minHeight: 56, padding: '0 2px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, borderBottom: '1px solid #F1E9DE', fontSize: 15 };
  const badge = (t) => <span key={t} style={{ fontSize: 12, fontWeight: 700, padding: '3px 8px', borderRadius: 6, background: '#E8DCCD', color: '#6B5240' }}>{t}</span>;
  return (
    <Page theme="home">
      <Header title="내 정보" back={hasLab ? '/' : '/room'} />
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <span style={{ width: 52, height: 52, borderRadius: 26, background: '#E8DCCD', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 20, color: '#6B5240' }}>{me.name.slice(0, 1)}</span>
        <span style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
          <span style={{ fontSize: 18, fontWeight: 700 }}>{me.name}</span>
          <span style={{ fontSize: 13, color: '#7A6658', overflow: 'hidden', textOverflow: 'ellipsis' }}>{me.email}</span>
          <span style={{ display: 'flex', gap: 4 }}>{[ 'Room', hasLab && 'Lab', isAdmin && '관리자'].filter(Boolean).map(badge)}</span>
        </span>
      </Card>
      <Flash text={flash} />
      <Card style={{ gap: 0 }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: '#7A6658', padding: '4px 2px' }}>계정</div>
        <div style={row}>
          {editName ? <><Input value={name} onChange={(e) => setName(e.target.value)} aria-label="이름" /><Btn onClick={saveName} style={{ height: 44, fontSize: 14 }}>저장</Btn></>
            : <><span>이름 <span style={{ color: '#7A6658', marginLeft: 8 }}>{me.name}</span></span><button type="button" onClick={() => setEditName(true)} style={{ border: 'none', background: 'transparent', font: 'inherit', color: '#6B5240', padding: 10, cursor: 'pointer' }}>변경</button></>}
        </div>
        <Link href="/reset/new" style={{ ...row, textDecoration: 'none', color: 'inherit', ...(googleOn || google ? {} : { borderBottom: 'none' }) }}><span>비밀번호 변경</span>{Icon.chev('#7A6658')}</Link>
        {(googleOn || google) && <div style={{ ...row, borderBottom: 'none' }}>
          <span>Google 계정 <span style={{ color: '#7A6658', marginLeft: 8, fontSize: 13 }}>{google ? (google.identity_data && google.identity_data.email) || '연결됨' : '연결 안 됨'}</span></span>
          <button type="button" onClick={google ? unlinkGoogle : linkGoogle} style={{ border: 'none', background: 'transparent', font: 'inherit', color: '#6B5240', padding: 10, cursor: 'pointer' }}>{google ? '해제' : '연결'}</button>
        </div>}
      </Card>
      <Card style={{ gap: 0 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '4px 2px' }}>
          <span style={{ fontSize: 13, fontWeight: 700, color: '#7A6658' }}>이 기기 알림</span>
          {perm !== 'granted' && <button type="button" onClick={async () => { const r = await enablePush(me.id); setPerm(pushState()); show(r.ok ? '이 기기에서 알림을 받아요' : r.reason === 'unsupported' ? '이 브라우저는 알림을 지원하지 않아요. iPhone은 홈 화면에 추가한 앱에서 켜 주세요.' : '알림이 허용되지 않았어요'); }} style={{ border: 'none', background: '#3E2F24', color: '#fff', borderRadius: 8, padding: '8px 12px', font: 'inherit', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>알림 켜기</button>}
          {perm === 'granted' && <span style={{ fontSize: 13, color: '#3A4733' }}>켜짐</span>}
        </div>
        <div style={{ fontSize: 13, fontWeight: 700, color: '#7A6658', padding: '10px 2px 0' }}>Room 알림</div>
        {PREFS.room.map(([k, l, h]) => <SwitchRow key={k} label={l} help={h} on={prefOn(me, k)} onChange={(v) => setPref(k, v)} />)}
        {hasLab && <>
          <div style={{ fontSize: 13, fontWeight: 700, color: '#7A6658', padding: '10px 2px 0' }}>Lab 알림</div>
          {PREFS.lab.map(([k, l, h]) => <SwitchRow key={k} label={l} help={h} on={prefOn(me, k)} onChange={(v) => setPref(k, v)} />)}
        </>}
      </Card>
      {isAdmin && (
        <Card style={{ gap: 0 }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: '#7A6658', padding: '4px 2px' }}>관리자</div>
          <Link href="/members" style={{ ...row, borderBottom: 'none', textDecoration: 'none', color: 'inherit' }}>
            <span>멤버 관리</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>{newCount > 0 && <span style={{ fontSize: 12, fontWeight: 700, color: '#fff', background: '#B4472F', borderRadius: 10, padding: '2px 8px' }}>새 가입 {newCount}</span>}{Icon.chev('#7A6658')}</span>
          </Link>
        </Card>
      )}
      <Btn kind="dangerOutline" onClick={() => setLogout(true)}>로그아웃</Btn>
      <Confirm open={logout} title="로그아웃할까요?" body="이 기기에서 다시 로그인해야 해요." okLabel="로그아웃" onCancel={() => setLogout(false)} onOk={async () => { await signOut(); window.location.replace('/login'); }} />
    </Page>
  );
}
export default function P() { return <Guard><Me /></Guard>; }
