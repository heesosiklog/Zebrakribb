'use client';
import { useEffect, useState } from 'react';
import { supabase } from '../../../lib/supabase';
import { useAuth } from '../../../lib/auth';
import Guard from '../../../lib/guard';
import { Page, Header, Chips, List, Row, Tag, Fab, Empty, Loading, Input, Icon } from '../../../lib/ui';
import { crossText } from '../../../lib/room';

// 최신순 = 웹앱에 등록한 순서 (한꺼번에 등록한 계통은 번호 큰 순)
const SORTS = [
  { v: 'new', l: '최신순', cmp: (a, b) => new Date(b.created_at) - new Date(a.created_at) || b.tag - a.tag },
  { v: 'asc', l: '번호 오름차순', cmp: (a, b) => a.tag - b.tag },
  { v: 'desc', l: '번호 내림차순', cmp: (a, b) => b.tag - a.tag },
];

function Lines() {
  const { me, nameOf } = useAuth();
  const [rows, setRows] = useState(null);
  const [who, setWho] = useState('me'); const [kind, setKind] = useState('전체'); const [q, setQ] = useState('');
  const [sort, setSort] = useState('new');
  useEffect(() => { try { const v = localStorage.getItem('zk-lines-order'); if (SORTS.some((o) => o.v === v)) setSort(v); } catch (e) {} }, []);
  const pickSort = (v) => { setSort(v); try { localStorage.setItem('zk-lines-order', v); } catch (e) {} };
  useEffect(() => { supabase.from('fish_lines').select('*').order('tag', { ascending: false }).then(({ data }) => setRows(data || [])); }, []);
  const s = q.trim().toLowerCase();
  const list = (rows || []).filter((l) => (who === 'all' || l.owner_id === me.id) && (kind === '전체' || l.kind === kind) && (!s || [l.name, l.genotype, '#' + l.tag, String(l.tag), nameOf(l.owner_id)].join(' ').toLowerCase().includes(s)))
    .sort((a, b) => (a.status === '폐사') - (b.status === '폐사') || SORTS.find((o) => o.v === sort).cmp(a, b));
  return (
    <Page theme="room">
      <Header title="계통" back="/room" theme="room" />
      <div style={{ position: 'relative' }}><span style={{ position: 'absolute', left: 14, top: 15 }}>{Icon.search('#5F6458')}</span><Input aria-label="검색" placeholder="이름·태그·유전자형·담당자" value={q} onChange={(e) => setQ(e.target.value)} style={{ paddingLeft: 40 }} /></div>
      <Chips theme="room" value={who} onChange={setWho} options={[{ v: 'me', l: '내 계통' }, { v: 'all', l: '전체' }]} />
      <Chips theme="room" value={kind} onChange={setKind} options={['전체', 'Tg', 'Mutant', 'WT'].map((k) => ({ v: k, l: k, tag: k }))} />
      <div style={{ position: 'relative', alignSelf: 'flex-end' }}>
        <select aria-label="정렬" value={sort} onChange={(e) => pickSort(e.target.value)} style={{ appearance: 'none', WebkitAppearance: 'none', height: 44, padding: '0 34px 0 14px', borderRadius: 12, border: '1px solid #DDE2D3', background: '#FFFFFF', font: 'inherit', fontSize: 16, fontWeight: 700, color: '#4A5A43', cursor: 'pointer' }}>
          {SORTS.map((o) => <option key={o.v} value={o.v}>{o.l}</option>)}
        </select>
        <svg aria-hidden="true" width="12" height="8" viewBox="0 0 12 8" style={{ position: 'absolute', right: 13, top: 18, pointerEvents: 'none' }}><path d="M1 1.5l5 5 5-5" fill="none" stroke="#4A5A43" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </div>
      {rows === null ? <Loading /> : !list.length ? <Empty icon={Icon.fish('#5F6458')} text={who === 'me' && !q ? '내 계통이 아직 없어요' : '해당하는 계통이 없어요'} /> : (
        <List>{list.map((l) => { const dead = l.status === '폐사'; return (
          <Row key={l.id} href={`/room/lines/${l.id}`} tone={dead ? '#E6E7E2' : '#FFFFFF'} style={{ alignItems: 'flex-start' }}>
            <span style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0, flexGrow: 1 }}>
              <span style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}><span style={{ fontSize: 13, fontWeight: 700, color: '#5F6458' }}>#{l.tag}</span><span style={{ fontSize: 15, fontWeight: 700 }}>{l.name}</span>{dead ? <Tag k="폐사" label="폐사" style={{ background: '#C9CBC4', color: '#3D3F39' }} /> : <Tag k={l.kind} />}</span>
              <span style={{ fontSize: 12 }}>{[l.genotype, l.dob].filter(Boolean).join(' · ')}</span>
              <span style={{ fontSize: 12, color: '#5F6458' }}>♀{l.female} · ♂{l.male} · {nameOf(l.owner_id)}</span>
              {crossText(l, nameOf, rows) && <span style={{ fontSize: 12, color: '#5F6458' }}>{crossText(l, nameOf, rows)}</span>}
            </span>
          </Row>); })}</List>
      )}
      <Fab href="/room/lines/write" theme="room" label="계통 등록" />
    </Page>
  );
}
export default function P() { return <Guard theme="room"><Lines /></Guard>; }
