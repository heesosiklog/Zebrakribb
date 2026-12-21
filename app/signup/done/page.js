'use client';
import { useRouter } from 'next/navigation';
import { supabase, useGoogleEnabled } from '../../../lib/supabase';
import { useAuth } from '../../../lib/auth';
import Guard from '../../../lib/guard';
import { Page, Btn, Icon } from '../../../lib/ui';

function Done() {
  const { me } = useAuth();
  const router = useRouter();
  const googleOn = useGoogleEnabled();
  const link = async () => {
    const { error } = await supabase.auth.linkIdentity({ provider: 'google', options: { redirectTo: location.origin + '/onboarding' } });
    if (error) alert('Google 연결을 시작하지 못했어요: ' + error.message);
  };
  return (
    <Page theme="home">
      <div style={{ minHeight: '90dvh', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 16 }}>
        <div style={{ width: 56, height: 56, borderRadius: 28, background: '#E3E8DA', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{Icon.check('#3A4733')}</div>
        <h1 style={{ margin: 0, fontSize: 24 }}>가입이 끝났어요</h1>
        <p style={{ margin: 0, color: '#7A6658', lineHeight: 1.6 }}>{me ? me.name + '님, ' : ''}이제 Zebrafish Room을 쓸 수 있어요.{googleOn ? ' Google 계정을 연결하면 다음부터 "Google로 계속"으로 바로 로그인할 수 있어요.' : ''}</p>
        {googleOn && <Btn kind="secondary" onClick={link}>Google 계정 연결</Btn>}
        <Btn onClick={() => router.replace('/onboarding')}>{googleOn ? '나중에 할게요' : '시작하기'}</Btn>
        {googleOn && <div style={{ fontSize: 12, color: '#7A6658', textAlign: 'center' }}>내 정보에서 언제든 연결할 수 있어요</div>}
      </div>
    </Page>
  );
}
export default function P() { return <Guard><Done /></Guard>; }
