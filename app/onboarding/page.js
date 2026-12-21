'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import Guard from '../../lib/guard';
import { enablePush } from '../../lib/push';
import { Page, Btn } from '../../lib/ui';

function Onb() {
  const { me, hasLab, refresh } = useAuth();
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [msg, setMsg] = useState('');
  const finish = async () => { await supabase.from('profiles').update({ onboarded: true }).eq('id', me.id); await refresh(); router.replace(hasLab ? '/' : '/room'); };
  const box = { background: '#FFFFFF', borderRadius: 16, padding: 16, display: 'flex', flexDirection: 'column', gap: 10, fontSize: 14, lineHeight: 1.6 };
  return (
    <Page theme="home">
      <header style={{ height: 52, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ fontSize: 13, color: '#7A6658' }}>{step + 1} / 2</span>
        <button type="button" onClick={finish} style={{ border: 'none', background: 'transparent', font: 'inherit', fontSize: 14, color: '#6B5240', padding: 10, cursor: 'pointer' }}>건너뛰기</button>
      </header>
      {step === 0 ? (
        <>
          <h1 style={{ margin: '8px 0 0', fontSize: 24, lineHeight: 1.4 }}>홈 화면에 추가하면<br />앱처럼 쓸 수 있어요</h1>
          <div style={box}><b>iPhone (Safari)</b><span>아래 공유 버튼 → "홈 화면에 추가" → 추가</span></div>
          <div style={box}><b>Android (Chrome)</b><span>오른쪽 위 ⋮ 메뉴 → "앱 설치" 또는 "홈 화면에 추가"</span></div>
          <Btn onClick={() => setStep(1)} style={{ marginTop: 'auto' }}>다음</Btn>
        </>
      ) : (
        <>
          <h1 style={{ margin: '8px 0 0', fontSize: 24, lineHeight: 1.4 }}>알림을 켜 두면<br />놓치지 않아요</h1>
          <div style={box}>
            {['오늘 내 먹이 주기 당번', '나에게 온 교대 요청', '새 공지사항·문제 신고', '내 장비 예약 30분 전 (Lab)'].map((x) => <span key={x}>• {x}</span>)}
          </div>
          <div style={{ fontSize: 12, color: '#7A6658', lineHeight: 1.5 }}>iPhone은 홈 화면에 추가한 앱에서만 알림을 받을 수 있어요. 알림 종류는 내 정보에서 바꿀 수 있어요.</div>
          {msg && <div role="status" style={{ fontSize: 13 }}>{msg}</div>}
          <Btn onClick={async () => { const r = await enablePush(me.id); if (!r.ok) setMsg(r.reason === 'unsupported' ? '이 브라우저에서는 알림을 켤 수 없어요. 홈 화면에 추가한 뒤 내 정보에서 다시 켜 주세요.' : '알림이 허용되지 않았어요. 기기 설정에서 바꿀 수 있어요.'); else await finish(); }}>알림 켜기</Btn>
          <Btn kind="secondary" onClick={finish}>나중에 할게요</Btn>
        </>
      )}
    </Page>
  );
}
export default function P() { return <Guard><Onb /></Guard>; }
