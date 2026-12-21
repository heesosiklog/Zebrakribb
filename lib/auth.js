'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { supabase, configured } from './supabase';

const Ctx = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(undefined); // undefined = 확인 중
  const [me, setMe] = useState(null);
  const [members, setMembers] = useState([]);
  const [ready, setReady] = useState(false);

  const load = useCallback(async (sess) => {
    if (!sess) { setMe(null); setMembers([]); setReady(true); return; }
    const { data: mine } = await supabase.from('profiles').select('*').eq('id', sess.user.id).maybeSingle();
    setMe(mine || null);
    if (mine && !mine.removed) {
      const { data } = await supabase.from('profiles').select('*').order('created_at');
      setMembers(data || []);
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!configured) { setSession(null); setReady(true); return; }
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); load(data.session); });
    const { data: sub } = supabase.auth.onAuthStateChange((e, s) => { setSession(s); setTimeout(() => load(s), 0); if (e === 'PASSWORD_RECOVERY' && !location.pathname.startsWith('/reset')) location.replace('/reset/new'); });
    return () => sub.subscription.unsubscribe();
  }, [load]);

  const value = useMemo(() => {
    const active = members.filter((m) => !m.removed);
    return {
      session, me, members: active, allMembers: members,
      loading: session === undefined || !ready,
      isAdmin: !!(me && me.is_admin && !me.removed),
      hasLab: !!(me && me.lab_access && !me.removed),
      labMembers: active.filter((m) => m.lab_access),
      nameOf: (id) => (members.find((m) => m.id === id) || {}).name || (id ? '(나간 멤버)' : ''),
      refresh: () => load(session),
      signOut: async () => { await supabase.auth.signOut(); setMe(null); }
    };
  }, [session, me, members, load, ready]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);
