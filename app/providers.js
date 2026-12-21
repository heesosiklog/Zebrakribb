'use client';
import { useEffect } from 'react';
import { AuthProvider } from '../lib/auth';
import NavTrack from '../lib/navtrack';
import { configured } from '../lib/supabase';

export default function Providers({ children }) {
  useEffect(() => {
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
  }, []);
  if (!configured) {
    return (
      <div style={{ padding: 24, fontFamily: 'sans-serif', lineHeight: 1.6 }}>
        <h1 style={{ fontSize: 20 }}>설정이 필요해요</h1>
        <p>NEXT_PUBLIC_SUPABASE_URL 과 NEXT_PUBLIC_SUPABASE_ANON_KEY 환경 변수를 넣어 주세요. (README의 3단계)</p>
      </div>
    );
  }
  return <AuthProvider><NavTrack />{children}</AuthProvider>;
}
