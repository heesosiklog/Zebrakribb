'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { isValidElement, useEffect, useRef, useState } from 'react';
import { THEMES, tagColor } from './theme';
import { useAuth } from './auth';
import { supabase, uploadFiles } from './supabase';
import { monthGrid, today } from './date';

// ── 아이콘 ─────────────────────────────────────────
export const Icon = {
  back: (c) => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="2" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>,
  close: (c) => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="2" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>,
  bell: (c) => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="2" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8" /><path d="M10 20a2 2 0 0 0 4 0" /></svg>,
  grip: (c) => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M5 8h14M5 12h14M5 16h14" /></svg>,
  plus: (c) => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="2.5" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>,
  more: (c) => <svg width="22" height="22" viewBox="0 0 24 24" fill={c} aria-hidden="true"><circle cx="5" cy="12" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="19" cy="12" r="2" /></svg>,
  chev: (c) => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="2" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>,
  left: (c) => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="2" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>,
  right: (c) => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="2" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>,
  search: (c) => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="2" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>,
  fish: (c, s = 24) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.8" aria-hidden="true"><path d="M2 12c3-4 7-6 11-5 3 .7 5 2.5 6 5-1 2.5-3 4.3-6 5-4 1-8-1-11-5z" /><path d="M19 12l3-3v6z" /><circle cx="14" cy="11" r="0.8" fill={c} /></svg>,
  flask: (c, s = 24) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.8" aria-hidden="true"><path d="M9 3h6M10 3v6L4.5 19A1.5 1.5 0 0 0 5.8 21h12.4a1.5 1.5 0 0 0 1.3-2L14 9V3" /><path d="M7 15h10" /></svg>,
  doc: (c) => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="2" aria-hidden="true"><rect x="5" y="4" width="14" height="17" rx="2" /><path d="M9 4V3h6v1" /><path d="M9 10h6M9 14h6M9 18h3" /></svg>,
  warn: (c) => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="2" aria-hidden="true"><path d="M12 3l10 18H2z" /><path d="M12 10v5M12 18h.01" /></svg>,
  cal: (c) => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="2" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></svg>,
  book: (c) => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="2" aria-hidden="true"><path d="M4 4h6a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4z" /><path d="M20 4h-6a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h7z" /></svg>,
  mega: (c) => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="2" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10 21a2 2 0 0 0 4 0" /></svg>,
  swap: (c) => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="2" aria-hidden="true"><path d="M7 4v16M7 20l-3-3M7 20l3-3M17 20V4M17 4l-3 3M17 4l3 3" /></svg>,
  edit: (c) => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="2" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z" /></svg>,
  lock: (c) => <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.6" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>,
  check: (c) => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="2.5" aria-hidden="true"><path d="M5 12l5 5 9-10" /></svg>,
  cloud: (c) => <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.6" aria-hidden="true"><path d="M7 18h10a4 4 0 0 0 .5-8A6 6 0 0 0 6 9a4.5 4.5 0 0 0 1 9z" /><path d="M4 4l16 16" /></svg>
};

// ── 화면 틀 ─────────────────────────────────────────
export function Page({ theme = 'home', children, pad = true, style }) {
  const t = THEMES[theme];
  useEffect(() => { document.body.style.background = t.bg; document.querySelector('meta[name=theme-color]')?.setAttribute('content', t.bg); }, [t.bg]);
  return (
    <div style={{ minHeight: '100dvh', background: t.bg, color: t.text }}>
      <main style={{ maxWidth: 480, margin: '0 auto', padding: pad ? '8px 16px calc(96px + env(safe-area-inset-bottom))' : 0, display: 'flex', flexDirection: 'column', gap: 14, ...style }}>{children}</main>
    </div>
  );
}

// 앱 안에서 이동한 기록이 있으면 뒤로, 없으면 상위 화면으로
export function useBack(fallback) {
  const router = useRouter();
  return () => {
    let depth = 0;
    try { depth = JSON.parse(sessionStorage.getItem('zk-nav') || '[]').length; } catch (e) {}
    if (depth > 1) router.back(); else router.push(fallback || '/');
  };
}

export function Header({ title, theme = 'home', back, close, onBack, right, icons = false }) {
  const t = THEMES[theme];
  const goBack = useBack(typeof back === 'string' ? back : '/');
  return (
    <header style={{ height: 52, display: 'grid', gridTemplateColumns: '88px 1fr 88px', alignItems: 'center', position: 'sticky', top: 0, zIndex: 5, background: t.bg, paddingTop: 'env(safe-area-inset-top)' }}>
      <div>{(back || close || onBack) && <button type="button" onClick={onBack || goBack} aria-label={close ? '닫기' : '뒤로'} style={iconBtn}>{close ? Icon.close(t.text) : Icon.back(t.text)}</button>}</div>
      <h1 style={{ margin: 0, fontSize: 18, fontWeight: 700, textAlign: 'center', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{title}</h1>
      <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 2 }}>{right}{icons && <HeaderIcons theme={theme} />}</div>
    </header>
  );
}
export const iconBtn = { width: 44, height: 44, border: 'none', background: 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', padding: 0, marginLeft: -10 };

export function HeaderIcons({ theme = 'home' }) {
  const t = THEMES[theme];
  const { me } = useAuth() || {};
  const [unread, setUnread] = useState(0);
  useEffect(() => {
    if (!me) return;
    supabase.from('notifications').select('id', { count: 'exact', head: true }).eq('user_id', me.id).eq('read', false).then(({ count }) => setUnread(count || 0));
  }, [me]);
  return (
    <>
      <Link href="/notifications" aria-label={unread ? `알림 ${unread}건` : '알림'} style={{ position: 'relative', width: 40, height: 44, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {Icon.bell(t.text)}
        {unread > 0 && <span style={{ position: 'absolute', top: 10, right: 8, width: 9, height: 9, borderRadius: 5, background: '#B4472F', boxShadow: `0 0 0 2px ${t.bg}` }} />}
      </Link>
      <Link href="/me" aria-label="내 정보" style={{ width: 36, height: 36, borderRadius: 18, background: t.avatar, display: 'flex', alignItems: 'center', justifyContent: 'center', color: t.text, fontWeight: 700, fontSize: 14, textDecoration: 'none' }}>{me ? (me.name || '?').slice(0, 1) : ''}</Link>
    </>
  );
}

// ── 기본 부품 ─────────────────────────────────────────
export function Card({ children, style, ...rest }) {
  return <div style={{ background: '#FFFFFF', borderRadius: 16, padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 10, ...style }} {...rest}>{children}</div>;
}

export function Tag({ k, label, style }) {
  const c = tagColor(k);
  return <span style={{ flexShrink: 0, fontSize: 11, fontWeight: 700, padding: '3px 7px', borderRadius: 6, background: c.bg, color: c.fg, whiteSpace: 'nowrap', ...style }}>{label || k}</span>;
}

// 목록 한 줄 (떨어진 흰 카드). href면 이동, onClick이면 버튼
export function Row({ href, onClick, children, style, tone }) {
  const base = { display: 'flex', alignItems: 'center', gap: 12, padding: 14, background: tone || '#FFFFFF', borderRadius: 14, color: 'inherit', textDecoration: 'none', width: '100%', boxSizing: 'border-box', textAlign: 'left', ...style };
  if (href) return <Link href={href} style={base}>{children}</Link>;
  if (onClick) return <button type="button" onClick={onClick} style={{ ...base, border: 'none', font: 'inherit', cursor: 'pointer' }}>{children}</button>;
  return <div style={base}>{children}</div>;
}
export const List = ({ children }) => <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>{children}</div>;

export function Btn({ children, onClick, kind = 'primary', theme = 'home', type = 'button', disabled, style, href, 'aria-label': ariaLabel }) {
  const t = THEMES[theme];
  const k = {
    primary: { background: t.accent, color: t.accentText, border: 'none' },
    secondary: { background: '#FFFFFF', color: t.text, border: `1px solid ${t.line}` },
    danger: { background: '#A3361F', color: '#FFFFFF', border: 'none' },
    dangerOutline: { background: '#FFFFFF', color: '#A3361F', border: '1px solid #F0C9C4' },
    dashed: { background: 'transparent', color: t.text, border: `1.5px dashed ${t.line}` }
  }[kind];
  const st = { height: 52, borderRadius: 12, font: 'inherit', fontSize: 16, fontWeight: 700, cursor: disabled ? 'default' : 'pointer', opacity: disabled ? 0.5 : 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, textDecoration: 'none', padding: '0 14px', ...k, ...style };
  if (href) return <Link href={href} style={st}>{children}</Link>;
  return <button aria-label={ariaLabel} type={type} onClick={onClick} disabled={disabled} style={st}>{children}</button>;
}

export function Fab({ href, onClick, theme = 'home', label = '등록' }) {
  const t = THEMES[theme];
  const st = { position: 'fixed', right: 'max(20px, calc(50vw - 220px))', bottom: 'calc(28px + env(safe-area-inset-bottom))', width: 56, height: 56, borderRadius: 28, background: t.accent, border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 14px rgba(0,0,0,0.18)', cursor: 'pointer', zIndex: 8 };
  if (href) return <Link href={href} aria-label={label} style={st}>{Icon.plus('#FFFFFF')}</Link>;
  return <button type="button" aria-label={label} onClick={onClick} style={st}>{Icon.plus('#FFFFFF')}</button>;
}

export function Switch({ on, onChange, label, theme = 'home', disabled }) {
  const t = THEMES[theme];
  return (
    <button type="button" role="switch" aria-checked={on ? 'true' : 'false'} aria-label={label} disabled={disabled} onClick={() => !disabled && onChange(!on)}
      style={{ width: 48, height: 28, flexShrink: 0, borderRadius: 14, border: 'none', padding: 3, display: 'flex', cursor: disabled ? 'not-allowed' : 'pointer', opacity: disabled ? 0.45 : 1, justifyContent: on ? 'flex-end' : 'flex-start', background: on ? t.accent : '#D8CCBE' }}>
      <span style={{ width: 22, height: 22, borderRadius: 11, background: '#FFFFFF', display: 'block' }} />
    </button>
  );
}

export function SwitchRow({ label, help, on, onChange, theme, disabled }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, minHeight: 56, padding: '6px 0' }}>
      <span style={{ display: 'flex', flexDirection: 'column', gap: 2, flexGrow: 1, minWidth: 0 }}>
        <span style={{ fontSize: 15, fontWeight: 700 }}>{label}</span>
        {help && <span style={{ fontSize: 12, opacity: 0.75, lineHeight: 1.45 }}>{help}</span>}
      </span>
      <Switch on={on} onChange={onChange} label={label} theme={theme} disabled={disabled} />
    </div>
  );
}

// 칩 고르기 (하나 또는 여러 개)
export function Chips({ options, value, onChange, theme = 'home', multi = false, wrap = true, size = 40 }) {
  const t = THEMES[theme];
  const opts = options.map((o) => (typeof o === 'string' ? { v: o, l: o } : o));
  const isOn = (v) => (multi ? (value || []).includes(v) : value === v);
  const pick = (v) => { if (!multi) onChange(v); else { const s = new Set(value || []); s.has(v) ? s.delete(v) : s.add(v); onChange([...s]); } };
  return (
    <div role={multi ? 'group' : 'radiogroup'} style={{ display: 'flex', gap: 6, flexWrap: wrap ? 'wrap' : 'nowrap', overflowX: wrap ? 'visible' : 'auto' }}>
      {opts.map((o) => {
        const on = isOn(o.v);
        const c = o.tag ? tagColor(o.tag) : null;
        return (
          <button key={o.v} type="button" role={multi ? 'checkbox' : 'radio'} aria-checked={on ? 'true' : 'false'} onClick={() => pick(o.v)}
            style={{ height: size, padding: '0 14px', borderRadius: 999, font: 'inherit', fontSize: 14, fontWeight: 700, cursor: 'pointer', flexShrink: 0, whiteSpace: 'nowrap',
              border: on ? (c ? `2px solid ${c.fg}` : 'none') : `1px solid ${t.line}`, background: on ? (c ? c.bg : t.accent) : '#FFFFFF', color: on ? (c ? c.fg : t.accentText) : t.text }}>
            {o.l}
          </button>
        );
      })}
    </div>
  );
}

// 세그먼트 탭
export function Tabs({ options, value, onChange, theme = 'home' }) {
  const t = THEMES[theme];
  return (
    <div role="tablist" style={{ display: 'grid', gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))`, gap: 4, padding: 4, borderRadius: 12, background: t.soft }}>
      {options.map((o) => {
        const v = typeof o === 'string' ? o : o.v; const l = typeof o === 'string' ? o : o.l; const on = v === value;
        return <button key={v} type="button" role="tab" aria-selected={on ? 'true' : 'false'} onClick={() => onChange(v)} style={{ height: 40, border: 'none', borderRadius: 9, font: 'inherit', fontSize: 14, fontWeight: 700, cursor: 'pointer', background: on ? '#FFFFFF' : 'transparent', color: on ? t.text : t.sub }}>{l}</button>;
      })}
    </div>
  );
}

export function Field({ label, required, children, hint, error }) {
  // 입력칸 하나면 <label>로 묶고, 버튼 묶음이면 그룹으로 (버튼 이름이 섞이지 않게)
  const single = isValidElement(children) && [Input, Area, Select].includes(children.type);
  const Tag = single ? 'label' : 'div';
  const extra = single ? {} : { role: 'group', 'aria-label': label };
  return (
    <Tag {...extra} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <span style={{ fontSize: 13, fontWeight: 700 }} aria-hidden={single ? undefined : 'true'}>{label}{required && <span style={{ color: '#A3361F' }}> *</span>}</span>
      {children}
      {hint && <span style={{ fontSize: 12, opacity: 0.75, lineHeight: 1.45 }}>{hint}</span>}
      {error && <span role="alert" style={{ fontSize: 12, color: '#A3361F', fontWeight: 700 }}>{error}</span>}
    </Tag>
  );
}
export const inputStyle = { height: 48, border: '1px solid #DDD3C7', borderRadius: 12, padding: '0 14px', font: 'inherit', fontSize: 16, color: '#3E2F24', background: '#FFFFFF', width: '100%', boxSizing: 'border-box' };
export const Input = (p) => <input {...p} style={{ ...inputStyle, ...(p.style || {}) }} />;
export const Area = (p) => <textarea rows={4} {...p} style={{ ...inputStyle, height: 'auto', minHeight: 110, padding: 12, lineHeight: 1.55, resize: 'vertical', ...(p.style || {}) }} />;
export function Select({ value, onChange, options, style }) {
  return <select value={value} onChange={(e) => onChange(e.target.value)} style={{ ...inputStyle, ...style }}>{options.map((o) => { const v = typeof o === 'string' ? o : o.v; const l = typeof o === 'string' ? o : o.l; return <option key={v} value={v}>{l}</option>; })}</select>;
}

export function Section({ title, right, children }) {
  return (
    <section style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {(title || right) && <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', padding: '0 4px' }}><h2 style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>{title}</h2>{right}</div>}
      {children}
    </section>
  );
}

export function Empty({ icon, text, action }) {
  return (
    <div style={{ background: '#FFFFFF', borderRadius: 14, padding: '28px 16px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, textAlign: 'center' }}>
      {icon}
      <div style={{ fontSize: 14, opacity: 0.8, lineHeight: 1.5, whiteSpace: 'pre-line' }}>{text}</div>
      {action}
    </div>
  );
}

export function Loading() {
  return (
    <div aria-busy="true" aria-label="불러오는 중" style={{ display: 'flex', flexDirection: 'column', gap: 10, paddingTop: 8 }}>
      {[72, 120, 60, 60].map((h, i) => <div key={i} style={{ height: h, borderRadius: 14, background: 'rgba(0,0,0,0.06)', animation: 'zkpulse 1.4s ease-in-out infinite' }} />)}
    </div>
  );
}

export function Flash({ text, tone = '#E8DCCD' }) {
  if (!text) return null;
  return <div role="status" style={{ background: tone, borderRadius: 10, padding: '10px 12px', fontSize: 13, fontWeight: 500, lineHeight: 1.45 }}>{text}</div>;
}

// 아래에서 올라오는 창
export function Sheet({ open, onClose, children, title, label }) {
  useEffect(() => {
    if (!open) return;
    const k = (e) => e.key === 'Escape' && onClose && onClose();
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 40, background: 'rgba(62,47,36,0.38)', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
      <button type="button" aria-label="닫기" onClick={onClose} style={{ flexGrow: 1, border: 'none', background: 'transparent', cursor: 'pointer' }} />
      <div role="dialog" aria-modal="true" aria-label={label || title} style={{ background: '#FFFFFF', color: '#3E2F24', borderRadius: '22px 22px 0 0', padding: '10px 20px calc(24px + env(safe-area-inset-bottom))', display: 'flex', flexDirection: 'column', gap: 14, maxHeight: '88dvh', overflowY: 'auto', width: '100%', maxWidth: 480, margin: '0 auto', boxSizing: 'border-box' }}>
        <div style={{ width: 40, height: 4, borderRadius: 2, background: '#E8DCCD', alignSelf: 'center', flexShrink: 0 }} />
        {title && <div style={{ fontSize: 17, fontWeight: 700 }}>{title}</div>}
        {children}
      </div>
    </div>
  );
}

export function Confirm({ open, title, body, okLabel = '삭제', danger = true, onOk, onCancel, children, busy }) {
  return (
    <Sheet open={open} onClose={onCancel} label={title}>
      <div style={{ fontSize: 17, fontWeight: 700 }}>{title}</div>
      {body && <div style={{ fontSize: 14, color: '#5C4A3D', lineHeight: 1.55, whiteSpace: 'pre-line' }}>{body}</div>}
      {children}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
        <Btn kind="secondary" onClick={onCancel}>취소</Btn>
        <Btn kind={danger ? 'danger' : 'primary'} onClick={onOk} disabled={busy}>{okLabel}</Btn>
      </div>
    </Sheet>
  );
}

// ⋯ 메뉴 (수정·삭제)
export function MoreMenu({ onEdit, onDelete, theme = 'home', canEdit = true, extra }) {
  const [open, setOpen] = useState(false);
  const t = THEMES[theme];
  return (
    <>
      <button type="button" aria-label="더 보기" onClick={() => setOpen(true)} style={{ ...iconBtn, marginLeft: 0 }}>{Icon.more(t.text)}</button>
      <Sheet open={open} onClose={() => setOpen(false)} label="메뉴">
        {extra}
        {canEdit ? (
          <>
            {onEdit && <Btn kind="secondary" onClick={() => { setOpen(false); onEdit(); }}>수정</Btn>}
            {onDelete && <Btn kind="dangerOutline" onClick={() => { setOpen(false); onDelete(); }}>삭제</Btn>}
          </>
        ) : null}
        <div style={{ fontSize: 12, color: '#7A6658', textAlign: 'center' }}>작성자와 관리자만 수정·삭제할 수 있어요</div>
      </Sheet>
    </>
  );
}

// 사진·PDF 첨부
export function Attach({ value = [], onChange, folder = 'misc', photosOnly = false, theme = 'home' }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const photo = useRef(null); const pdf = useRef(null);
  const add = async (files) => {
    if (!files || !files.length) return;
    setBusy(true); setErr('');
    try { const up = await uploadFiles([...files], folder); onChange([...value, ...up]); }
    catch (e) { setErr('올리지 못했어요: ' + (e.message || e)); }
    setBusy(false);
  };
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ display: 'grid', gridTemplateColumns: photosOnly ? '1fr' : '1fr 1fr', gap: 8 }}>
        <Btn kind="secondary" theme={theme} onClick={() => photo.current.click()} style={{ height: 44, fontSize: 14 }}>사진</Btn>
        {!photosOnly && <Btn kind="secondary" theme={theme} onClick={() => pdf.current.click()} style={{ height: 44, fontSize: 14 }}>PDF</Btn>}
      </div>
      <input ref={photo} type="file" accept="image/*" multiple hidden onChange={(e) => add(e.target.files)} />
      <input ref={pdf} type="file" accept="application/pdf" multiple hidden onChange={(e) => add(e.target.files)} />
      {busy && <div style={{ fontSize: 13 }}>올리는 중…</div>}
      {err && <div role="alert" style={{ fontSize: 13, color: '#A3361F' }}>{err}</div>}
      {value.map((f, i) => (
        <div key={f.path || i} style={{ display: 'flex', alignItems: 'center', gap: 10, minHeight: 48, padding: '0 6px 0 12px', borderRadius: 12, border: '1px solid #E8DCCD', background: '#FFFFFF' }}>
          <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 6px', borderRadius: 4, background: f.type === 'pdf' ? '#F6D3D0' : '#D6E6F2', color: f.type === 'pdf' ? '#8A2A22' : '#24496B' }}>{f.type === 'pdf' ? 'PDF' : '사진'}</span>
          <span style={{ flexGrow: 1, minWidth: 0, fontSize: 14, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.name}</span>
          <button type="button" aria-label={f.name + ' 삭제'} onClick={() => onChange(value.filter((_, j) => j !== i))} style={{ ...iconBtn, marginLeft: 0 }}>{Icon.close('#7A6658')}</button>
        </div>
      ))}
    </div>
  );
}

export function Files({ files = [] }) {
  if (!files.length) return null;
  const imgs = files.filter((f) => f.type !== 'pdf'); const pdfs = files.filter((f) => f.type === 'pdf');
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {imgs.length > 0 && <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 6 }}>
        {imgs.map((f) => <a key={f.url} href={f.url} target="_blank" rel="noreferrer"><img src={f.url} alt={f.name} style={{ width: '100%', aspectRatio: '1', objectFit: 'cover', borderRadius: 10, display: 'block' }} /></a>)}
      </div>}
      {pdfs.map((f) => (
        <a key={f.url} href={f.url} target="_blank" rel="noreferrer" style={{ display: 'flex', alignItems: 'center', gap: 10, height: 48, padding: '0 12px', borderRadius: 12, border: '1px solid #E8DCCD', color: 'inherit', textDecoration: 'none', background: '#FFFFFF' }}>
          <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 6px', borderRadius: 4, background: '#F6D3D0', color: '#8A2A22' }}>PDF</span>
          <span style={{ fontSize: 14, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.name}</span>
        </a>
      ))}
    </div>
  );
}

// 멤버 고르기 (칩)
export function MemberChips({ members, value, onChange, multi = true, theme, meId }) {
  return <Chips theme={theme} multi={multi} value={value} onChange={onChange} options={members.map((m) => ({ v: m.id, l: m.name + (m.id === meId ? ' (나)' : '') }))} />;
}

// 정보 한 줄 (상세 화면)
export function Info({ label, children }) {
  if (children === null || children === undefined || children === '') return null;
  return (
    <div style={{ display: 'flex', gap: 12, padding: '10px 0', borderBottom: '1px solid #F1E9DE', fontSize: 14, lineHeight: 1.5 }}>
      <span style={{ width: 76, flexShrink: 0, color: '#7A6658' }}>{label}</span>
      <span style={{ flexGrow: 1, minWidth: 0, overflowWrap: 'anywhere', whiteSpace: 'pre-line' }}>{children}</span>
    </div>
  );
}

// 하나씩 늘리는 목록 입력 (순서, 규칙, 연락처 …)
// sortable: 줄 왼쪽 손잡이를 끌거나(터치·마우스) 손잡이에서 ↑↓ 키로 순서를 바꿔요
export function LinesEditor({ value = [], onChange, placeholder, addLabel = '+', numbered = true, sortable = false }) {
  const [drag, setDrag] = useState(-1);
  const box = useRef(null); const cur = useRef(-1); const latest = useRef(value);
  latest.current = value;
  const move = (from, to) => {
    if (to < 0 || to >= latest.current.length || from === to) return false;
    const next = [...latest.current]; next.splice(to, 0, next.splice(from, 1)[0]);
    latest.current = next; onChange(next);
    return true;
  };
  const rows = () => [...box.current.querySelectorAll('[data-line]')];
  const onDrag = (e) => {
    if (cur.current < 0) return;
    if (e.clientY < 90) window.scrollBy(0, -10); else if (e.clientY > window.innerHeight - 70) window.scrollBy(0, 10);
    // 손가락이 놓인 줄로 옮겨요 (맨 위·맨 아래를 벗어나면 첫 줄·끝 줄)
    const to = Math.max(0, rows().filter((r) => r.getBoundingClientRect().top <= e.clientY).length - 1);
    if (move(cur.current, to)) { cur.current = to; setDrag(to); }
  };
  const end = () => { cur.current = -1; setDrag(-1); };
  const onKey = (e, i) => {
    const to = e.key === 'ArrowUp' ? i - 1 : e.key === 'ArrowDown' ? i + 1 : null;
    if (to === null) return;
    e.preventDefault();
    if (move(i, to)) rows()[to].querySelector('button').focus();
  };
  return (
    <div ref={box} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {value.map((v, i) => (
        <div key={i} data-line style={{ display: 'flex', gap: sortable ? 4 : 8, alignItems: 'center', borderRadius: 12, background: drag === i ? '#D9C8F0' : 'transparent' }}>
          {sortable && <button type="button" aria-label={`${i + 1}번 순서 바꾸기 (위아래 화살표 키)`} onKeyDown={(e) => onKey(e, i)}
            onPointerDown={(e) => { if (e.button) return; e.currentTarget.setPointerCapture(e.pointerId); cur.current = i; setDrag(i); }}
            onPointerMove={onDrag} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end} onContextMenu={(e) => e.preventDefault()}
            style={{ ...iconBtn, width: 36, height: 48, marginLeft: -6, flexShrink: 0, cursor: drag >= 0 ? 'grabbing' : 'grab', touchAction: 'none', userSelect: 'none', WebkitUserSelect: 'none', WebkitTouchCallout: 'none' }}>{Icon.grip('#7A6658')}</button>}
          {numbered && <span style={{ width: 22, flexShrink: 0, textAlign: 'right', fontSize: 13, fontWeight: 700, opacity: 0.7 }}>{i + 1}</span>}
          <Input value={v} placeholder={placeholder} onChange={(e) => onChange(value.map((x, j) => (j === i ? e.target.value : x)))} />
          <button type="button" aria-label={`${i + 1}번 삭제`} onClick={() => onChange(value.filter((_, j) => j !== i))} style={{ ...iconBtn, marginLeft: 0, flexShrink: 0 }}>{Icon.close('#7A6658')}</button>
        </div>
      ))}
      <Btn kind="dashed" onClick={() => onChange([...value, ''])} style={{ height: 44 }} aria-label="줄 추가">{addLabel}</Btn>
    </div>
  );
}

// 번호가 붙은 줄을 하나씩 떨어진 카드로 보여줘요
export const NumberedRows = ({ items, theme = 'home' }) => (
  <ol style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
    {items.map((s, i) => (
      <li key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 12, padding: 14, background: '#FFFFFF', borderRadius: 14 }}>
        <span style={{ minWidth: 24, height: 24, padding: '0 6px', flexShrink: 0, borderRadius: 12, background: THEMES[theme].soft, fontSize: 13, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{i + 1}</span>
        <span style={{ fontSize: 15, lineHeight: '24px', minWidth: 0, overflowWrap: 'anywhere', whiteSpace: 'pre-line' }}>{s}</span>
      </li>
    ))}
  </ol>
);

// 링크 목록: 빈 줄은 빼고, https:// 가 없으면 붙이고, 웹 주소가 아니면 bad 로 알려요
export function cleanLinks(list) {
  const links = []; let bad = '';
  (list || []).map((v) => v.trim()).filter(Boolean).forEach((v) => {
    const s = /^[a-z][a-z\d+.-]*:(?!\d)/i.test(v) ? v : 'https://' + v;
    try { const u = new URL(s); if (!/^https?:$/.test(u.protocol) || !u.hostname.includes('.') || /\s/.test(v)) throw 0; links.push(s); } catch (e) { bad = bad || v; }
  });
  return { links, bad };
}
export function LinksEditor({ value, onChange, placeholder = 'https://' }) {
  const list = value && value.length ? value : [''];
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {list.map((v, i) => (
        <div key={i} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <Input type="url" inputMode="url" autoCapitalize="none" autoCorrect="off" aria-label={`링크 ${i + 1}`} value={v} placeholder={placeholder} onChange={(e) => onChange(list.map((x, j) => (j === i ? e.target.value : x)))} />
          {(list.length > 1 || v) && <button type="button" aria-label={`링크 ${i + 1} 삭제`} onClick={() => onChange(list.filter((_, j) => j !== i))} style={{ ...iconBtn, marginLeft: 0, flexShrink: 0 }}>{Icon.close('#7A6658')}</button>}
        </div>
      ))}
      <Btn kind="dashed" onClick={() => onChange([...list, ''])} style={{ height: 44 }} aria-label="링크 추가">+</Btn>
    </div>
  );
}
export function Links({ links }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {links.map((u, i) => { let host = u; try { host = new URL(u).hostname.replace(/^www\./, ''); } catch (e) {} return (
        <a key={i} href={u} target="_blank" rel="noopener noreferrer" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 2, minHeight: 52, padding: '8px 14px', boxSizing: 'border-box', borderRadius: 12, border: '1px solid #E8DCCD', color: 'inherit', textDecoration: 'none', background: '#FFFFFF' }}>
          <span style={{ fontSize: 14, fontWeight: 700 }}>{host}</span>
          <span style={{ fontSize: 12, color: '#7A6658', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{u}</span>
        </a>); })}
    </div>
  );
}

export function useFlash() {
  const [msg, setMsg] = useState('');
  const timer = useRef(null);
  const show = (m) => { setMsg(m); clearTimeout(timer.current); timer.current = setTimeout(() => setMsg(''), 5000); };
  return [msg, show];
}

// ── 시간 고르기: 휴대폰 기본 시계 모양 + 공간 색 ───────────
const pad2 = (n) => String(n).padStart(2, '0');
const DIAL = 256, C = DIAL / 2, R_OUT = 104, R_IN = 70;
const SOFT = { home: '#EFE6DA', room: '#E3E8DA', lab: '#F6DDE6' };

export function TimeInput({ value, onChange, theme = 'home', label = '시간', placeholder = '--:--' }) {
  const t = THEMES[theme];
  const soft = SOFT[theme] || SOFT.home;
  const [open, setOpen] = useState(false);
  const [h, setH] = useState(9);
  const [m, setM] = useState(0);
  const [mode, setMode] = useState('h');
  const drag = useRef(false);
  const svg = useRef(null);

  const start = () => {
    const [vh, vm] = (value || '').split(':');
    setH(vh ? Number(vh) : new Date().getHours());
    setM(vm ? Number(vm) : 0);
    setMode('h'); setOpen(true);
  };
  const pick = (e, end) => {
    const r = svg.current.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * DIAL - C;
    const y = ((e.clientY - r.top) / r.height) * DIAL - C;
    let ang = Math.atan2(x, -y); if (ang < 0) ang += 2 * Math.PI;
    const dist = Math.hypot(x, y);
    if (mode === 'h') {
      const i = Math.round(ang / (Math.PI / 6)) % 12;
      setH(dist < (R_OUT + R_IN) / 2 ? i + 12 : i);
      if (end) setTimeout(() => setMode('m'), 180);
    } else {
      setM(Math.round(ang / (Math.PI / 30)) % 60);
    }
  };
  const pos = (i, r, n = 12) => { const a = (i / n) * 2 * Math.PI; return [C + r * Math.sin(a), C - r * Math.cos(a)]; };
  const hand = mode === 'h' ? pos(h % 12, h >= 12 ? R_IN : R_OUT) : pos(m, R_OUT, 60);
  const box = (on) => ({ width: 96, height: 72, borderRadius: 12, border: 'none', font: 'inherit', fontSize: 44, fontWeight: 500, cursor: 'pointer',
    background: on ? soft : '#F2EFEC', color: on ? t.accent : '#3E2F24', fontVariantNumeric: 'tabular-nums' });

  const labels = mode === 'h'
    ? [...Array.from({ length: 12 }, (_, i) => ({ v: i, r: R_OUT, txt: pad2(i), sel: h === i })), ...Array.from({ length: 12 }, (_, i) => ({ v: i, r: R_IN, txt: pad2(i + 12), sel: h === i + 12, small: true }))]
    : Array.from({ length: 12 }, (_, i) => ({ v: i * 5, n: 60, r: R_OUT, txt: pad2(i * 5), sel: m === i * 5 }));

  return (
    <>
      <button type="button" onClick={start} aria-label={label + ' ' + (value || '선택 안 함')}
        style={{ ...inputStyle, textAlign: 'left', cursor: 'pointer', color: value ? t.text : '#A8998C', borderColor: t.line, display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontVariantNumeric: 'tabular-nums' }}>
        <span>{value || placeholder}</span>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={t.accent} strokeWidth="2" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
      </button>
      {open && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 50, background: 'rgba(30,24,20,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}
          onClick={(e) => e.target === e.currentTarget && setOpen(false)}>
          <div role="dialog" aria-modal="true" aria-label={label + ' 선택'} style={{ background: '#FFFFFF', borderRadius: 28, padding: '24px 24px 12px', width: '100%', maxWidth: 328, boxSizing: 'border-box', color: '#3E2F24' }}>
            <div style={{ fontSize: 13, color: '#6E625A', marginBottom: 18 }}>시간 선택</div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
              <button type="button" aria-label="시" aria-pressed={mode === 'h'} onClick={() => setMode('h')} style={box(mode === 'h')}>{pad2(h)}</button>
              <span style={{ fontSize: 44, lineHeight: 1 }}>:</span>
              <button type="button" aria-label="분" aria-pressed={mode === 'm'} onClick={() => setMode('m')} style={box(mode === 'm')}>{pad2(m)}</button>
            </div>
            <svg ref={svg} viewBox={`0 0 ${DIAL} ${DIAL}`} width="100%" style={{ display: 'block', margin: '24px auto 8px', maxWidth: DIAL, touchAction: 'none', userSelect: 'none', cursor: 'pointer' }}
              onPointerDown={(e) => { drag.current = true; e.currentTarget.setPointerCapture(e.pointerId); pick(e); }}
              onPointerMove={(e) => drag.current && pick(e)}
              onPointerUp={(e) => { if (drag.current) { drag.current = false; pick(e, true); } }}>
              <circle cx={C} cy={C} r={C} fill="#F2EFEC" />
              <circle cx={C} cy={C} r="3" fill={t.accent} />
              <line x1={C} y1={C} x2={hand[0]} y2={hand[1]} stroke={t.accent} strokeWidth="2" />
              <circle cx={hand[0]} cy={hand[1]} r="20" fill={t.accent} />
              {mode === 'm' && m % 5 !== 0 && <circle cx={hand[0]} cy={hand[1]} r="3" fill="#FFFFFF" />}
              {labels.map((l, i) => { const [x, y] = pos(l.v, l.r, l.n || 12); return (
                <text key={i} x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize={l.small ? 13 : 15} fill={l.sel ? t.accentText : (l.small ? '#6E625A' : '#3E2F24')} style={{ pointerEvents: 'none', fontFamily: 'inherit' }}>{l.txt}</text>
              ); })}
            </svg>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <button type="button" onClick={() => { onChange(''); setOpen(false); }} style={{ border: 'none', background: 'transparent', font: 'inherit', fontSize: 14, fontWeight: 700, color: '#6E625A', padding: '12px 8px', cursor: 'pointer' }}>비우기</button>
              <span style={{ display: 'flex', gap: 4 }}>
                <button type="button" onClick={() => setOpen(false)} style={{ border: 'none', background: 'transparent', font: 'inherit', fontSize: 14, fontWeight: 700, color: t.accent, padding: '12px 12px', cursor: 'pointer' }}>취소</button>
                <button type="button" onClick={() => { onChange(pad2(h) + ':' + pad2(m)); setOpen(false); }} style={{ border: 'none', background: 'transparent', font: 'inherit', fontSize: 14, fontWeight: 700, color: t.accent, padding: '12px 12px', cursor: 'pointer' }}>확인</button>
              </span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// ── 날짜 고르기: 위쪽 연·월을 누르면 연도 → 월(1–12월) → 날짜 순서로 골라요 ───────────
export function DateInput({ value, onChange, theme = 'home', label = '날짜', placeholder = 'YYYY-MM-DD', min, clearable = true, style }) {
  const t = THEMES[theme];
  const soft = SOFT[theme] || SOFT.home;
  const [open, setOpen] = useState(false);
  const [view, setView] = useState('d'); // d 날짜 / y 연도 / m 월
  const [cur, setCur] = useState({ y: 2026, m: 0 });
  const [sel, setSel] = useState('');
  const yearRef = useRef(null);
  useEffect(() => { if (open && view === 'y' && yearRef.current) yearRef.current.scrollIntoView({ block: 'center' }); }, [open, view]);
  useEffect(() => {
    if (!open) return;
    const k = (e) => { if (e.key === 'Escape') { e.stopImmediatePropagation(); setOpen(false); } };
    window.addEventListener('keydown', k, true); return () => window.removeEventListener('keydown', k, true);
  }, [open]);

  const td = today();
  const start = () => {
    const base = value || (min && min > td ? min : td);
    setCur({ y: Number(base.slice(0, 4)), m: Number(base.slice(5, 7)) - 1 });
    setSel(value || ''); setView('d'); setOpen(true);
  };
  const step = (n) => setCur((c) => { if (view === 'm') return { ...c, y: c.y + n }; const x = new Date(c.y, c.m + n, 1); return { y: x.getFullYear(), m: x.getMonth() }; });
  const thisY = Number(td.slice(0, 4));
  const y0 = Math.min(thisY - 10, cur.y); const y1 = Math.max(thisY + 10, cur.y);
  const years = Array.from({ length: y1 - y0 + 1 }, (_, i) => y0 + i).filter((y) => !min || y >= Number(min.slice(0, 4)) || y === cur.y);
  const early = (m) => !!min && `${cur.y}-${pad2(m + 1)}` < min.slice(0, 7);
  const big = (on, off) => ({ height: 48, borderRadius: 12, border: 'none', font: 'inherit', fontSize: 15, fontWeight: on ? 700 : 500, cursor: off ? 'default' : 'pointer', background: on ? t.accent : '#F2EFEC', color: on ? t.accentText : off ? '#C2B8AE' : '#3E2F24' });
  const txt = { border: 'none', background: 'transparent', font: 'inherit', fontSize: 14, fontWeight: 700, color: t.accent, padding: '12px 12px', cursor: 'pointer' };
  const arrow = { width: 40, height: 44, border: 'none', background: 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', padding: 0 };

  return (
    <>
      <button type="button" onClick={start} aria-label={label + ' ' + (value || '선택 안 함')}
        style={{ ...inputStyle, textAlign: 'left', cursor: 'pointer', color: value ? t.text : '#A8998C', borderColor: t.line, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 4, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums', ...style }}>
        <span>{value || placeholder}</span>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={t.accent} strokeWidth="2" aria-hidden="true" style={{ flexShrink: 0 }}><rect x="3.5" y="5" width="17" height="15.5" rx="2.5" /><path d="M3.5 10h17M8 2.8V7M16 2.8V7" /></svg>
      </button>
      {open && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 50, background: 'rgba(30,24,20,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}
          onClick={(e) => e.target === e.currentTarget && setOpen(false)}>
          <div role="dialog" aria-modal="true" aria-label={label + ' 선택'} style={{ background: '#FFFFFF', borderRadius: 28, padding: '16px 16px 12px', width: '100%', maxWidth: 344, boxSizing: 'border-box', color: '#3E2F24' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
              <button type="button" aria-label={view === 'y' ? '날짜로 돌아가기' : '연도와 월 고르기'} onClick={() => setView(view === 'y' ? 'd' : 'y')} style={{ height: 44, padding: '0 12px', borderRadius: 12, border: 'none', background: soft, color: t.accent, font: 'inherit', fontSize: 16, fontWeight: 700, cursor: 'pointer' }}>
                {view === 'm' ? `${cur.y}년` : `${cur.y}년 ${cur.m + 1}월`} <span aria-hidden="true" style={{ fontSize: 12 }}>{view === 'y' ? '▴' : '▾'}</span>
              </button>
              {view !== 'y' && <span style={{ display: 'flex' }}>
                <button type="button" aria-label={view === 'm' ? '이전 해' : '이전 달'} onClick={() => step(-1)} style={arrow}>{Icon.left(t.accent)}</button>
                <button type="button" aria-label={view === 'm' ? '다음 해' : '다음 달'} onClick={() => step(1)} style={arrow}>{Icon.right(t.accent)}</button>
              </span>}
            </div>
            <div style={{ height: 296, overflowY: view === 'y' ? 'auto' : 'hidden' }}>
              {view === 'y' && <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 }}>
                {years.map((y) => <button key={y} ref={y === cur.y ? yearRef : null} type="button" aria-pressed={y === cur.y ? 'true' : 'false'} onClick={() => { setCur((c) => ({ ...c, y })); setView('m'); }} style={big(y === cur.y)}>{y}년</button>)}
              </div>}
              {view === 'm' && <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 }}>
                {Array.from({ length: 12 }, (_, m) => <button key={m} type="button" disabled={early(m)} aria-pressed={m === cur.m ? 'true' : 'false'} onClick={() => { setCur((c) => ({ ...c, m })); setView('d'); }} style={big(m === cur.m && !early(m), early(m))}>{m + 1}월</button>)}
              </div>}
              {view === 'd' && <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', textAlign: 'center' }}>
                {['월', '화', '수', '목', '금', '토', '일'].map((d) => <span key={d} style={{ fontSize: 12, lineHeight: '28px', color: '#6E625A' }}>{d}</span>)}
                {monthGrid(cur.y, cur.m).map((d, i) => { if (!d) return <span key={'e' + i} />; const on = d === sel; const off = !!min && d < min; return (
                  <button key={d} type="button" disabled={off} aria-label={d} aria-pressed={on ? 'true' : 'false'} onClick={() => setSel(d)} style={{ height: 44, border: 'none', background: 'transparent', padding: 0, font: 'inherit', cursor: off ? 'default' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <span style={{ width: 38, height: 38, lineHeight: '38px', borderRadius: 19, fontSize: 15, fontWeight: on || d === td ? 700 : 500, background: on ? t.accent : 'transparent', color: on ? t.accentText : off ? '#C2B8AE' : '#3E2F24', boxShadow: d === td && !on ? `inset 0 0 0 1.5px ${t.accent}` : 'none' }}>{Number(d.slice(8))}</span>
                  </button>); })}
              </div>}
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
              {clearable ? <button type="button" onClick={() => { onChange(''); setOpen(false); }} style={{ ...txt, color: '#6E625A' }}>비우기</button> : <span />}
              <span style={{ display: 'flex', gap: 4 }}>
                <button type="button" onClick={() => setOpen(false)} style={txt}>취소</button>
                <button type="button" disabled={!sel || view !== 'd'} onClick={() => { onChange(sel); setOpen(false); }} style={{ ...txt, opacity: sel && view === 'd' ? 1 : 0.4 }}>확인</button>
              </span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
