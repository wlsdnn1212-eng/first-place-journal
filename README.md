# 1위의 자리 — AI가 뽑은 1위는, 얼마나 오래 그 자리에 있나

**GenRank.com 개발·영상 공모전 2027 · 개발 트랙 출품작** (참가 번호 1093 · 공개 이름 OK AI Lab)

배포 주소: **https://wlsdnn1212-eng.github.io/first-place-journal/**
시연 영상(34초): **https://wlsdnn1212-eng.github.io/first-place-journal/demo/first-place-demo.mp4**

## 무엇을 만들었나

GenRank.com은 6개 AI 서비스(ChatGPT, 네이버 AI 브리핑, 네이버 AI탭, Claude, Gemini, 구글 AI 개요)에
매주 7,051개 질문을 묻고 281개 넘는 카테고리의 순위를 매깁니다.
그런데 대부분은 **이번 주 순위표**만 봅니다. "이 1위, 언제부터 1위였지? 다음 주에 바뀔 자리인가?"

**1위의 자리**는 GenRank.com 공개 API v2의 카테고리별 **주간 에디션 기록**(`/categories/{key}/history`)만 모아
**순위표의 맨 윗줄, '1위의 수명'**을 읽는 작은 관측 노트입니다.

- 281개 자리(카테고리) · 방법론 v7 에디션 4개(2026-12-06 ~ 12-27) 기준
- **128번 주인이 바뀌었고, 194곳(69%)은 4주 내내 1위가 그대로**
- 카테고리를 고르면: 이 자리의 주인(1위)과 **재위 기간**, 문을 두드리는 2위와 **점수 차(역전 임박 표시)**,
  4개 에디션 타임라인, **주인이 바뀐 순간** 목록
- **이번 주(12/27) 새 주인 41곳**, **주인이 가장 자주 바뀐 자리**, **1·2위 차이 3% 안쪽**, **4주 내내 안 바뀐 194곳**
- 카드마다 그 데이터가 나온 **GenRank.com 카테고리 페이지로 링크**, 출처 표기

## 누가 쓰나

- 마케터·소상공인: 내 카테고리 1위가 몇 주째 굳건한지, 도전자가 얼마나 붙었는지(0.1% 차면 역전 임박)
- 기자·애널리스트: "이번 주 AI가 갈아치운 1위" 목록을 그대로 취재 소재로
- 그냥 궁금한 사람: "AI가 뽑은 커피 1위는 스타벅스, 4주째. 모모스커피와 0.1점 차."

## GenRank.com API를 어떻게 썼나

모든 데이터는 GenRank.com 공개 API v2에서 API 키(Bearer)로 받았습니다. 브라우저에는 키를 넣지 않았습니다.

**API 호출 코드는 저장소 최상단 `genrank_api.py`**에 있습니다 (`genrank_get('/categories')`, `genrank_get('/categories/{key}/history')` → `data/raw/h_{key}.json`). 이어서 `build_data.py`가 `data/journal.json`을, `build_pages.py`가 281개 정적 페이지를 만듭니다. (`tools/`에도 같은 스크립트가 있습니다.)

| 호출 | 용도 |
|---|---|
| `GET /api/v2/categories?language=ko` | 카테고리 트리·이름·질문/브랜드 수 |
| `GET /api/v2/categories/{key}/history?language=ko&weeks=26&top=10` | 주간 에디션별 1위·2위(점수 포함) 이력 → 재위 기간·교체·차이 계산 |

- 빌드 시점에 `tools/fetch_history.py`로 281개 카테고리 이력을 받아 `data/raw/`에 저장하고,
  `tools/build_data.py`가 `data/journal.json`으로 집계합니다. 사이트는 이 정적 JSON만 읽습니다(키 노출 없음).
- **기간을 v7 에디션으로 한정한 이유**: GenRank.com은 방법론 판이 바뀌면(v4 → v7, 2026-12-06) 에디션을 이어 비교하지 않습니다.
  그래서 재위 기간·교체는 v7.0~v7.3 네 에디션 안에서만 셌습니다.
- 점수는 카테고리 안에서만 비교 가능한 값이라 절대값 대신 1위 대비 차이(%, 점수차)로 씁니다.

## 파일 구조와 다시 만드는 법

```
index.html, style.css, app.js      정적 사이트(의존성 없음, GitHub Pages)
og.png                             공유 그림(1200×630)
c/{key}/index.html                 카테고리마다 따로 열리는 정적 페이지 281장 (검색·AI 검색용, sitemap.xml 포함)
data/categories.json               GET /categories?language=ko 응답 (2026-12-30)
data/raw/h_{key}.json              GET /categories/{key}/history?language=ko&weeks=26&top=10 응답 281개
data/journal.json                  build_data.py가 만든 집계(사이트와 정적 페이지가 읽음)
genrank_api.py                     [최상단] GenRank.com API v2 호출: /categories, /categories/{key}/history → data/
build_data.py                      재위·교체·점수차 계산 → data/journal.json
build_pages.py                     c/{key}/index.html 281장 + sitemap.xml + robots.txt
tools/                             위 세 스크립트의 사본 (같은 내용)
tools/weekly-update.yml.example   GitHub Actions 주간 갱신 워크플로 템플릿 (저장소 연결 권한 제약으로 .github에 두지 않음)
```

다시 만들기:

```bash
export GENRANK_API_KEY=grk_...      # https://www.genrank.com/api-key 발급 키. 저장소·화면에 넣지 않습니다.
python tools/fetch_history.py       # 처음: categories.json + 281개 history 수집 (분당 30건 한도라 약 10분)
python tools/fetch_history.py --update   # 다음 주: 같은 파일을 새 에디션으로 덮어씀
python tools/build_data.py && python tools/build_pages.py
```

자동 갱신: `tools/weekly-update.yml.example`을 저장소의 `.github/workflows/weekly-update.yml`로 옮기고
Settings → Secrets → Actions에 `GENRANK_API_KEY`를 넣으면, 일요일 밤 22:00 UTC(월 07:00 KST)마다 같은 세 스크립트를 돌려
바뀐 기록을 커밋합니다. (제출 토큰에 workflows 권한이 없어 워크플로 파일만 템플릿으로 두었습니다.)

## 화면의 다음 행동

- 카드의 **"다음 에디션(1/3) 때 이 자리 다시 보기 → 캘린더"**: Google 캘린더에 그 카테고리 링크를 담은 1월 3일 09:00 KST 일정을 만듭니다.
- **"이 자리 공유하기"**: 링크와 한 줄 소개("커피 자리의 주인은 스타벅스, 4주째 1위. 도전자 모모스커피와 0.1점 차.")를 공유합니다.
- 카드마다 **GenRank.com 원문 카테고리 페이지**와 **카테고리별 정적 페이지**(`/c/{key}/`)로 이어집니다.
- 데이터 로딩 중·실패 시 안내 문구를 보여 주고, 검색 결과가 없으면 그 자리 이름이 없다고 알려 줍니다.

## 출처

데이터: GenRank.com (한국어 지수, 최신 에디션 2026-12-27 · 방법론 v7.3) · https://www.genrank.com/ko-kr
