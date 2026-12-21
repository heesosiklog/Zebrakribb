'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../../../lib/supabase';
import { Page, Header, Field, Input, Btn } from '../../../lib/ui';

export default function NewPw() {
  const router = useRouter();
  const [pw, setPw] = useState(''); const [pw2, setPw2] = useState('');
  const [err, setErr] = useState(''); const [ok, setOk] = useState(false);
  const [forced, setForced] = useState(false);
  useEffect(() => { supabase.auth.getUser().then(({ data }) => { if (!data || !data.user) router.replace('/login'); else setForced(!!(data.user.user_metadata && data.user.user_metadata.must_change_pw)); }); }, [router]);
  const save = async (e) => {
    e.preventDefault();
    if (pw.length < 8) return setErr('8자 이상으로 정해 주세요');
    if (pw !== pw2) return setErr('비밀번호가 서로 달라요');
    const { error } = await supabase.auth.updateUser({ password: pw, data: { must_change_pw: false } });
    if (error) setErr('비밀번호를 바꾸지 못했어요. 다시 로그인한 뒤 시도해 주세요. (' + error.message + ')'); else setOk(true);
  };
  return (
    <Page theme="home">
      <Header title="새 비밀번호" back={forced ? undefined : '/me'} />
      {forced && !ok && <p style={{ margin: '0 0 12px', color: '#5C4A3D', lineHeight: 1.6 }}>임시 비밀번호로 로그인했어요. 앞으로 쓸 새 비밀번호를 정해 주세요.</p>}
      {ok ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, paddingTop: 24 }}>
          <h2 style={{ margin: 0, fontSize: 20 }}>비밀번호를 바꿨어요</h2>
          <Btn onClick={() => window.location.replace('/')}>계속하기</Btn>
        </div>
      ) : (
        <form onSubmit={save} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <Field label="새 비밀번호" hint="8자 이상"><Input type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} /></Field>
          <Field label="새 비밀번호 확인" error={err}><Input type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} /></Field>
          <Btn type="submit">변경</Btn>
        </form>
      )}
    </Page>
  );
}
