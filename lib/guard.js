'use client';
import { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuth } from './auth';
import { Page, Loading, Btn, Icon, Header } from './ui';

// 로그인·권한 확인 후 화면을 보여줘요
export default function Guard({ theme = 'home', lab = false, admin = false, children }) {
  const a = useAuth();
  const router = useRouter();
  const path = usePathname();
  useEffect(() => {
    if (!a.loading && !a.session) router.replace('/login?next=' + encodeURIComponent(path));
  }, [a.loading, a.session, router, path]);

  if (a.loading || !a.session) return <Page theme={theme}><div style={{ height: 52 }} /><Loading /></Page>;
  if (!a.me || a.me.removed) {
    return (
      <Page theme="home">
        <div style={{ minHeight: '80dvh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14, textAlign: 'center' }}>
          {Icon.lock('#7A6658')}
          <h1 style={{ margin: 0, fontSize: 20 }}>이용할 수 없는 계정이에요</h1>
          <p style={{ margin: 0, fontSize: 14, color: '#7A6658', lineHeight: 1.6 }}>관리자에게 문의해 주세요.</p>
          <Btn onClick={async () => { await a.signOut(); router.replace('/login'); }} style={{ width: '100%' }}>로그인 화면으로</Btn>
        </div>
      </Page>
    );
  }
  if (a.session.user && a.session.user.user_metadata && a.session.user.user_metadata.must_change_pw && path !== '/reset/new') { if (typeof window !== 'undefined') window.location.replace('/reset/new'); return <Page theme={theme}><div style={{ height: 52 }} /><Loading /></Page>; }
  if (lab && !a.hasLab) return <LabNoAccess />;
  if (admin && !a.isAdmin) return <Page theme={theme}><Header title="" back="/" theme={theme} /><p style={{ textAlign: 'center' }}>관리자만 볼 수 있어요</p></Page>;
  return children;
}

function LabNoAccess() {
  const { me, members } = useAuth();
  const router = useRouter();
  const ask = async () => {
    const { notify } = await import('./notify');
    await notify({ members: members.filter((m) => m.is_admin), space: 'home', kind: 'Lab 접근 요청', text: `${me.name}님이 Zebrafish Lab 접근을 요청했어요`, link: '/members', meId: me.id });
    sessionStorage.setItem('zk-lab-asked', '1'); router.refresh(); alert('관리자에게 요청을 보냈어요');
  };
  return (
    <Page theme="lab">
      <Header title="Zebrafish Lab" back="/room" theme="lab" />
      <div style={{ minHeight: '70dvh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14, textAlign: 'center', padding: '0 8px' }}>
        {Icon.lock('#7A6658')}
        <h1 style={{ margin: 0, fontSize: 20 }}>팀 멤버만 볼 수 있어요</h1>
        <p style={{ margin: 0, fontSize: 14, color: '#7A6658', lineHeight: 1.6 }}>Zebrafish Lab은 관리자가 접근을 켜 준 멤버만 들어갈 수 있어요.</p>
        <Btn theme="lab" onClick={ask} style={{ width: '100%' }}>관리자에게 접근 요청</Btn>
        <Btn theme="lab" kind="secondary" href="/room" style={{ width: '100%' }}>Zebrafish Room으로 가기</Btn>
      </div>
    </Page>
  );
}
