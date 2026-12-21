// 날짜는 모두 기기 시간(한국) 기준, 'YYYY-MM-DD' 문자열로 다뤄요.
export const pad = (n) => String(n).padStart(2, '0');
export const iso = (t) => t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate());
export const parse = (s) => new Date(s + 'T12:00:00');
export const today = () => iso(new Date());
export const addDays = (s, n) => { const t = parse(s); t.setDate(t.getDate() + n); return iso(t); };
export const addMonths = (s, n) => { const t = parse(s); const d = t.getDate(); t.setDate(1); t.setMonth(t.getMonth() + n); const dim = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate(); t.setDate(Math.min(d, dim)); return iso(t); };
export const dow = (s) => parse(s).getDay(); // 0 일 ~ 6 토
export const DOW = ['일', '월', '화', '수', '목', '금', '토'];
export const nowHM = () => { const t = new Date(); return pad(t.getHours()) + ':' + pad(t.getMinutes()); };
export const hm = (ts) => { const t = new Date(ts); return pad(t.getHours()) + ':' + pad(t.getMinutes()); };
export const dateOf = (ts) => iso(new Date(ts));
export const when = (ts) => { if (!ts) return ''; const d = dateOf(ts); const t = today(); return (d === t ? '오늘' : d === addDays(t, -1) ? '어제' : d) + ' ' + hm(ts); };
export const diffDays = (a, b) => Math.round((parse(b) - parse(a)) / 86400000);
export const monthDays = (y, m) => new Date(y, m + 1, 0).getDate(); // m: 0-11
export const ym = (y, m) => y + '-' + pad(m + 1);
export const greeting = () => { const h = new Date().getHours(); return h >= 5 && h < 12 ? '좋은 아침이에요' : h >= 12 && h < 18 ? '좋은 오후예요' : h >= 18 && h < 22 ? '좋은 저녁이에요' : '편안한 밤 보내세요'; };

// 고정 공휴일 (음력 공휴일·대체공휴일은 당번 편성에서 "공휴일" 스위치로 추가)
const FIXED = { '01-01': '신정', '03-01': '삼일절', '05-05': '어린이날', '06-06': '현충일', '08-15': '광복절', '10-03': '개천절', '10-09': '한글날', '12-25': '성탄절' };
export const fixedHoliday = (s) => FIXED[s.slice(5)] || null;

// 월 시작(월요일 기준) 달력 칸
export function monthGrid(y, m) {
  const first = new Date(y, m, 1, 12);
  const lead = (first.getDay() + 6) % 7;
  const n = monthDays(y, m);
  const cells = [];
  for (let i = 0; i < lead; i++) cells.push(null);
  for (let d = 1; d <= n; d++) cells.push(ym(y, m) + '-' + pad(d));
  while (cells.length % 7) cells.push(null);
  return cells;
}

// 주의 월요일
export const mondayOf = (s) => addDays(s, -((dow(s) + 6) % 7));
