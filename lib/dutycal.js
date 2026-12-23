'use client';
import { dutyMonth, slotsOf } from './room';
import { today, addDays } from './date';
import { Icon } from './ui';

// Room 먹이 주기 달력 (월~금 + 토·일 한 칸)
export function DutyCalendar({ y, m, duty, hol, meId, nameOf, selected, onPick, onMonth }) {
  const cells = dutyMonth(y, m, hol);
  const td = today();
  const chip = (who, slot) => {
    const mine = who && who === meId;
    const bg = !who ? '#FFFFFF' : mine ? '#D9C8F0' : slot === 'pm' ? '#C9D3BC' : '#EEF0E8';
    return <span key={slot} style={{ display: 'block', fontSize: 11, fontWeight: 700, lineHeight: '18px', height: 18, borderRadius: 5, padding: '0 3px', minWidth: 22, whiteSpace: 'nowrap', overflow: 'hidden', letterSpacing: '-0.02em', textAlign: 'center', background: bg, color: mine ? '#3E3357' : slot === 'pm' ? '#3A4733' : '#4A5A43', border: who ? 'none' : '1px dashed #B9C2AC', maxWidth: '100%' }}>{who ? nameOf(who) : '—'}</span>;
  };
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <button type="button" aria-label="이전 달" onClick={() => onMonth(-1)} style={nav}>{Icon.left('#4A5A43')}</button>
        <div style={{ fontSize: 15, fontWeight: 700 }}>{y}-{String(m + 1).padStart(2, '0')} · 먹이 주기</div>
        <button type="button" aria-label="다음 달" onClick={() => onMonth(1)} style={nav}>{Icon.right('#4A5A43')}</button>
      </div>
      <div style={{ display: 'flex', gap: 10, justifyContent: 'center', fontSize: 11, color: '#5F6458' }}>
        {[['#EEF0E8', '오전'], ['#C9D3BC', '오후'], ['#D9C8F0', '내 담당']].map(([c, l]) => <span key={l} style={{ display: 'flex', alignItems: 'center', gap: 4 }}><span style={{ width: 10, height: 10, borderRadius: 3, background: c, border: '1px solid #DDE2D3' }} />{l}</span>)}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr)) minmax(0, 1.15fr)', gap: 3, fontSize: 11, textAlign: 'center', color: '#5F6458' }}>
        {['월', '화', '수', '목', '금', '토·일'].map((d) => <span key={d}>{d}</span>)}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr)) minmax(0, 1.15fr)', gap: 3 }}>
        {cells.map((c, i) => {
          if (!c) return <span key={'e' + i} />;
          const isToday = td >= c.d && td <= c.end;
          const on = selected === c.d;
          const Tag = onPick ? 'button' : 'div';
          return (
            <Tag key={c.d} type={onPick ? 'button' : undefined} onClick={onPick ? () => onPick(c) : undefined} aria-label={onPick ? c.d + ' 선택' : undefined}
              style={{ minHeight: 62, borderRadius: 8, display: 'flex', flexDirection: 'column', alignItems: 'stretch', gap: 3, padding: '4px 2px', border: 'none', font: 'inherit', cursor: onPick ? 'pointer' : 'default', minWidth: 0,
                background: on ? '#F1F3E8' : 'transparent', boxShadow: on ? 'inset 0 0 0 2px #4A5A43' : isToday ? 'inset 0 0 0 1.5px #4A5A43' : 'none' }}>
              <span style={{ fontSize: 12, fontWeight: isToday || on ? 700 : 500, color: c.k.kind === 'hol' ? '#B3412E' : '#4A5A43', textAlign: 'center' }}>{c.label}</span>
              {c.k.skip && !duty[c.k.key + '|we'] ? <span style={{ fontSize: 11, lineHeight: '18px', color: '#5F6458', textAlign: 'center' }}>공휴일</span> : slotsOf(c.k).map((s) => chip(duty[c.k.key + '|' + s], s))}
            </Tag>
          );
        })}
      </div>
    </div>
  );
}
const nav = { width: 40, height: 40, border: 'none', background: 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' };

// 한 달 당번·공휴일 불러오기 (달이 바뀌는 주·연휴를 볼 수 있게 앞뒤 일주일 포함)
export async function loadDuty(supabase, y, m, back = 7) {
  const from = `${y}-${String(m + 1).padStart(2, '0')}-01`;
  const last = new Date(y, m + 1, 0).getDate();
  const to = `${y}-${String(m + 1).padStart(2, '0')}-${last}`;
  const [{ data: d }, { data: h }] = await Promise.all([
    supabase.from('duty').select('*').gte('date', addDays(from, -back)).lte('date', addDays(to, 7)),
    supabase.from('holidays').select('*').gte('date', addDays(from, -back)).lte('date', addDays(to, 7))
  ]);
  const duty = {}; (d || []).forEach((r) => { duty[r.date + '|' + r.slot] = r.user_id; });
  const hol = {}; (h || []).forEach((r) => { hol[r.date] = r.name; });
  return { duty, hol };
}
