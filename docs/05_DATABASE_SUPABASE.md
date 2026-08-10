# 05. Supabase Database Specification

## 목적
감성 분석 성공 결과를 저장하는 최소 데이터 구조와 보안 방식을 정의한다.

## 1. 테이블
테이블명:
```text
sentiment_analyses
```

## 2. 생성 SQL
Supabase SQL Editor에서 아래 SQL을 실행한다.

```sql
create table if not exists public.sentiment_analyses (
  id uuid primary key default gen_random_uuid(),
  input_text text not null,
  sentiment text not null check (sentiment in ('positive', 'negative', 'neutral')),
  confidence smallint not null check (confidence between 0 and 100),
  reason text not null check (char_length(reason) between 1 and 200),
  created_at timestamptz not null default now(),
  constraint input_text_length check (char_length(btrim(input_text)) between 1 and 2000)
);
```

## 3. RLS
MVP에서는 브라우저가 Supabase에 직접 접근하지 않는다.

```sql
alter table public.sentiment_analyses enable row level security;
```

Public/anon 사용자를 위한 INSERT/SELECT policy를 만들지 않는다.
백엔드는 서버에서 `SUPABASE_SERVICE_ROLE_KEY`를 사용한다.

주의: Service Role Key는 RLS를 우회할 수 있는 강한 권한을 가지므로 프론트엔드에 절대 노출하지 않는다.

## 4. INSERT 데이터
백엔드에서 저장할 객체:

```json
{
  "input_text": "오늘 서비스가 정말 좋았어요.",
  "sentiment": "positive",
  "confidence": 93,
  "reason": "서비스에 대해 직접적으로 긍정적인 평가를 표현하고 있기 때문입니다."
}
```

`id`, `created_at`은 데이터베이스 기본값으로 생성한다.

## 5. INSERT 반환값
성공 후 최소 `id`를 반환받아 API의 `analysisId`로 사용한다.

의도:
```text
insert row → select id → API response
```

## 6. 저장 정책
- 성공한 분석만 저장한다.
- 실패한 OpenAI 요청은 저장하지 않는다.
- 별도 에러 로그 테이블은 MVP에 만들지 않는다.
- 사용자의 IP, 브라우저 정보, 이메일은 저장하지 않는다.

## 7. 개인정보 관련 제품 제약
사용자가 자유롭게 텍스트를 입력하기 때문에 개인정보가 포함될 가능성이 있다. MVP UI에는 간단한 안내를 둘 수 있다.

권장 문구:
`민감한 개인정보나 비밀정보는 입력하지 마세요.`

이 문구는 기능 요구사항을 변경하지 않으며, 사용자 입력 위험을 줄이기 위한 안내다.

## 8. 데이터 무결성
검증을 3단계로 겹쳐 적용한다.

1. Front-End: UX용
2. Back-End: 실제 API 보안/계약용
3. Database CHECK constraints: 최종 데이터 무결성용

## 9. Supabase 완료 기준
- [ ] 테이블이 생성됨
- [ ] RLS가 활성화됨
- [ ] anon INSERT policy가 없음
- [ ] 서버 키로 INSERT 성공
- [ ] 잘못된 sentiment 직접 INSERT 시 DB가 거부
- [ ] confidence 101 INSERT 시 DB가 거부
- [ ] 성공 요청마다 1행만 생성
