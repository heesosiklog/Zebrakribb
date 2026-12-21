'use client';
import { Page, Header, Btn, Icon } from '../../lib/ui';

// 비밀번호를 잊었을 때: 관리자에게 초기화 요청
export default function Reset() {
  return (
    <Page theme="home">
      <Header title="비밀번호를 잊었어요" back="/login" />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14, paddingTop: 16 }}>
        <div style={{ width: 52, height: 52, borderRadius: 26, background: '#E8DCCD', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{Icon.lock('#6B5240')}</div>
        <h2 style={{ margin: 0, fontSize: 20 }}>관리자에게 초기화를 요청해 주세요</h2>
        <p style={{ margin: 0, color: '#5C4A3D', lineHeight: 1.65 }}>관리자가 멤버 관리에서 <b>[비밀번호 초기화]</b>를 누르면 임시 비밀번호 6자리가 나와요. 그 번호로 로그인하면 바로 새 비밀번호를 정할 수 있어요.</p>
        <p style={{ margin: 0, color: '#7A6658', fontSize: 13, lineHeight: 1.6 }}>관리자는 연구실에 여러 명 있을 수 있어요. 누가 관리자인지 모르면 연구실 사람에게 물어봐 주세요.</p>
        <Btn href="/login">로그인으로 돌아가기</Btn>
      </div>
    </Page>
  );
}
