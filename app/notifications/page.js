'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import Guard from '../../lib/guard';
import { Page, Header, Tabs, List, Row, Empty, Loading, Icon } from '../../lib/ui';
import { dateOf, today, hm } from '../../lib/date';

function Noti() {
  const { me, hasLab } = useAuth();
  const router = useRouter();
  const [rows, setRows] = useState(null);
  const [tab, setTab] = useState('all');
  const load = async () => { const { data } = await supabase.from('notifications').select('*').eq('user_id', me.id).order('created_at', { ascending: false }).limit(100); setRows(data || []); };
  useEffect(() => { load(); }, []);
  const readAll = async () => { await supabase.from('notifications').update({ read: true }).eq('user_id', me.id).eq('read', false); load(); };
  const open = async (n) => { if (!n.read) await supabase.from('notifications').update({ read: true }).eq('id', n.id); router.push(n.link || '/'); };
  const unread = (rows || []).filter((n) => !n.read).length;
  const shown = (rows || []).filter((n) => tab === 'all' || !n.read);
  const groups = [['오늘', shown.filter((n) => dateOf(n.created_at) === today())], ['이전', shown.filter((n) => dateOf(n.created_at) !== today())]].filter((g) => g[1].length);
  const sp = { room: ['Room', '#E3E8DA', '#3A4733'], lab: ['Lab', '#F6DDE6', '#7A2E52'], home: ['계정', '#E8DCCD', '#6B5240'] };
  return (
    <Page theme="home">
      <Header title="알림" back={hasLab ? '/' : '/room'} right={unread > 0 && <button type="button" onClick={readAll} style={{ border: 'none', background: 'transparent', font: 'inherit', fontSize: 13, color: '#6B5240', padding: 8, cursor: 'pointer', whiteSpace: 'nowrap' }}>모두 읽음</button>} />
      <Tabs value={tab} onChange={setTab} options={[{ v: 'all', l: '전체' }, { v: 'unread', l: `안 읽음 ${unread}` }]} />
      {rows === null ? <Loading /> : !shown.length ? <Empty icon={Icon.bell('#7A6658')} text={tab === 'all' ? '알림이 없어요' : '안 읽은 알림이 없어요'} /> : groups.map(([g, list]) => (
        <section key={g} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <h2 style={{ margin: 0, fontSize: 13, color: '#7A6658', padding: '0 4px' }}>{g}</h2>
          <List>{list.map((n) => { const s = sp[n.space] || sp.home; return (
            <Row key={n.id} onClick={() => open(n)} style={{ alignItems: 'flex-start' }}>
              <span style={{ width: 8, height: 8, borderRadius: 4, marginTop: 7, flexShrink: 0, background: n.read ? 'transparent' : '#B4472F' }} />
              <span style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0, flexGrow: 1 }}>
                <span style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 12, color: '#7A6658' }}><span style={{ fontWeight: 700, padding: '2px 6px', borderRadius: 5, background: s[1], color: s[2] }}>{s[0]}</span>{n.kind}<span style={{ marginLeft: 'auto' }}>{g === '오늘' ? hm(n.created_at) : dateOf(n.created_at).slice(5)}</span></span>
                <span style={{ fontSize: 14, fontWeight: n.read ? 400 : 700, lineHeight: 1.45, whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>{n.text}</span>
              </span>
            </Row>); })}</List>
        </section>
      ))}
    </Page>
  );
}
export default function P() { return <Guard><Noti /></Guard>; }
