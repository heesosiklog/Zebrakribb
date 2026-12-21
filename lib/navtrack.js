'use client';
import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

// 이 탭에서 지나온 화면 기록 (뒤로 버튼이 쓸 수 있게)
export default function NavTrack() {
  const path = usePathname();
  useEffect(() => {
    let s = [];
    try { s = JSON.parse(sessionStorage.getItem('zk-nav') || '[]'); } catch (e) {}
    if (s[s.length - 1] === path) return;
    if (s[s.length - 2] === path) s.pop(); else s.push(path);
    sessionStorage.setItem('zk-nav', JSON.stringify(s.slice(-50)));
  }, [path]);
  return null;
}
