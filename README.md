# ZEBRAKRIBB

Zebrafish Room · Zebrafish Lab 연구실 앱 (모바일 웹 + 홈 화면에 설치하는 앱)

- Next.js (화면) + Supabase (로그인·데이터·사진) + Vercel (배포)
- 휴대폰에서 "홈 화면에 추가"하면 앱처럼 열리고, 알림도 받을 수 있어요 (PWA)

---

## 처음 한 번만 하는 설정 (약 20분)

### 1. Supabase 프로젝트 만들기
1. https://supabase.com 에 가입하고 **New project** (지역: Northeast Asia (Seoul))
2. 왼쪽 **SQL Editor** → **New query** → 이 저장소의 `supabase/schema.sql` 내용을 전부 붙여 넣고 **Run**
3. **Authentication › URL Configuration**
   - Site URL: 나중에 Vercel 주소 (예: `https://zebrakribb.vercel.app`)
   - Redirect URLs: `https://zebrakribb.vercel.app/**`
4. **Authentication › Providers › Email**
   - "Confirm email"을 켜 두면 가입할 때 메일 확인이 필요해요. 바로 쓰게 하려면 끄세요.
5. **Authentication › Emails › Reset Password** 메일 내용에 인증번호 `{{ .Token }}`이 들어가게 바꾸기 (비밀번호 찾기는 링크가 아니라 인증번호로 해요)
   - Supabase 기본 메일 발송은 Supabase 팀 멤버 주소로만, 시간당 몇 통만 보내요. 연구실 사람들이 인증번호를 받으려면 **Authentication › Emails › SMTP Settings**에 메일 발송 서비스(SMTP)를 연결해야 해요.
6. **Project Settings › API**에서 `Project URL`, `anon public` 키, `service_role` 키를 복사해 두기

### 2. 푸시 알림 키 만들기
컴퓨터 터미널에서 한 번:
```
npx web-push generate-vapid-keys
```
나온 Public Key / Private Key를 복사해 두기

### 3. Vercel에 올리기
1. https://vercel.com 에 GitHub로 로그인 → **Add New › Project** → `zebrakribb` 저장소 **Import**
2. **Environment Variables**에 아래를 넣고 **Deploy** (`.env.example` 참고)

| 이름 | 값 |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon public 키 |
| `SUPABASE_SERVICE_ROLE_KEY` | service_role 키 (서버 전용) |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | 2단계 Public Key |
| `VAPID_PRIVATE_KEY` | 2단계 Private Key |
| `VAPID_SUBJECT` | `mailto:관리자 이메일` |
| `CRON_SECRET` | 아무 긴 문자열 |

3. 배포된 주소를 1-3단계의 Site URL·Redirect URLs에 넣기

### 4. 첫 가입 = 관리자
- **가장 먼저 가입한 사람이 관리자 + Lab 접근**이 돼요. 희정님이 먼저 가입하세요.
- 다른 사람은 가입하면 바로 Zebrafish Room을 쓸 수 있고, Lab은 **내 정보 › 멤버 관리**에서 켜 줘요.

### 5. 휴대폰에 설치
- iPhone: Safari로 열기 → 공유 → **홈 화면에 추가** (iPhone은 이렇게 설치한 앱에서만 알림을 받아요)
- Android: Chrome으로 열기 → ⋮ → **앱 설치**
- 처음 로그인하면 안내 화면에서 **알림 켜기**

### 6. 정해진 시간 알림
- `vercel.json`에 두 가지가 들어 있어요 (Vercel 무료 요금제는 하루 1번씩만 돌아요)
  - 매일 07:30 — 오늘 내 당번, 내일 내 발표
  - 매일 19:30 — 먹이 주기 미완료
- **장비 예약 30분 전**과 오전 먹이 주기 미완료(11시)는 더 자주 확인해야 해요. 무료 서비스(예: https://cron-job.org)에서 10분마다 아래 주소를 부르게 하세요.
  ```
  https://(내 주소)/api/cron?job=tick&key=(CRON_SECRET 값)
  ```

---

## 화면 구성
- 홈 · 로그인 · 회원가입 · 비밀번호 재설정 · 처음 시작 안내 · 내 정보 · 알림 · 멤버 관리
- Zebrafish Room: 공지사항, 매뉴얼(연락처·먹이 주기·이용 규칙·장비·수질), 문제 신고, 계통, 오늘의 먹이 주기·필터 교체, 당번 달력, 당번 편성(관리자), 교대 요청, 기록
- Zebrafish Lab: 공지사항, 일정(반복·발표 그룹 순서·발표 조정·장비 예약 현황 24시간), 발표 그룹 관리, 연구 자료(재고·주문 요청·입고)

## 개발
```
npm install
cp .env.example .env.local   # 값 채우기
npm run dev
```
