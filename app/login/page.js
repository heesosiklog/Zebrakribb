'use client';
import Link from 'next/link';
import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { supabase, useGoogleEnabled } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import { Page, Field, Input, Btn } from '../../lib/ui';

function Login() {
  const router = useRouter();
  const q = useSearchParams();
  const a = useAuth();
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const googleOn = useGoogleEnabled();
  useEffect(() => {
    if (!a.loading && a.session && a.me && !a.me.removed) router.replace(q.get('next') || (a.hasLab ? '/' : '/room'));
  }, [a.loading, a.session, a.me, a.hasLab, router, q]);
  const submit = async (e) => {
    e.preventDefault(); setErr('');
    if (!email || !pw) { setErr('이메일과 비밀번호를 입력해 주세요'); return; }
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: pw });
    setBusy(false);
    if (error) setErr(error.message.includes('confirm') ? '메일함에서 가입 확인 링크를 먼저 눌러 주세요' : '이메일 또는 비밀번호가 맞지 않아요');
  };
  const google = () => supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + '/login' } });
  return (
    <Page theme="home">
      <form onSubmit={submit} style={{ minHeight: '92dvh', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 16 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 12 }}>
          <div style={{ fontSize: 26, fontWeight: 700, letterSpacing: '0.06em' }}>ZEBRAKRIBB</div>
          <div style={{ fontSize: 14, color: '#7A6658' }}>Zebrafish Room · Zebrafish Lab</div>
        </div>
        <Field label="이메일"><Input type="email" autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
        <Field label="비밀번호"><Input type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} /></Field>
        {err && <div role="alert" style={{ fontSize: 13, color: '#A3361F', fontWeight: 700 }}>{err}</div>}
        <Btn type="submit" disabled={busy}>{busy ? '로그인 중…' : '로그인'}</Btn>
        <Link href="/reset" style={{ alignSelf: 'center', fontSize: 14, color: '#6B5240', padding: 8 }}>비밀번호를 잊으셨나요?</Link>
        {googleOn && <>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#7A6658', fontSize: 12 }}><span style={{ flex: 1, height: 1, background: '#E8DCCD' }} />또는<span style={{ flex: 1, height: 1, background: '#E8DCCD' }} /></div>
        <Btn kind="secondary" onClick={google}>Google로 계속</Btn>
        <div style={{ fontSize: 12, color: '#7A6658', textAlign: 'center', lineHeight: 1.5 }}>내 정보에서 연결해 둔 Google 계정만 쓸 수 있어요</div>
        </>}
        <div style={{ textAlign: 'center', fontSize: 14, color: '#7A6658' }}>계정이 없나요? <Link href="/signup" style={{ color: '#3E2F24', fontWeight: 700 }}>회원가입</Link></div>
      </form>
    </Page>
  );
}
export default function P() { return <Suspense><Login /></Suspense>; }
