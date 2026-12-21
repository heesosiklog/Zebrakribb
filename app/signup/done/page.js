'use client';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../../lib/auth';
import Guard from '../../../lib/guard';
import { Page, Btn, Icon } from '../../../lib/ui';

function Done() {
  const { me } = useAuth();
  const router = useRouter();
  return (
    <Page theme="home">
      <div style={{ minHeight: '90dvh', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 16 }}>
        <div style={{ width: 56, height: 56, borderRadius: 28, background: '#E3E8DA', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{Icon.check('#3A4733')}</div>
        <h1 style={{ margin: 0, fontSize: 24 }}>가입이 끝났어요</h1>
        <p style={{ margin: 0, color: '#7A6658', lineHeight: 1.6 }}>{me ? me.name + '님, ' : ''}이제 Zebrafish Room을 쓸 수 있어요.</p>
        <Btn onClick={() => router.replace('/onboarding')}>시작하기</Btn>
      </div>
    </Page>
  );
}
export default function P() { return <Guard><Done /></Guard>; }
