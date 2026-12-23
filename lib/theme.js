// 공간별 색 (디자인 v1 그대로)
export const THEMES = {
  home: { bg: '#F5EFE6', text: '#3E2F24', sub: '#7A6658', accent: '#3E2F24', accentText: '#FFFFFF', line: '#E8DCCD', soft: '#EFE6DA', card: '#FFFFFF', avatar: '#E8DCCD' },
  room: { bg: '#EEF0E8', text: '#4A5A43', sub: '#5F6458', accent: '#4A5A43', accentText: '#FFFFFF', line: '#DDE2D3', soft: '#F1F3E8', card: '#FFFFFF', avatar: '#D9C8F0', pm: '#C9D3BC', mine: '#D9C8F0', mineText: '#3E3357' },
  lab: { bg: '#F7EDE8', text: '#3E2F24', sub: '#7A6658', accent: '#6B5240', accentText: '#FFFFFF', line: '#EADBD3', soft: '#F3E4DC', card: '#FFFFFF', avatar: '#F6DDE6', pink: '#F6DDE6' }
};

const C = (bg, fg) => ({ bg, fg });
export const TAGS = {
  // Room 공지
  '점검': C('#F6D3D0', '#8A2A22'), '일정': C('#F7E9B8', '#6B5310'), '안내': C('#D6E6F2', '#24496B'),
  // 문제 신고 상태
  '접수': C('#F6D3D0', '#8A2A22'), '처리 중': C('#F7E9B8', '#6B5310'), '해결': C('#D6E6F2', '#24496B'), '미해결': C('#E3E8DA', '#3A4733'),
  // 신고 종류
  '누수': C('#D6E6F2', '#24496B'), '장비 고장': C('#F7E9B8', '#6B5310'), '수질': C('#DCEBD5', '#2F5A2A'), '기타': C('#E4E0F0', '#43396B'),
  // Lab 공지
  '일정 변경': C('#F7E9B8', '#6B5310'), '공유': C('#DCEBD5', '#2F5A2A'), '요청': C('#F6D3D0', '#8A2A22'),
  // Lab 일정
  '미팅': C('#F6DDE6', '#7A2E52'), '학회': C('#D6E6F2', '#24496B'), '논의': C('#F6DDE6', '#7A2E52'), '마감': C('#F6D3D0', '#8A2A22'), '장비 예약': C('#F7E9B8', '#6B5310'),
  // 연구 자료
  '항체': C('#F6DDE6', '#7A2E52'), '시약·키트': C('#D6E6F2', '#24496B'), '소모품': C('#F7E9B8', '#6B5310'), '세포주·균주': C('#DCEBD5', '#2F5A2A'), '프로토콜': C('#E4E0F0', '#43396B'),
  // 계통
  'Tg': C('#DCEBD5', '#2F5A2A'), 'Mutant': C('#F6DDE6', '#7A2E52'), 'WT': C('#E3E8DA', '#3A4733'),
  // 매뉴얼
  '연락처': C('#F6D3D0', '#8A2A22'), '먹이 주기': C('#DCEBD5', '#2F5A2A'), '이용 규칙': C('#D6E6F2', '#24496B'), '장비·수질': C('#F7E9B8', '#6B5310'),
  '전체': C('#E3E8DA', '#3A4733')
};
export const tagColor = (k) => TAGS[k] || C('#EFEAE4', '#5C4A3D');
