'use client';
import { useState } from 'react';
import { supabase } from '../../lib/supabase';
import { Page, Header, Field, Input, Btn } from '../../lib/ui';

export default function Reset() {
  const [email, setEmail] = useState('');
  const [err, setErr] = useState('');
  const [sent, setSent] = useState(false);
  const send = async (e) => {
    if (e) e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) { setErr('이메일 형식을 확인해 주세요'); return; }
    setErr('');
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: location.origin + '/reset/new' });
    if (error) setErr(error.message); else setSent(true);
  };
  return (
    <Page theme="home">
      <Header title="비밀번호 재설정" back="/login" />
      {!sent ? (
        <form onSubmit={send} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <p style={{ margin: 0, color: '#7A6658', lineHeight: 1.6, fontSize: 14 }}>가입한 이메일을 입력하면 비밀번호를 다시 정하는 링크를 보내 드려요.</p>
          <Field label="이메일" error={err}><Input type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
          <Btn type="submit">재설정 링크 보내기</Btn>
        </form>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, paddingTop: 24 }}>
          <h2 style={{ margin: 0, fontSize: 20 }}>메일을 보냈어요</h2>
          <p style={{ margin: 0, color: '#7A6658', lineHeight: 1.6 }}>{email} 메일함의 링크를 눌러 새 비밀번호를 정해 주세요. 링크는 1시간 동안 쓸 수 있어요.</p>
          <Btn href="/login">로그인으로 돌아가기</Btn>
          <Btn kind="secondary" onClick={() => send()}>다시 보내기</Btn>
        </div>
      )}
    </Page>
  );
}
