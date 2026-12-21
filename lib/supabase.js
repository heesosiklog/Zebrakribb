'use client';
import { createClient } from '@supabase/supabase-js';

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

