document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('sentiment-form');
  const textInput = document.getElementById('text-input');
  const currentLength = document.getElementById('current-length');
  const submitBtn = document.getElementById('submit-btn');
  const errorBox = document.getElementById('error-box');
  const errorMessage = document.getElementById('error-message');
  const resultBox = document.getElementById('result-box');
  const sentimentBadge = document.getElementById('sentiment-badge');
  const confidenceValue = document.getElementById('confidence-value');
  const confidenceBar = document.getElementById('confidence-bar');
  const reasonText = document.getElementById('reason-text');

  // 글자 수 실시간 표시
  textInput.addEventListener('input', () => {
    const length = textInput.value.length;
    currentLength.textContent = length.toLocaleString();
  });

  // 폼 제출 이벤트
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const text = textInput.value.trim();

    // 입력 유효성 검사 (1 ~ 2000자)
    if (!text || text.length === 0) {
      showError('분석할 텍스트를 입력해주세요.');
      return;
    }
    if (text.length > 2000) {
      showError('텍스트는 최대 2,000자까지 입력 가능합니다.');
      return;
    }

    hideError();
    setLoading(true);

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ text }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error?.message || '분석 중 오류가 발생했습니다.');
      }

      displayResult(result.data);
    } catch (err) {
      showError(err.message || '서버 연결 중 문제가 발생했습니다. 잠시 후 다시 시도해 주세요.');
    } finally {
      setLoading(false);
    }
  });

  function setLoading(isLoading) {
    if (isLoading) {
      submitBtn.disabled = true;
      submitBtn.querySelector('.btn-text').textContent = '분석 진행 중...';
    } else {
      submitBtn.disabled = false;
      submitBtn.querySelector('.btn-text').textContent = '감성 분석 시작하기';
    }
  }

  function showError(msg) {
    errorMessage.textContent = msg;
    errorBox.classList.remove('hidden');
    resultBox.classList.add('hidden');
  }

  function hideError() {
    errorBox.classList.add('hidden');
  }

  function displayResult(data) {
    const { sentiment, confidence, reason } = data;

    // 감성 영문 -> 한글 변환
    let sentimentText = '중립';
    let sentimentClass = 'neutral';

    if (sentiment === 'positive') {
      sentimentText = '긍정적 (Positive)';
      sentimentClass = 'positive';
    } else if (sentiment === 'negative') {
      sentimentText = '부정적 (Negative)';
      sentimentClass = 'negative';
    } else {
      sentimentText = '중립적 (Neutral)';
      sentimentClass = 'neutral';
    }

    // 배지 설정
    sentimentBadge.textContent = sentimentText;
    sentimentBadge.className = `result-badge ${sentimentClass}`;

    // 신뢰도 설정
    confidenceValue.textContent = `${confidence}%`;
    confidenceBar.style.width = `${confidence}%`;
    confidenceBar.className = `confidence-bar ${sentimentClass}`;

    // 이유 문장 설정
    reasonText.textContent = reason;

    // 결과 창 표시
    resultBox.classList.remove('hidden');
    resultBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
});
