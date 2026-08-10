const { createClient } = require('@supabase/supabase-js');
const OpenAI = require('openai');

// OpenAI 인스턴스 (환경변수 사용)
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Supabase 클라이언트 (환경변수 사용)
const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;

const supabase = (supabaseUrl && supabaseKey) 
  ? createClient(supabaseUrl, supabaseKey) 
  : null;

module.exports = async function handler(req, res) {
  // HTTP 메서드 검증 (POST만 허용)
  if (req.method !== 'POST') {
    return res.status(405).json({
      success: false,
      error: {
        code: 'METHOD_NOT_ALLOWED',
        message: '지원하지 않는 요청 방식입니다.',
      },
    });
  }

  try {
    const { text } = req.body || {};

    // 1. 입력 유효성 검사 (최소 1자, 최대 2,000자)
    const trimmedText = typeof text === 'string' ? text.trim() : '';
    if (!trimmedText || trimmedText.length < 1 || trimmedText.length > 2000) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_INPUT',
          message: '분석할 텍스트를 1~2,000자로 입력해주세요.',
        },
      });
    }

    // API 키 확인
    if (!process.env.OPENAI_API_KEY) {
      // API 키 미설정시 개발/테스트용 지능형 구조 반환 예시 fallback
      const mockResult = generateMockAnalysis(trimmedText);
      return res.status(200).json({
        success: true,
        data: {
          ...mockResult,
          analysisId: 'test-demo-uuid',
        },
      });
    }

    // 2. OpenAI API 감성 분석 호출
    const systemPrompt = `당신은 텍스트의 감성을 정밀하게 분석하는 AI 전문 분석가입니다.
제시된 한국어/영문 텍스트의 감성을 분석하여 반드시 아래 JSON 형식을 지켜 답변하세요.

응답 제약사항:
- sentiment: "positive", "negative", "neutral" 중 하나
- confidence: 0에서 100 사이의 정수 (신뢰도 %)
- reason: 분석 이유를 설명하는 한국어 1~2문장 (최대 200자 이하)

반드시 유효한 JSON 형식으로만 응답해야 합니다.`;

    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: trimmedText },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.2,
    });

    const aiContent = completion.choices[0]?.message?.content;
    let parsedResult;

    try {
      parsedResult = JSON.parse(aiContent);
    } catch (e) {
      return res.status(502).json({
        success: false,
        error: {
          code: 'AI_ERROR',
          message: 'AI 응답 파싱 중 오류가 발생했습니다.',
        },
      });
    }

    const { sentiment, confidence, reason } = parsedResult;
    let analysisId = null;

    // 3. Supabase DB 저장 (설정되어 있는 경우)
    if (supabase) {
      try {
        const { data: dbData, error: dbError } = await supabase
          .from('sentiment_analyses')
          .insert([
            {
              input_text: trimmedText,
              sentiment: sentiment,
              confidence: confidence,
              reason: reason,
            },
          ])
          .select('id')
          .single();

        if (!dbError && dbData) {
          analysisId = dbData.id;
        }
      } catch (dbErr) {
        console.error('Supabase DB 저장은 건너뜁니다:', dbErr.message);
      }
    }

    // 4. 성공 응답 반환
    return res.status(200).json({
      success: true,
      data: {
        sentiment: sentiment || 'neutral',
        confidence: typeof confidence === 'number' ? confidence : 80,
        reason: reason || '전반적인 문장의 어조와 사용된 단어를 바탕으로 감성을 분석했습니다.',
        analysisId: analysisId || 'temp-id',
      },
    });
  } catch (error) {
    console.error('서버 에러 발생:', error);
    return res.status(500).json({
      success: false,
      error: {
        code: 'SERVER_ERROR',
        message: '서버 오류가 발생했습니다. 잠시 후 다시 시도해주세요.',
      },
    });
  }
};

// 키 미설정시 데모용 보조 테스트 기능
function generateMockAnalysis(text) {
  const isPositive = /좋아|최고|감사|행복|맛있|우수|만족|추천/i.test(text);
  const isNegative = /실망|별로|최악|짜증|화가|나쁨|불편|아쉽/i.test(text);

  if (isPositive) {
    return {
      sentiment: 'positive',
      confidence: 95,
      reason: '긍정적인 느낌을 주는 표현과 단어들이 명확하게 나타나 있어 긍정 감성으로 분석되었습니다.',
    };
  } else if (isNegative) {
    return {
      sentiment: 'negative',
      confidence: 90,
      reason: '부정적이거나 아쉬움을 나타내는 단어 및 표현이 사용되어 부정 감성으로 분석되었습니다.',
    };
  } else {
    return {
      sentiment: 'neutral',
      confidence: 85,
      reason: '특정 감정에 치우치지 않은 객관적이거나 중립적인 내용으로 분석되었습니다.',
    };
  }
}
