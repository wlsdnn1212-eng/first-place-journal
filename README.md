# 1위의 자리 — 내 브랜드 레이더 · 1:1 맞대결 · 이번 주 자리 교체 통신

**GenRank.com 개발·영상 공모전 2027 · 개발 트랙 출품작** (참가 번호 1093 · 공개 이름 **OK AI Lab**)

[![weekly-update](https://github.com/wlsdnn1212-eng/first-place-journal/actions/workflows/weekly-update.yml/badge.svg)](https://github.com/wlsdnn1212-eng/first-place-journal/actions/workflows/weekly-update.yml)

- 배포: **https://wlsdnn1212-eng.github.io/first-place-journal/**
- RSS 피드: **https://wlsdnn1212-eng.github.io/first-place-journal/feed.xml**
- 캘린더 체크인(.ics): **https://wlsdnn1212-eng.github.io/first-place-journal/edition-checkin.ics**
- 소스: https://github.com/wlsdnn1212-eng/first-place-journal
- 시연 영상(34초, v3 때 제작 — 화면은 이전 버전): https://wlsdnn1212-eng.github.io/first-place-journal/demo/first-place-demo.mp4

## 무엇을 만들었나

GenRank.com은 6개 AI 서비스에 매주 7,051개 질문을 묻고 281개 자리의 주간 순위를 매깁니다.
**1위의 자리 v4**는 그 순위표를 그대로 옮겨 적는 화면이 아니라, **“내 브랜드가 이 자리를 지키고 있나, 누가 언제 뒤집나”를 10초 안에 확인하는 에디토리얼 도구**입니다.

한 화면에 들어가는 네 가지 경험:

| | 경험 | 하는 일 |
|---|---|---|
| 01 | **내 브랜드 레이더** (Watchlist & Flip Alert) | 브랜드 이름을 검색해 **핀(Pin)**하면, 그 브랜드가 이번 주 상위 10위 안에 든 **모든 자리**에서 현재 순위 · 1위(또는 바로 앞 경쟁자)와의 점수 차(점·%) · 최근 4주 순위 변동(▲▼) · 4주 점수 스파크라인 · **역전 위험**(높음/아슬아슬/관찰, 역전 임박/추격권) · GenRank.com 원문 링크를 한 카드에 보여 줍니다. **3줄 요약 복사**로 주간 보고 문구를 바로 만듭니다. 핀 목록은 브라우저 localStorage에만 저장됩니다. |
| 02 | **1:1 맞대결** (Head-to-Head Duel) | 두 브랜드를 고르면 같은 자리에서의 점수 차를 **확대 막대**(두 점수 범위에 맞춘 눈금)와 4주 점수·순위 추이로 보여 줍니다. `?watch=스타벅스,모모스커피&duel=1` (또는 `?duel=스타벅스\|모모스커피`) **공유 링크**로 팀원에게 그대로 보낼 수 있습니다. |
| 03 | **이번 주 자리 교체 통신** | 281개 자리를 나열하는 대신, 이번 주 진짜 사건 **5꼭지**만 짧은 기사로 큐레이션합니다 — 최대 역전(삼다수 200.8→308.7), 한 끗 차(스타벅스 vs 모모스커피 0.1점), 첫 1위(오징어 게임 → 갯마을 차차차), 4주 독주(약손명가 70% 차), 세 번 갈린 자리(맥포머스↔마그네타일). 같은 내용이 **RSS(`feed.xml`)로도** 매주 올라옵니다. |
| 04 | **자리별 색인 · 281장 정적 페이지** | 자리 이름으로 찾으면 그 자리만 따로 적은 `/c/{key}/` 페이지가 열리고, 카드마다 **GenRank.com 원문 페이지**로 이어집니다. |

### 다시 찾을 이유 (재방문 장치)

- **지난 방문 대비 변경 내역**: 방문할 때마다 `localStorage`에 스냅샷(281개 자리 1위 + 핀한 브랜드의 자리별 순위)을 저장합니다. 다음 주 새 에디션이 올라오면 첫 화면의 **「지난 방문 이후」**가 “새 에디션 반영됨 — 1위가 바뀐 자리 N곳 · 핀한 브랜드의 순위 변동(2위→1위 등)”을 먼저 보여 줍니다.
- **RSS 피드** `feed.xml`: 이번 주 통신 5꼭지 + 새 주인 목록이 실제 RSS 2.0 항목으로 들어 있습니다.
- **반복 캘린더** `edition-checkin.ics`: 매주 일요일 09:00 KST “새 에디션 확인” 반복 일정(RRULE:FREQ=WEEKLY;BYDAY=SU).
- **다음 에디션 D-day**: 화면이 다음 에디션(2027-01-03)까지 남은 날을 계산해 보여 줍니다.
- **주간 보고용 3줄 요약**: 레이더 카드의 버튼 한 번으로 클립보드에 복사.

## v3 심사평 → v4에서 바꾼 것

v3(`64aee75`)는 6명 AI 심사위원 평균 **42.0/80 · 예선 통과**였고, 상위권과의 차이는 다섯 곳에서 났습니다. v4는 그 다섯 곳을 정면으로 고쳤습니다.

| v3 감점 | v4의 대응 (실제 구현) |
|---|---|
| **독창성 0/10** — “카테고리별 1위와 교체 기록을 보여 주는 순위 화면은 흔한 형식” | 순위표·KPI 박스 화면을 버리고 **① 개인화 브랜드 레이더 ② 1:1 맞대결 공유 카드 ③ 주간 교체 통신(기사 5꼭지 + RSS)** 세 가지 도구로 전면 재구성. 첫 화면의 주 동작이 “순위 읽기”가 아니라 “내 브랜드 핀하기”입니다. (`index.html` 01~04, `app.js` `renderWatchlist`·`renderDuel`·`renderDispatch`) |
| **사용자와 문제 4/10, 재방문 이유 0.5/5** — “한 주간 끝나고 다시 찾을 이유가 확인되지 않음” | 지난 방문 스냅샷 비교(`computeDiff`·`renderSince`), 실제 RSS(`feed.xml`), 반복 일정 `.ics`, 다음 에디션 D-day, 핀 목록 영구 보관. |
| **실패 안내 0/3** — “빈 결과·오류를 알리는 코드 미확인” | 아래 「안정성·오류 처리」 절에 함수 이름과 함께 정리. 오프라인/HTTP 오류/깨진 JSON/빈 데이터/검색 결과 없음/없는 브랜드/겹치는 자리 없는 맞대결/잘못된 공유 링크/없는 자리 주소/저장소 막힘/클립보드 막힘까지 각각 다른 한국어 상태 화면과 **다시 시도** 버튼이 있습니다. |
| **자동 갱신 1/2** — “워크플로 템플릿만 있고 실제 자동 갱신 증거 없음” | `.github/workflows/weekly-update.yml`이 저장소에 실제로 들어가 있고 **실제로 실행됐습니다**(아래 「자동 갱신」). 매 실행은 API 수신(키가 있을 때) → `build_data.py` → `build_pages.py` → `verify.py` → 변경분 커밋 순서로 돌고, 화면 상단에 **생성 시각·빌드 커밋·에디션·교체 수**(`data/meta.json`)를 표시합니다. |
| **디자인 3.3/10** — “숫자·표 격자 반복” | 숫자 KPI 상자 4칸과 카드 격자 목록을 제거. 신문 지면 톤(세리프 헤드라인 + Pretendard 본문, 먹색 + 주홍 1~2 포인트 컬러, 넉넉한 여백)으로 다시 만들고, 1:1 맞대결은 SVG 확대 막대와 스파크라인으로 시각화했습니다. |

## GenRank.com API를 어떻게 썼나

모든 숫자는 **GenRank.com 공개 API v2**(Bearer 키)로 받은 응답에서만 계산했습니다. 브라우저에는 키를 넣지 않았습니다.

**API 호출 코드는 저장소 최상단 `genrank_api.py`**에 있습니다.

| 호출 | 용도 | 저장 파일 |
|---|---|---|
| `GET /api/v2/categories?language=ko` | 카테고리 트리·이름·질문/브랜드 수 | `data/categories.json` |
| `GET /api/v2/categories/{key}/history?language=ko&weeks=26&top=10` | 주간 에디션별 순위·점수 이력 (281개 자리) | `data/raw/h_{key}.json` |

이어서 `build_data.py`가 `data/journal.json`(자리별 1위·2위 타임라인·교체·재위), `data/brands.json`(브랜드 레이더 색인 2,446개), `data/dispatch.json`(이번 주 통신 5꼭지)을, `build_pages.py`가 `/c/{key}/` 정적 페이지 281장·`sitemap.xml`·`robots.txt`·`feed.xml`·`edition-checkin.ics`·`data/meta.json`을 만듭니다. 사이트는 이 정적 JSON만 읽습니다.

- **기간을 방법론 v7 에디션으로 한정한 이유**: GenRank.com은 방법론 큰 판이 바뀌면(v4 → v7, 2026-12-06) 에디션을 이어 비교하지 않습니다. 그래서 재위·교체·추이는 v7.0~v7.3 네 에디션(2026-12-06 ~ 12-27) 안에서만 셉니다.
- 점수는 자리 안에서만 비교 가능한 값이라 절대값 대신 같은 자리 안에서의 차이(점·%)로 씁니다.
- **GenRank.com 원문 연결**: 레이더의 모든 자리 줄, 맞대결 카드, 통신 기사, 자리 카드, `/c/{key}/` 페이지마다 `https://www.genrank.com/ko-kr/c/{key}` 원문 링크가 있습니다.

## 안정성·오류 처리 (구현 위치)

**브라우저 (`app.js`)**

| 상황 | 하는 일 | 위치 |
|---|---|---|
| 네트워크 끊김 / HTTP 오류 / JSON 깨짐 / 빈 데이터 | `response.ok` 검사 + 오류 종류 구분 → “지금 오프라인 상태예요 / 데이터를 불러오지 못했어요 / 데이터가 깨져 있어요 / 데이터가 비어 있어요” 상태 화면 + **다시 시도** 버튼. 오프라인이면 `online` 이벤트에 자동 재시도 | `fetchJSON()`, `bootErrorHTML()`, `errPanel()`, `boot()` |
| 브랜드 검색 결과 없음 | “‘○○’ 브랜드는 이번 주 상위 10위 안에 없어요” + 예시 안내 + **검색 지우기** | `suggHTML()`, `attachBrandSearch()` |
| 없는 브랜드로 맞대결 | “찾지 못했어요” + 비슷한 브랜드 제안 버튼 | `renderDuel()` |
| 두 브랜드가 겹치는 자리 없음 / 같은 브랜드끼리 | 이유를 설명하는 상태 화면 | `renderDuel()`, `findShared()` |
| 잘못된 공유 링크 이름 | 못 찾은 이름은 건너뛰고 “○○는 상위 10위 안에 없어 건너뛰었어요” 알림 | `applyURLParams()` |
| 없는 자리 주소(`#c=…`) | “그 자리를 찾지 못했어요” + **색인 지우기** | `renderCatCard()` |
| localStorage 막힘 (사생활 보호 모드) | 저장이 안 된다고 알리고 앱은 그대로 동작 | `storageOk`, `renderSince()` |
| 클립보드 막힘 | `execCommand` 폴백 → 그래도 안 되면 `<dialog>`로 요약을 띄워 직접 복사 | `copyText()`, `openCopyDialog()` |
| 데이터 파일 하나만 실패 | `Promise.allSettled`로 나머지 기능은 계속 동작 (브랜드 색인 실패 시 레이더 자리에만 오류 카드) | `boot()` |

**빌드·수집 (`*.py`)**

- `genrank_api.py` — 요청 실패 시 3회 재시도(5초 간격), 그래도 실패하면 `SystemExit`(종료 코드 1). API 키는 환경변수 `GENRANK_API_KEY`에서만 읽습니다.
- `build_data.py` — `load_json()`/`die()`: 파일이 없거나 JSON이 깨지면 기존 `data/journal.json`·`brands.json`·`dispatch.json`을 **덮어쓰지 않고** 종료 코드 1로 멈춤. 원응답 281개 중 일부가 깨졌으면 그 파일만 건너뛰고 로그를 남김. 유효 자리가 10개 미만이면 중단. 출력은 `*.tmp`에 쓴 뒤 `replace()`로 바꿔치기.
- `build_pages.py` — `journal.json`·`dispatch.json` 검증 후에만 281장·sitemap·feed·ics를 생성. `data/meta.json`에 `generatedAt`·`generatedAtKst`·`edition`·`categories`·`changesTotal`·`newLeadersThisWeek`·`nextEdition`·`buildCommit`(git HEAD) 기록.
- `verify.py` — 50개 항목 건강검진(필수 파일, 최상단 `genrank_api.py`의 API 호출, 자리 수, 281장 페이지의 canonical/og, sitemap URL 수, feed.xml XML 파싱, ics, index 메타, `app.js`의 error-handling 코드 존재, **API 키 패턴 노출 검사**). 하나라도 실패하면 종료 코드 1.

## 자동 갱신 — 실제 워크플로와 실행 기록

`.github/workflows/weekly-update.yml`이 저장소에 포함되어 있고 GitHub Actions에서 실제로 돌았습니다.

- **언제**: 매주 일요일 22:00 UTC = **월요일 07:00 KST** (`cron: '0 22 * * 0'`), `workflow_dispatch`(수동 실행), `main` 브랜치 push(코드·데이터 변경 시).
- **무엇을**: ① `GENRANK_API_KEY` secret이 있으면 `python genrank_api.py --update`로 새 에디션 수신, 없으면 이 단계는 **건너뛰고**(가짜 데이터를 쓰지 않음) 커밋된 `data/raw` 원응답으로 재빌드 ② `build_data.py` → `build_pages.py` ③ `verify.py` ④ 바뀐 내용(`data/meta.json` 생성 시각·빌드 커밋 등)이 있으면 `first-place-bot` 이름으로 커밋·푸시.
- **증거**: 저장소의 Actions 탭 → `weekly-update` 실행 기록. 워크플로 배지가 README 맨 위에 있으며, 배포 사이트 상단 막대의 `생성 … · 빌드 커밋 …`은 워크플로가 다시 빌드해 커밋한 `data/meta.json` 값을 그대로 읽은 것입니다.
- **정직한 한계**: `GENRANK_API_KEY`는 저장소 소유자가 GitHub Secrets에 등록해야 하는 값이라 지금 이 저장소에는 secret이 없습니다. 그래서 현재 실행은 API 수신 단계를 건너뛰고 **커밋된 원응답으로 빌드·검증·커밋까지** 수행합니다. secret을 등록하면 같은 워크플로가 그대로 새 에디션 수신까지 합니다 (별도 코드 수정 불필요).

### 실행 기록 (실제 GitHub Actions 실행, 2026-12-31)

`weekly-update` 워크플로는 v4를 올리면서 실제로 4번 돌았고 **4번 모두 success**였습니다. 매 실행이 커밋한 `data/meta.json`이 배포 사이트 상단 막대에 그대로 보입니다.

| 회차 | 트리거 | 시작(UTC) | 결과 | 실행 링크 | 이 실행이 커밋한 것 |
|---|---|---|---|---|---|
| 1 | push `95d22e2` (워크플로 파일 추가) | 05:36:28 | ✅ success (18s) | https://github.com/wlsdnn1212-eng/first-place-journal/actions/runs/52909713274 | `41343a0` `chore(auto): 주간 빌드 2026-12-31T05:36Z [skip ci]` |
| 2 | push `3e6d388` (app.js 수정) | 05:38:11 | ✅ success (16s) | https://github.com/wlsdnn1212-eng/first-place-journal/actions/runs/52909919219 | `0d7a9d8` `chore(auto): 주간 빌드 2026-12-31T05:38Z [skip ci]` |
| 3 | push `d1beabe` (KST·캐시 수정) | 05:40:24 | ✅ success (13s) | https://github.com/wlsdnn1212-eng/first-place-journal/actions/runs/52910176006 | `b9f4c4d` `chore(auto): 주간 빌드 2026-12-31T05:40Z [skip ci]` |
| 4 | push `a352252` (맞대결 카드 다듬기) | 05:44:18 | ✅ success (15s) | https://github.com/wlsdnn1212-eng/first-place-journal/actions/runs/52910640249 | `32fe57d` `chore(auto): 주간 빌드 2026-12-31T05:44Z [skip ci]` |

- 각 실행 로그에서 확인되는 것: ① `GENRANK_API_KEY secret is not configured. Skipping the live GenRank.com fetch and rebuilding from the committed data/raw API responses (no placeholder data).` notice ② `python build_data.py` → `python build_pages.py` ③ `verify.py` → **ALL CHECKS PASSED** ④ `first-place-bot` 이름으로 `data/meta.json`·`data/journal.json`·281장 페이지·`sitemap.xml` 커밋·푸시 ⑤ 이어서 `pages-build-deployment`가 success로 배포.
- 배포된 사이트의 `data/meta.json`: `generatedAtKst: 2026-12-31 14:44 KST`, `buildCommit: a352252`, `edition: 2026-12-27`. (워크플로가 다시 빌드해 커밋한 값입니다.)
- 워크플로 페이지: https://github.com/wlsdnn1212-eng/first-place-journal/actions/workflows/weekly-update.yml

## 디자인 메모

- 신문 지면 톤: 마스트헤드 + `제N호 · 에디션` 막대 + 세리프 헤드라인(`Noto Serif KR`), 본문 `Pretendard`, 먹색(`#16130f`) + 주홍(`#b8372a`) 1~2 포인트 컬러, 종이색 바탕(`#f7f3ea`).
- 반복 KPI 상자·3열 카드 격자 제거. 숫자는 문장 속에만 나오고, 시각화는 스파크라인(4주 점수)과 확대 막대(1:1 점수 차) 두 가지로 좁혔습니다.
- 모바일 390px 폭에서 마스트헤드·검색·레이더 카드·맞대결·타임라인이 한 열로 쌓이도록 확인했습니다.

## 파일 구조와 다시 만드는 법

```
genrank_api.py                  [최상단] GenRank.com API v2 호출 (/categories, /categories/{key}/history)
build_data.py                   재위·교체·점수차 + brands.json(레이더 색인) + dispatch.json(주간 통신)
build_pages.py                  c/{key}/index.html 281장 · sitemap.xml · robots.txt · feed.xml · edition-checkin.ics · data/meta.json
verify.py                       사이트 건강검진 50항목 (Actions에서 매 실행)
index.html, style.css, app.js   정적 사이트 (의존성 없음, GitHub Pages)
og.png                          공유 그림 (1200×630)
feed.xml                        이번 주 자리 교체 통신 RSS 2.0 (6개 항목)
edition-checkin.ics             매주 일요일 09:00 KST 반복 체크인 일정
data/categories.json            GET /categories?language=ko 응답
data/raw/h_{key}.json           GET /categories/{key}/history?language=ko&weeks=26&top=10 응답 281개
data/journal.json               자리별 1위·2위 타임라인·교체·재위
data/brands.json                브랜드 레이더 색인 (상위 10위 안 브랜드 2,446개)
data/dispatch.json              이번 주 교체 통신 5꼭지 + 새 주인 41곳
data/meta.json                  생성 시각·에디션·자리 수·교체 수·빌드 커밋 해시
.github/workflows/weekly-update.yml   주간 자동 갱신 워크플로
demo/first-place-demo.mp4       시연 영상 34초 (v3 화면)
tools/                          예전 경로의 스크립트 사본 (호환용)
```

다시 만들기:

```bash
export GENRANK_API_KEY=...          # https://www.genrank.com/api-key 에서 발급. 저장소·화면에 넣지 않습니다.
python genrank_api.py --update      # 새 에디션 수신 (분당 30건 한도)
python build_data.py                # journal.json · brands.json · dispatch.json
python build_pages.py               # 281장 · sitemap · robots · feed.xml · ics · meta.json
python verify.py                    # 50항목 건강검진
```

## 데이터 요약 (2026-12-27 에디션, 방법론 v7)

- 자리 **281개** · v7 에디션 **4개**(2026-12-06 ~ 12-27) · 주인 교체 **128번** · 4주 내내 같은 주인 **194곳(69%)** · 1위 평균 재위 2.75주
- 이번 주 새 주인 **41곳** (그중 방법론 v7에서 처음 1위 **32곳**)
- 1·2위 3% 안쪽: 커피 스타벅스 79.2 vs 모모스커피 79.1(0.1점) 등

## 스크린샷 (검수, 2026-12-31)

- 첫 화면 + 내 브랜드 레이더: `downloads/contest-20261231-genrank-v4-hero.png`
- 1:1 맞대결 + 빈 검색/오류 안내: `downloads/contest-20261231-genrank-v4-duel.png`
- 재제출 완료 화면: `downloads/contest-20261231-genrank-v4-submitted.png`

## 출처

데이터: GenRank.com (한국어 지수, 최신 에디션 2026-12-27 · 방법론 v7.3) · https://www.genrank.com/ko-kr
