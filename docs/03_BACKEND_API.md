# 03. Back-End API Specification

## 목적
`POST /api/analyze`의 동작을 추측 없이 구현할 수 있도록 요청, 응답, 검증, 오류 정책을 고정한다.

## 1. Runtime
- Node.js
- Vercel Serverless Function
- 파일: `api/analyze.js`

Express 서버를 별도로 띄우지 않는다.

## 2. Endpoint
```text
POST /api/analyze
Content-Type: application/json
```

## 3. Request Body
```json
{
  "text": "오늘 서비스가 정말 좋았어요."
}
```

허용되는 top-level 필드는 `text` 하나만 사용한다. 추가 필드가 들어와도 MVP에서는 무시할 수 있으나 서버 로직에 영향을 주면 안 된다.

## 4. 입력 검증
순서:
1. `req.method === 'POST'` 검사
2. body가 object인지 검사
3. `typeof body.text === 'string'` 검사
4. `const text = body.text.trim()`
5. 길이 1~2,000 검사

문자 수 기준은 JavaScript의 `text.length`를 MVP 기준으로 사용한다.

## 5. 성공 응답
HTTP 200

```json
{
  "success": true,
  "data": {
    "sentiment": "neutral",
    "confidence": 83,
    "reason": "감정 평가보다 일정에 대한 사실 정보가 중심이기 때문입니다.",
    "analysisId": "uuid"
  }
}
```

## 6. 실패 응답
### 400 INVALID_INPUT
```json
{
  "success": false,
  "error": {
    "code": "INVALID_INPUT",
    "message": "분석할 텍스트를 1~2,000자로 입력해주세요."
  }
}
```

### 405 METHOD_NOT_ALLOWED
응답 헤더에 `Allow: POST`를 설정한다.

### 502 AI_ERROR
OpenAI 요청 실패, 거절, 예상 구조 미반환을 하나의 사용자용 오류로 처리한다.

### 500 DB_ERROR
OpenAI 성공 후 Supabase INSERT 실패.

### 500 SERVER_ERROR
위 범주로 분류되지 않는 예외.

## 7. 오류 처리 원칙
- 서버 로그에는 디버깅에 필요한 오류를 기록할 수 있다.
- 브라우저 응답에는 스택 트레이스를 보내지 않는다.
- OpenAI 원문 오류를 그대로 사용자에게 노출하지 않는다.
- DB 오류 상세도 사용자에게 노출하지 않는다.

## 8. CORS
프론트와 API가 동일 Vercel 프로젝트/도메인에서 제공되는 구조가 기본이다. 따라서 별도의 광범위한 `Access-Control-Allow-Origin: *` 설정을 추가하지 않는다.

## 9. 데이터 저장 시점
아래 순서가 고정이다.

```text
OpenAI success
→ validate AI data
→ Supabase insert
→ obtain inserted id
→ return 200
```

DB 저장 실패 시 `analysisId` 없이 500 `DB_ERROR`를 반환한다.

## 10. 서버 측 결과 검증
OpenAI Structured Outputs를 사용하더라도 아래를 코드에서 검증한다.

```text
sentiment ∈ positive, negative, neutral
confidence: integer, 0 <= x <= 100
reason: non-empty string, <= 200 chars
```

검증 실패는 `AI_ERROR`로 처리한다.

## 11. 환경변수 누락
필수 환경변수:
- `OPENAI_API_KEY`
- `OPENAI_MODEL`
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`

누락 시 서버 시작/요청 단계에서 명확하게 실패시킨다. 클라이언트에는 `SERVER_ERROR`만 반환한다.

## 12. API 검증 체크리스트
- [ ] GET 요청 → 405
- [ ] body 없음 → 400
- [ ] text가 number → 400
- [ ] 공백만 → 400
- [ ] 2,001자 → 400
- [ ] 정상 입력 → 200
- [ ] OpenAI 실패 → 502
- [ ] Supabase 실패 → 500
- [ ] 모든 응답 Content-Type은 JSON
