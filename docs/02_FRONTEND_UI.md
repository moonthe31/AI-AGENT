# 02. Front-End & UI Specification

## 목적
첨부 UI 레퍼런스를 참고해 HTML/CSS/Vanilla JS로 구현할 화면을 구체적으로 고정한다.

## 1. 디자인 방향
레퍼런스에서 참고할 요소:
- 흰색 상단 내비게이션
- 매우 단순한 흑백 버튼
- 화면을 크게 차지하는 Hero
- 어두운 청록/네이비 영상·이미지 같은 배경
- 큰 흰색 타이포그래피
- 군더더기 없는 기업형 AI 제품 분위기

복제하지 않을 요소:
- Scale 로고 및 상호
- 레퍼런스의 원문 카피
- 레퍼런스 이미지/영상 자산
- 동일한 브랜드 아이콘

## 2. 페이지 구조
```html
<body>
  <header>...</header>
  <main>
    <section id="analyzer" class="hero">
      <div class="hero-overlay"></div>
      <div class="hero-content">
        <div class="hero-copy">...</div>
        <div class="analyzer-card">...</div>
      </div>
    </section>
    <section id="how-it-works">...</section>
  </main>
</body>
```

## 3. Header
### Desktop
- 높이: 74px 기준
- 배경: `#FFFFFF`
- 텍스트: `#0A0A0A`
- 좌우 padding: 24px 이상
- 로고: 텍스트 기반 고유명
- 메뉴 간격: 28~36px
- CTA: 검정 배경 + 흰 글자, radius 약 8px

### Mobile
- 메뉴 링크는 숨겨도 된다.
- 좌측 로고 + 우측 `Analyze` CTA만 유지한다.
- 별도 햄버거 메뉴는 MVP에서 만들지 않는다.

## 4. Hero
### 높이
- Desktop: `min-height: calc(100vh - 74px)`
- Mobile: 콘텐츠가 잘리지 않도록 `min-height` 중심으로 구현하고 고정 높이는 피한다.

### 배경
외부 유료 자산 없이 구현하는 기본안:
- CSS radial/linear gradient 2~3개 조합
- 어두운 네이비 기본색
- 약한 blur 원형 그래픽
- 위에 반투명 오버레이

예시 팔레트:
```text
#07181D
#0A252B
#163840
#FFFFFF
#0A0A0A
#D9DFE1
```

정확한 색상은 구현 시 위 범위 안에서 조절할 수 있지만, 전체 톤은 바꾸지 않는다.

## 5. Hero Copy
- `h1`은 큰 흰색 글씨
- 문구: `Understand the feeling behind every sentence.`
- 보조문구: `Analyze text for sentiment, confidence, and the reasoning behind the result.`
- 제품이 실제로 제공하지 않는 기능을 카피에 넣지 않는다.

권장 크기:
- Desktop h1: `clamp(48px, 6vw, 84px)`
- Mobile h1: 최소 42px보다 작아도 무방하나 34px 이상 권장

## 6. Analyzer Card
필수 DOM 요소:
```text
label
textarea#sentiment-input
character counter
button#analyze-button
status/loading region
result panel
error panel
```

Textarea:
- placeholder: `분석할 문장을 입력하세요...`
- `maxlength="2000"`
- 최소 높이 150px
- resize는 vertical 허용

Button:
- 기본: `Analyze Sentiment`
- 요청 중: `Analyzing...`
- 요청 중 disabled

## 7. Result Panel
초기에는 숨긴다.

표시 순서:
```text
[긍정]
Confidence 92%
[progress bar]
Why this result?
분석 이유 문장
```

감성별 화면 텍스트:
```js
{
  positive: "긍정",
  negative: "부정",
  neutral: "중립"
}
```

## 8. Error Panel
- 결과 패널과 동시에 보이지 않는다.
- `role="alert"` 사용
- 서버에서 받은 `error.message`을 표시한다.
- 네트워크 자체 실패 시 프론트 고정 문구:
  `서버에 연결할 수 없습니다. 네트워크 상태를 확인한 뒤 다시 시도해주세요.`

## 9. 프론트 입력 검증
API 호출 전에 아래를 검사한다.

```text
trimmed length === 0 → 요청하지 않음
trimmed length > 2000 → 요청하지 않음
```

단, 보안을 위해 같은 검증을 백엔드에서도 반드시 반복한다.

## 10. JS 이벤트 흐름
```text
DOMContentLoaded
  → counter 0/2000

input
  → counter 업데이트
  → 이전 입력 오류 제거 가능

submit/click
  → validate
  → clear old result/error
  → loading=true
  → fetch('/api/analyze', POST)
  → success: renderResult()
  → failure: renderError()
  → finally: loading=false
```

## 11. 반응형 검증 기준
### 360px
- 가로 스크롤 없음
- Header CTA가 화면 밖으로 나가지 않음
- h1이 잘리지 않음
- 카드 폭이 viewport 안에 들어옴

### 768px
- copy와 card를 한 열 또는 균형 잡힌 레이아웃으로 표시

### 1440px
- Hero 콘텐츠 최대폭을 설정해 지나치게 벌어지지 않음
- copy와 analyzer card를 2열로 배치 가능

## 12. UI 완료 기준
- 첨부 이미지와 비슷하게 "white nav + dark immersive hero + large type + strong CTA"가 즉시 인식된다.
- 동시에 원본 브랜드를 복제한 것으로 보이지 않는다.
- 분석 입력과 결과 기능이 Hero 안에서 완결된다.
