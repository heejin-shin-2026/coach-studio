# coach-studio — 1인 코치 운영 스튜디오

코치 콘솔과 고객 페이지를 분리한 정적 웹 페이지.
두 페이지는 각자 `PAGE_ROLE`('coach' / 'client')로 역할이 고정된 별도 파일이다.
코치 페이지의 "고객 화면" 버튼은 `client.html`을 새 탭으로 연다.

## 페이지

- `index.html` — 안내 페이지 (코치 콘솔 / 고객 페이지 링크)
- `coach.html` — 코치 콘솔 (오늘 할 일, 고객 관리, 일정, 문의·FAQ, 문자·이력, 운영 설정)
- `client.html` — 고객 페이지 (예약, 사전 설문, 버크만 검사 완료 알림, 문의, 문자함)

같은 origin에서는 두 페이지가 브라우저 저장소(localStorage)를 공유해 같은 데이터를 본다.
다른 기기·브라우저와는 공유되지 않는다 — 백엔드 연결 단계에서 해결할 부분이다.

## 유지 방식

두 페이지는 직접 편집한다. 새 파일을 올린 뒤 동기화한다.

```sh
python3 build.py
```

`build.py`는 `~/workspace/user/files/`의 최신 `coach.html`/`client.html`을
이 디렉터리로 복사하고(PAGE_ROLE과 공통 저장 키를 검증), `index.html`을 다시 만든다.
예전 단일 파일(`coach-studio.html`)에서 나누던 방식은 2026-11-21부로 쓰지 않는다.

## 배포

Vercel 정적 사이트. 프레임워크 없음. GitHub 저장소 연결 후 자동 배포.
프로덕션: https://coach-studio-ten.vercel.app/

## 상태

- 시연 단계. 비밀번호 없음. 실제 고객 데이터 없음 (가짜 고객 6명).
- 2026-11-21 고객 페이지 v2: "지금" 카드, 4단계 진행 표시, 단계별 담당자(나/코치) 표시.
  저장 키가 v4로 바뀌어 기존 브라우저의 v3 시연 데이터는 새 버전에서 보이지 않는다.
- 백엔드(Supabase + API), 크몽 자동 대응은 다음 단계.

## 채코치 챗봇 (2026-12-05, 블루하우스 방식)

- 고객 페이지(`client.html`) 우하단에 플로팅 챗봇 위젯이 있다. 질문을 `POST /api/chat`
  으로 보내고, Vercel 함수 `api/chat.js`가 n8n 워크플로우 `[크몽] 채코치 문의 챗봇`
  (`3iv8YjpQ6SK68xaP`, 웹훅 `kmong-chatbot`)에 전달해 답을 동기 반환한다.
- 판정: 금지(가격 흥정·할인 요구·환불·결과 해석·진단 링크)/FAQ/보류. FAQ만 LLM
  (gpt-6-luna, 검증된 사실 안에서만 답변)이 답하고, 금지·지식 밖은 보류 + 코치 메일
  (zzangparty@gmail.com)로 넘긴다. 실제 크몽 인박스 답장은 이 챗봇이 보내지 않는다.
  코치가 크몽에서 직접 답장한다(기존 ping-to-reply 모델 유지).
- 주의: `build.py`는 업로드된 `client.html`로 덮어쓴다. 새 고객 페이지를 동기화하면
  챗봇 위젯(`#cb-btn`, `#cb-panel`)과 CSP `connect-src 'self'` 설정,
  준비 단계 '결제 확인' 행의 직접 결제 버튼(`./pay.html` 링크), 위젯 답변의
  URL 링크화(`linkify`), 그리고 사전 설문 '신청하신 프로그램' 선택지
  (결제 모듈과 같은 STANDARD/DELUXE/PREMIUM 3개, 2026-12-12 변경)가 사라지니,
  동기화 뒤 다섯 가지를 다시 넣어야 한다.
  `api/chat.js`는 `client.html`과 별개 파일이라 동기화의 영향을 받지 않는다.
- 챗봇 답변 결제 안내 (2026-12-12): n8n 챗봇 ⑤ 노드가 가격·상품·구매 의도 FAQ
  답변 끝에 결제 페이지 링크를 붙인다. 보류·금지 답변에는 붙이지 않는다.

## 플랫폼 결제 모듈 (2026-12-05, 토스페이먼츠 테스트 모드 MVP)

- 결제 페이지 `pay.html` (독립 페이지 — `build.py`가 건드리지 않는다).
  상품 선택(STANDARD 76,000원 / DELUXE 126,000원 / PREMIUM 170,000원) → 이름·이메일·
  연락처 입력 → 토스 결제창(카드) → 성공 페이지에서 승인 → 주문 알림.
- `api/payment-config.js` — `GET /api/payment-config`가 토스 클라이언트 키(공개용)와
  상품 목록을 돌려준다. 키가 없으면 `configured:false`를 돌려주고 결제 버튼이 막힌다.
- `api/payment-confirm.js` — `POST /api/payment-confirm`가 금액을 서버 상품 가격표와
  대조한 뒤 `TOSS_SECRET_KEY`로 토스 승인 API를 호출한다. 승인되면 주문을 n8n
  워크플로우 `[채코치] 플랫폼 결제 주문 알림`(`yqx3fBHIulQgAIyB`, 웹훅
  `coach-payment-order`)에 전달해 코치에게 주문 메일을 보낸다.
- 환경변수 (Vercel 대시보드에서 직접 설정, 값은 채팅·파일에 기록하지 않음):
  `TOSS_CLIENT_KEY`(test_ck_…), `TOSS_SECRET_KEY`(test_sk_…). 테스트 키는
  developers.tosspayments.com 가입(이메일만으로 가능) 후 API 키 메뉴에서 확인한다.
  라이브 키로 바꾸면 실전 결제 — 그때는 `testMode`가 자동으로 꺼진다.
- 테스트 카드: Visa 4242 4242 4242 4242 / Master 5555 5555 5555 4444 /
  JCB 3530 1113 3330 0000, 유효기간은 임의의 미래 날짜.
- 주의: 이 결제는 테스트 모드라 실제 돈이 오가지 않는다. 실제 고객 결제는 아직
  크몽 상품 페이지에서만 받는다. 이 모듈 링크를 크몽 인박스에서 안내하면
  크몽 직접결제 유도 금지 규정에 걸리니, coach-studio 안에서만 쓴다.
- 테스트 결제 전 구간 검증 완료 (2026-12-12): 코치가 직접 테스트 결제해
  결제창 → 토스 승인 → n8n 주문 알림 → 주문 메일까지 확인. 단, 승인 화면이
  완료로 넘어가지 않고 멈추는 문제가 있어 `vercel.json`에 함수 maxDuration 30초를
  주고, 승인·알림 호출과 페이지 fetch에 타임아웃을 넣었다.
