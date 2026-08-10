# 01. Architecture

## 목적
전체 시스템이 어떤 파일과 서비스로 나뉘고, 데이터가 어떤 순서로 이동하는지 정의한다.

## 1. 전체 흐름
```text
Browser
  ↓ POST /api/analyze
Vercel Node.js Serverless Function
  ├─ 입력 검증
  ├─ OpenAI Responses API 호출
  ├─ 구조화 결과 검증
  └─ Supabase INSERT
  ↓ JSON Response
Browser Result UI
```

## 2. 권장 프로젝트 구조
```text
/
├─ AGENTS.md
├─ PRD.md
├─ index.html
├─ styles.css
├─ app.js
├─ package.json
├─ vercel.json            # 꼭 필요한 경우에만 사용
├─ api/
│  └─ analyze.js
├─ lib/
│  ├─ openai.js
│  └─ supabase.js
└─ docs/
   ├─ 01_ARCHITECTURE.md
   ├─ 02_FRONTEND_UI.md
   ├─ 03_BACKEND_API.md
   ├─ 04_AI_SENTIMENT.md
   ├─ 05_DATABASE_SUPABASE.md
   └─ 06_DEPLOYMENT_TESTING.md
```

## 3. 각 파일의 책임
- `index.html`: 페이지의 의미 구조와 UI 요소
- `styles.css`: 레퍼런스 기반 디자인 및 반응형 스타일
- `app.js`: 입력 검증, API 호출, 로딩/결과/오류 렌더링
- `api/analyze.js`: HTTP 요청 검증과 전체 서버 처리 흐름
- `lib/openai.js`: OpenAI 클라이언트와 감성 분석 함수
- `lib/supabase.js`: Supabase 클라이언트와 INSERT 함수

하나의 파일이 다른 계층의 책임까지 가져가지 않도록 한다.

## 4. 의존성
`package.json`의 런타임 의존성은 최소한 아래 2개다.

```text
openai
@supabase/supabase-js
```

추가 패키지는 기존 기술만으로 해결할 수 없는 이유가 있을 때만 도입한다.

## 5. 상태 흐름
프론트엔드 화면 상태는 아래 4개만 관리한다.

```text
idle → loading → success
             ↘ error
```

- `idle`: 초기 상태
- `loading`: 요청 중, 버튼 disabled
- `success`: 최신 분석 결과 표시
- `error`: 최신 오류 메시지 표시

`loading` 중 두 번째 요청을 보내지 않는다.

## 6. 서버 처리 순서
반드시 순서를 유지한다.

1. HTTP method 검사
2. body 파싱
3. `text` 타입 검사
4. `trim()` 적용
5. 길이 1~2,000 검사
6. OpenAI 호출
7. OpenAI 반환 구조 검증
8. Supabase INSERT
9. 분석 ID 포함 성공 응답

7번까지 성공했더라도 8번이 실패하면 요청은 실패다.

## 7. 제약조건
- 세션/인증 없음
- 분석 결과 조회 API 없음
- 브라우저에서 Supabase 직접 쓰기 없음
- 브라우저에서 OpenAI 직접 호출 없음
- Serverless 환경이므로 서버 메모리에 영구 상태 저장 금지
- 요청 간 공유되는 전역 mutable state 사용 금지

## 8. 아키텍처 완료 기준
- 프론트엔드에서 외부 비밀키를 읽지 않는다.
- `/api/analyze` 하나만으로 분석 플로우가 완결된다.
- OpenAI와 Supabase 관련 코드가 각각 `lib/`로 분리된다.
- 서버 재시작/콜드스타트와 관계없이 기능이 동일하게 동작한다.
