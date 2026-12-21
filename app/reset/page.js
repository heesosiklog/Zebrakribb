'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../../lib/supabase';
import { Page, Header, Field, Input, Btn } from '../../lib/ui';

// 비밀번호 찾기: 이메일로 받은 인증번호 → 새 비밀번호
export default function Reset() {
  const router = useRouter();
  const [step, setStep] = useState('email'); // email → code → done
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [err, setErr] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  const sendCode = async (e) => {
    if (e) e.preventDefault();
    const addr = email.trim();
    if (!/^\S+@\S+\.\S+$/.test(addr)) { setErr('이메일 형식을 확인해 주세요'); return; }
    setErr(''); setNote(''); setBusy(true);
    const { error } = await supabase.auth.resetPasswordForEmail(addr, { redirectTo: location.origin + '/reset/new' });
    setBusy(false);
    if (error) {
      const m = error.message || '';
      if (/rate|seconds/i.test(m)) setErr('잠시 뒤에 다시 보내 주세요');
      else if (/not authorized/i.test(m)) setErr('지금은 이 주소로 메일을 보낼 수 없어요. 관리자에게 문의해 주세요.');
      else setErr('인증번호를 보내지 못했어요 (' + m + ')');
      return;
    }
    setStep('code');
    if (!e) setNote('인증번호를 다시 보냈어요');
  };

  const confirm = async (e) => {
    e.preventDefault();
    const token = code.replace(/\s/g, '');
    if (!/^\d{6,10}$/.test(token)) return setErr('메일로 받은 인증번호를 입력해 주세요');
    if (pw.length < 8) return setErr('새 비밀번호는 8자 이상으로 정해 주세요');
    if (pw !== pw2) return setErr('새 비밀번호가 서로 달라요');
    setErr(''); setBusy(true);
    const { error } = await supabase.auth.verifyOtp({ email: email.trim(), token, type: 'recovery' });
    if (error) { setBusy(false); return setErr('인증번호가 맞지 않거나 시간이 지났어요. 다시 받아 주세요.'); }
    const { error: e2 } = await supabase.auth.updateUser({ password: pw });
    setBusy(false);
    if (e2) return setErr(/different|same/i.test(e2.message) ? '이전과 다른 비밀번호로 정해 주세요' : '비밀번호를 바꾸지 못했어요 (' + e2.message + ')');
    setStep('done');
  };

  return (
    <Page theme="home">
      <Header title="비밀번호 찾기" back="/login" />
      {step === 'email' && (
        <form onSubmit={sendCode} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <p style={{ margin: 0, color: '#7A6658', lineHeight: 1.6, fontSize: 14 }}>가입한 이메일을 입력하면 인증번호를 보내 드려요.</p>
          <Field label="이메일" error={err}><Input type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
          <Btn type="submit" disabled={busy}>{busy ? '보내는 중…' : '인증번호 받기'}</Btn>
        </form>
      )}
      {step === 'code' && (
        <form onSubmit={confirm} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <p style={{ margin: 0, color: '#7A6658', lineHeight: 1.6, fontSize: 14 }}>{email}로 인증번호를 보냈어요. 메일에 인증번호가 있으면 아래에 입력하고 새 비밀번호를 정해 주세요. 메일에 링크만 있으면 링크를 눌러도 돼요. 1시간 동안 쓸 수 있어요.</p>
          <Field label="인증번호"><Input inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="숫자 6자리" /></Field>
          <Field label="새 비밀번호" hint="8자 이상"><Input type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} /></Field>
          <Field label="새 비밀번호 확인" error={err}><Input type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} /></Field>
          {note && <div style={{ fontSize: 13, color: '#3A4733' }}>{note}</div>}
          <Btn type="submit" disabled={busy}>{busy ? '확인 중…' : '비밀번호 변경'}</Btn>
          <Btn kind="secondary" onClick={() => sendCode()} disabled={busy}>인증번호 다시 받기</Btn>
          <button type="button" onClick={() => { setStep('email'); setCode(''); setErr(''); setNote(''); }} style={{ border: 'none', background: 'transparent', font: 'inherit', fontSize: 14, color: '#6B5240', padding: 8, cursor: 'pointer' }}>이메일 다시 입력</button>
        </form>
      )}
      {step === 'done' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, paddingTop: 24 }}>
          <h2 style={{ margin: 0, fontSize: 20 }}>비밀번호를 바꿨어요</h2>
          <p style={{ margin: 0, color: '#7A6658', lineHeight: 1.6 }}>새 비밀번호로 로그인된 상태예요.</p>
          <Btn onClick={() => router.replace('/')}>계속하기</Btn>
        </div>
      )}
    </Page>
  );
}
