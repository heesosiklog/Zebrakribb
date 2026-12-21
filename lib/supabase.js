'use client';
import { createClient } from '@supabase/supabase-js';
import { useEffect, useState } from 'react';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const configured = !!(url && key);

export const supabase = configured
  ? createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } })
  : null;

// 사진·PDF 올리기 → [{name, url, path, type}]
export async function uploadFiles(files, folder) {
  const out = [];
  for (const f of files) {
    const ext = (f.name.split('.').pop() || 'bin').toLowerCase();
    const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error } = await supabase.storage.from('files').upload(path, f, { contentType: f.type || undefined });
    if (error) throw error;
    const { data } = supabase.storage.from('files').getPublicUrl(path);
    out.push({ name: f.name, url: data.publicUrl, path, type: f.type && f.type.includes('pdf') ? 'pdf' : 'image' });
  }
  return out;
}

export async function removeFile(path) {
  if (path) await supabase.storage.from('files').remove([path]);
}

// Supabase에서 Google 로그인이 켜져 있는지 (꺼져 있으면 Google 버튼 숨김)
let googleCache;
export function googleEnabled() {
  if (!configured) return Promise.resolve(false);
  if (!googleCache) {
    googleCache = fetch(url + '/auth/v1/settings', { headers: { apikey: key } })
      .then((r) => (r.ok ? r.json() : {}))
      .then((s) => !!(s.external && s.external.google))
      .catch(() => false);
  }
  return googleCache;
}

export function useGoogleEnabled() {
  const [on, setOn] = useState(false);
  useEffect(() => { let live = true; googleEnabled().then((v) => live && setOn(v)); return () => { live = false; }; }, []);
  return on;
}
