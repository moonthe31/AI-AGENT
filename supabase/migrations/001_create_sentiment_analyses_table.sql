-- ==============================================================================
-- 001_create_sentiment_analyses_table.sql
-- 목적: 감성 분석 결과를 저장하기 위한 Supabase PostgreSQL 테이블 생성 및 보안 정책(RLS) 설정
-- ==============================================================================

-- 1. sentiment_analyses 테이블 생성
CREATE TABLE IF NOT EXISTS public.sentiment_analyses (
  -- id: 각 분석 결과의 고유 식별자 (UUID 자동 생성)
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- input_text: 사용자가 분석을 요청한 원본 문장 (공백 제거 후 1~2,000자 제한)
  input_text TEXT NOT NULL,
  
  -- sentiment: 감성 분석 결과 ('positive', 'negative', 'neutral' 중 하나만 허용)
  sentiment TEXT NOT NULL CHECK (sentiment IN ('positive', 'negative', 'neutral')),
  
  -- confidence: 신뢰도 점수 (0 ~ 100 사이의 정수)
  confidence SMALLINT NOT NULL CHECK (confidence BETWEEN 0 AND 100),
  
  -- reason: 감성 분석 판단 이유 (1 ~ 200자 제한)
  reason TEXT NOT NULL CHECK (char_length(reason) BETWEEN 1 AND 200),
  
  -- created_at: 데이터 생성 시각 (기본값: 현재 시간)
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  
  -- input_text_length: 입력 텍스트 길이 제약 조건 (앞뒤 공백 제거 후 1자 이상 2000자 이하)
  CONSTRAINT input_text_length CHECK (char_length(btrim(input_text)) BETWEEN 1 AND 2000)
);

-- 2. RLS (Row Level Security; 행 수준 보안) 활성화
-- 외부 브라우저(클라이언트)에서 데이터베이스에 직접 접근하거나 조회/생성하는 것을 방지합니다.
ALTER TABLE public.sentiment_analyses ENABLE ROW LEVEL SECURITY;

-- 주의: public/anon 사용자를 위한 INSERT/SELECT policy(정책)는 별도로 작성하지 않습니다.
-- 백엔드(Vercel Serverless Function)에서만 SUPABASE_SERVICE_ROLE_KEY를 통해 데이터를 안전하게 저장합니다.
