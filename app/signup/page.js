'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../../lib/supabase';
import { Page, Header, Field, Input, Btn } from '../../lib/ui';

export default function Signup() {
  const router = useRouter();
  const [f, setF] = useState({ name: '', email: '', pw: '', pw2: '' });
  const [err, setErr] = useState({});
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    const x = {};
    if (!f.name.trim()) x.name = '이름을 입력해 주세요';
    if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) x.email = '이메일 형식을 확인해 주세요';
    if (f.pw.length < 8) x.pw = '8자 이상으로 정해 주세요';
    if (f.pw !== f.pw2) x.pw2 = '비밀번호가 서로 달라요';
    setErr(x); if (Object.keys(x).length) return;
    setBusy(true);
    const { data, error } = await supabase.auth.signUp({ email: f.email.trim(), password: f.pw, options: { data: { name: f.name.trim() }, emailRedirectTo: location.origin + '/signup/done' } });
    setBusy(false);
    if (error) { setErr({ email: error.message.includes('registered') ? '이미 가입한 이메일이에요' : error.message }); return; }
    if (data.session) router.replace('/signup/done'); else setSent(true);
  };
  if (sent) return (
    <Page theme="home"><Header title="회원가입" back="/login" />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, paddingTop: 40, textAlign: 'center' }}>
        <h2 style={{ margin: 0, fontSize: 20 }}>메일을 보냈어요</h2>
        <p style={{ margin: 0, color: '#7A6658', lineHeight: 1.6 }}>{f.email} 메일함에서 가입 확인 링크를 눌러 주세요. 확인하면 바로 Zebrafish Room을 쓸 수 있어요.</p>
        <Btn href="/login">로그인으로</Btn>
      </div>
    </Page>
  );
  return (
    <Page theme="home">
      <Header title="회원가입" back="/login" />
      <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <Field label="이름" required error={err.name}><Input autoComplete="name" value={f.name} onChange={set('name')} /></Field>
        <Field label="이메일" required hint="로그인할 때 아이디로 써요" error={err.email}><Input type="email" autoComplete="email" inputMode="email" value={f.email} onChange={set('email')} /></Field>
        <Field label="비밀번호" required hint="8자 이상" error={err.pw}><Input type="password" autoComplete="new-password" value={f.pw} onChange={set('pw')} /></Field>
        <Field label="비밀번호 확인" required error={err.pw2}><Input type="password" autoComplete="new-password" value={f.pw2} onChange={set('pw2')} /></Field>
        <div style={{ fontSize: 13, color: '#7A6658', lineHeight: 1.5 }}>가입하면 바로 Zebrafish Room을 쓸 수 있어요. Zebrafish Lab은 관리자가 열어 줘요.</div>
        <Btn type="submit" disabled={busy}>{busy ? '가입 중…' : '가입하기'}</Btn>
        <div style={{ textAlign: 'center', fontSize: 14, color: '#7A6658' }}>이미 계정이 있나요? <Link href="/login" style={{ color: '#3E2F24', fontWeight: 700 }}>로그인</Link></div>
      </form>
    </Page>
  );
}
