# 06. Deployment & Testing

## 목적
로컬 개발부터 Vercel 프로덕션 배포까지의 완료·검증 기준을 정의한다.

## 1. 로컬 준비
필수:
- Node.js 설치
- npm 사용 가능
- OpenAI API Key
- Supabase 프로젝트
- Vercel 계정

## 2. 환경변수
로컬에서는 `.env.local` 또는 프로젝트가 사용하는 로컬 환경변수 방식에 아래 값을 둔다.

```text
OPENAI_API_KEY=...
OPENAI_MODEL=gpt-5-mini
SUPABASE_URL=...
SUPABASE_SERVICE_ROLE_KEY=...
```

실제 값을 문서, Git, 스크린샷에 넣지 않는다.

## 3. Git 제외
`.gitignore`에 최소 다음을 포함한다.

```text
node_modules/
.env
.env.*
.vercel/
```

단, 팀에서 의도적으로 공유하는 `.env.example`은 예외로 둘 수 있으며 실제 키는 넣지 않는다.

## 4. Vercel 설정
프로젝트를 Vercel에 연결한 뒤 Production 환경변수에 다음 4개를 등록한다.

- `OPENAI_API_KEY`
- `OPENAI_MODEL`
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`

환경변수 변경 후에는 새 배포가 필요한지 Vercel 프로젝트 상태를 확인하고 Production 배포에 반영한다.

## 5. 배포 후 Smoke Test
Production URL에서 아래 순서로 검증한다.

1. 페이지 로드
2. Header/Hero/Analyzer 노출
3. 긍정 샘플 분석
4. 결과 라벨/신뢰도/이유 확인
5. Supabase에 1행 생성 확인
6. 부정 샘플 분석
7. 중립 샘플 분석
8. 빈 입력 차단
9. 2,001자 차단
10. 모바일 viewport 확인

## 6. 기능 테스트 케이스
| ID | 입력/조건 | 기대 결과 |
|---|---|---|
| T01 | 긍정 문장 | HTTP 200, sentiment=positive |
| T02 | 부정 문장 | HTTP 200, sentiment=negative |
| T03 | 사실 전달 문장 | HTTP 200, sentiment=neutral |
| T04 | 빈 문자열 | HTTP 400 |
| T05 | 공백만 | HTTP 400 |
| T06 | 1자 | 요청 허용 |
| T07 | 2,000자 | 요청 허용 |
| T08 | 2,001자 | HTTP 400 |
| T09 | GET /api/analyze | HTTP 405 |
| T10 | OpenAI key 제거 | AI/Server 오류 UI, 가짜 결과 없음 |
| T11 | Supabase key 오류 | DB 오류 UI, 성공 응답 없음 |
| T12 | 분석 버튼 연타 | 요청 중 추가 전송 차단 |

## 7. 데이터 검증
성공 요청 직후 Supabase Table Editor에서 확인:
- `input_text`가 요청 텍스트와 일치
- sentiment가 결과와 일치
- confidence가 결과와 일치
- reason이 결과와 일치
- `id` 존재
- `created_at` 존재

## 8. 보안 검증
브라우저 DevTools에서 확인:
- HTML/JS 소스에 `OPENAI_API_KEY` 값이 없음
- HTML/JS 소스에 `SUPABASE_SERVICE_ROLE_KEY` 값이 없음
- Network 요청이 브라우저 → `/api/analyze` 구조임
- 브라우저 → OpenAI 직접 요청이 없음

## 9. UI 검증
Viewport:
- 360 x 800
- 768 x 1024
- 1440 x 900

각 크기에서 확인:
- 가로 스크롤 없음
- CTA 잘림 없음
- textarea 사용 가능
- 결과 카드가 화면 밖으로 넘어가지 않음
- 긴 reason이 줄바꿈됨
- 로딩 중 레이아웃이 심하게 흔들리지 않음

## 10. 완료 판정
다음 조건에서만 "배포 완료"로 판정한다.

- `PRD.md`의 Definition of Done 전체 충족
- T01~T12 테스트 통과
- Production URL에서 실제 OpenAI + 실제 Supabase를 사용한 end-to-end 요청 1회 이상 성공
- 키 노출 없음
- 치명적 브라우저 콘솔 오류 없음

## 11. 실패 시 디버깅 순서
```text
1. Browser Network 탭
2. /api/analyze HTTP status와 JSON 확인
3. Vercel Function Logs 확인
4. 환경변수 존재 여부 확인
5. OpenAI API 호출 오류 확인
6. Supabase INSERT 오류 확인
7. DB constraint/RLS 확인
```

무작정 코드를 여러 파일 동시에 변경하지 말고 실패 지점을 먼저 특정한다.
