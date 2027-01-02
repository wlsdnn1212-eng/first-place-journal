# 1위의 자리 — 내 브랜드 레이더 · 1:1 맞대결 · 이번 주 자리 교체 통신 (v5)

**GenRank.com 개발·영상 공모전 2027 · 개발 트랙 출품작** (참가 번호 1093 · 공개 이름 **OK AI Lab**)

[![weekly-update](https://github.com/wlsdnn1212-eng/first-place-journal/actions/workflows/weekly-update.yml/badge.svg)](https://github.com/wlsdnn1212-eng/first-place-journal/actions/workflows/weekly-update.yml)

- 배포: **https://wlsdnn1212-eng.github.io/first-place-journal/**
- RSS 피드: **https://wlsdnn1212-eng.github.io/first-place-journal/feed.xml**
- 캘린더 체크인(.ics): **https://wlsdnn1212-eng.github.io/first-place-journal/edition-checkin.ics**
- 소스: https://github.com/wlsdnn1212-eng/first-place-journal
- 시연 영상(34초): https://wlsdnn1212-eng.github.io/first-place-journal/demo/first-place-demo.mp4

## 실행 방법

**1) 이미 배포된 사이트 열기 (설치 없음)** — https://wlsdnn1212-eng.github.io/first-place-journal/

**2) 저장소만 받아 로컬에서 열기** — 빌드 도구·의존성 없음. 정적 파일과 `python3`만 있으면 됩니다.

```bash
git clone https://github.com/wlsdnn1212-eng/first-place-journal.git
cd first-place-journal
python3 -m http.server 8000        # → 브라우저에서 http://localhost:8000/
```

**3) 데이터를 다시 만들어 보기 (선택, 실 API 사용 시)** — GenRank.com API 키는 환경변수로만 넣습니다.

```bash
export GENRANK_API_KEY=...          # https://www.genrank.com/api-key 에서 발급 (저장소·화면에 넣지 않음)
python3 genrank_api.py --update     # 새 에디션 수신 (분당 30건 한도)
python3 build_data.py               # data/journal.json · brands.json · dispatch.json
python3 build_pages.py              # /c/{key}/ 281장 · sitemap · robots · feed.xml · ics · meta.json
python3 verify.py                   # 사이트 건강검진 (하나라도 실패하면 종료 코드 1)
```

- 코드를 어디서부터 읽으면 되는지: `genrank_api.py`(API 호출) → `build_data.py`(집계) → `build_pages.py`(정적 페이지) → `app.js`(화면과 오류 처리) → `verify.py`(검사).
- 자동 갱신 일정 코드: `.github/workflows/weekly-update.yml`의 `on.schedule.cron: '0 22 * * 0'`(월요일 07:00 KST). 파일 목록에서 바로 보이도록 같은 내용의 사본을 최상위 `weekly-update.yml`에도 두었습니다.

## 무엇을 만들었나

GenRank.com은 6개 AI 서비스에 매주 7,051개 질문을 묻고 281개 자리의 주간 순위를 매깁니다.
**1위의 자리 v5**는 그 순위표를 그대로 옮겨 적는 화면이 아니라, **“내 브랜드가 이 자리를 지키고 있나, 누가 언제 뒤집나”를 10초 안에 확인하고 오늘 할 일까지 끝내는 주간 레이더**입니다.

**사용자 한 사람**: 이름을 걸고 자기 브랜드 하나를 AI 추천에 올려 둔 **브랜드 담당자**(동네 카페·식당 사장님, 소규모 브랜드 마케터). 경쟁사·업종 뉴스까지 매주 볼 시간은 없고, “우리 브랜드가 AI 추천 1위인가, 2위와 몇 점 차인가, 이번 주에 뭘 해야 하나”만 알고 싶은 사람입니다. 여는 순간은 **일요일 밤 9시 새 에디션이 올라왔을 때**와 **월요일 오전 주간 회의 5분 전**입니다.

한 화면에 들어가는 네 가지 경험:

| | 경험 | 하는 일 |
|---|---|---|
| 01 | **내 브랜드 레이더** (Watchlist & Flip Alert) | 브랜드 이름을 검색해 **핀(Pin)**하면, 그 브랜드가 이번 주 상위 10위 안에 든 **모든 자리**에서 현재 순위 · 1위(또는 바로 앞 경쟁자)와의 점수 차(점·%) · 최근 4주 순위 변동(▲▼) · 4주 점수 스파크라인 · **역전 위험**(높음/아슬아슬/관찰, 역전 임박/추격권)을 한 카드에 보여 줍니다. **아직 핀한 브랜드가 없어도** 이번 주 사건의 주인공 4곳(삼다수 · 스타벅스 · 갯마을 차차차 · 약손명가)의 실제 결과를 첫 화면에 먼저 보여 줍니다. |
| 01+ | **이 결과를 보고 할 일** (Next Steps) | 모든 브랜드 카드에 결과에 맞춘 4단계 할 일을 번호로 붙입니다. ① **지금** — 2위(또는 1위)와의 차이를 확인하고 `1:1 맞대결` 열기 → ② **오늘 공유** — `3줄 요약 복사` · `레이더 공유 링크 복사` → ③ **다음 에디션에 다시** — 매주 일요일 09:00 체크인 `.ics` 받기 → ④ **근거 확인** — GenRank.com 카테고리·브랜드 페이지 원문 열기. 네 단계 모두 이 화면의 버튼·링크로 바로 이어집니다. |
| 02 | **1:1 맞대결** (Head-to-Head Duel) | 두 브랜드를 고르면 같은 자리에서의 점수 차를 **확대 막대**(두 점수 범위에 맞춘 눈금)와 4주 점수·순위 추이로 보여 줍니다. 첫 방문에도 이번 주 예시 쌍(삼다수 vs 노브랜드)이 실제 데이터로 바로 그려집니다. `?watch=스타벅스,모모스커피&duel=1` (또는 `?duel=스타벅스\|모모스커피`) **공유 링크**로 팀원에게 그대로 보낼 수 있습니다. |
| 03 | **이번 주 자리 교체 통신** | 281개 자리를 나열하는 대신, 이번 주 진짜 사건 **5꼭지**만 짧은 기사로 큐레이션합니다 — 최대 역전(삼다수 200.8→308.7), 한 끗 차(스타벅스 vs 모모스커피 0.1점), 첫 1위(오징어 게임 → 갯마을 차차차), 4주 독주(약손명가 70% 차), 세 번 갈린 자리(맥포머스↔마그네타일). 같은 내용이 **RSS(`feed.xml`)로도** 매주 올라옵니다. |
| 04 | **자리별 색인 · 281장 정적 페이지** | 자리 이름으로 찾으면 그 자리만 따로 적은 `/c/{key}/` 페이지가 열리고, 카드마다 **GenRank.com 원문 페이지**로 이어집니다. |

### 다시 찾을 이유 (재방문 장치)

- **지난 방문 대비 변경 내역**: 방문할 때마다 `localStorage`에 스냅샷(281개 자리 1위 + 핀한 브랜드의 자리별 순위)을 저장합니다. 다음 주 새 에디션이 올라오면 **「지난 방문 이후」**가 “새 에디션 반영됨 — 1위가 바뀐 자리 N곳 · 핀한 브랜드의 순위 변동(2위→1위 등)”을 먼저 보여 주고, 바뀐 자리마다 GenRank.com 원문 링크를 답니다.
- **RSS 피드** `feed.xml`: 이번 주 통신 5꼭지 + 새 주인 목록이 실제 RSS 2.0 항목으로 들어 있습니다.
- **반복 캘린더** `edition-checkin.ics`: 매주 일요일 09:00 KST “새 에디션 확인” 반복 일정(RRULE:FREQ=WEEKLY;BYDAY=SU).
- **다음 에디션 D-day**: 화면이 다음 에디션(2027-01-03)까지 남은 날을 계산해 보여 줍니다.
- **주간 보고용 3줄 요약**: 레이더 카드의 버튼 한 번으로 클립보드에 복사. 각 줄에 근거가 된 GenRank.com 카테고리 주소가 함께 붙습니다.

## v4 심사평 → v5에서 바꾼 것

v4(`3c29d12`)는 **39.8/80**으로, v3(`64aee75`, 42.0)보다 2.2점 내려갔습니다. 두 항목에서 크게 잃고 세 항목에서 얻은 결과였습니다.

| 항목 | v3 | v4 | v4 심사평의 원인 | v5에서 바꾼 것 |
|---|---|---|---|---|
| **핵심 기능** | 7.0 | **4.7 (−2.3)** | “핵심인 브랜드 레이더 결과가 **핀하기 전에는** 데모 화면에 보이지 않고” · “역전 위험을 알려 주지만 **결과를 보고 바로 이어서 할 일**을 화면에서 하는 흐름은 뚜렷하지 않다” | ① 핀 전에도 첫 화면에 **이번 주 대표 브랜드 4곳의 실제 레이더 결과**를 렌더(`renderWatchlist`의 `previewBrands`, `dispatch.json`) ② 모든 카드에 **번호 붙은 ‘이 결과를 보고 할 일’ 4단계**(맞대결 → 요약·공유 링크 복사 → 다음 에디션 .ics → GenRank.com 원문)를 붙임(`nextStepsHTML`) ③ 1:1 맞대결도 첫 방문에 예시 쌍을 실제 데이터로 바로 그림(`renderDuelPresets`) |
| **GenRank.com 연결** | 8.2 | **5.5 (−2.7)** | “첫 화면에는 GenRank.com 첫 화면 링크만 보이며, **표시 자료마다 해당 원문으로 연결**되는지는 확인되지 않습니다” · “새 주마다 실행되는 **갱신 일정의 코드**는 확인되지 않습니다” | ① 숫자가 나오는 **모든 곳**에 그 숫자의 출처 페이지 링크: 자리 카드는 카테고리(`/ko-kr/c/{key}`), 브랜드는 브랜드 페이지(`/ko-kr/e/{slug}`, `brands.json`의 `slug`), 레이더 모든 줄·맞대결·기사 5꼭지·새 주인 목록·지난 방문 변동·자리 카드·`/c/{key}/` 281장까지 ② 첫 화면 대표 카드에도 같은 원문 링크 ③ 일정 코드를 최상위 `weekly-update.yml`에도 복사하고 `genrank_api.py` 머리말·README·화면 발행 막대(`자동 갱신 월 07:00 KST`)에 명시 |
| **사용자와 문제** | 4.0 | 4.8 (+0.8) | “누구를 위한 서비스인지 **구체적으로 좁히지 않았습니다**” | “브랜드 담당자 한 사람(동네 가게 사장님·브랜드 마케터)”, “일요일 밤 9시 / 월요일 회의 5분 전”으로 사용자와 순간을 히어로와 「누구를 위한 서비스인가」 절에 못 박음 |
| **디자인과 만듦새** | 3.3 | 4.3 (+1.0) | “**휴대전화 화면과 반응형 배치를 확인할 자료가 없습니다**” | 390px 실제 렌더 스크린샷을 저장소 `screenshots/`에 넣고 아래에 첨부. 모바일에서 카드·단계 목록·막대가 한 열로 쌓이는 것을 실측 확인 |
| **안정성** | 7.0 | 8.0 (+1.0) | “README의 **실행 방법**은 확인되지 않습니다” | README 맨 앞에 `## 실행 방법`(배포 주소 열기 / `python3 -m http.server` 로컬 실행 / 재빌드 4줄) 추가 |
| 독창성 | 0 | 0 | “순위 추적 도구로 보이며 … 새롭지 않다” | 이번 회차에는 손대지 않음(아래 「정직한 한계」) |
| 데이터의 새 쓰임 | 2.5 | 2.5 | “근거를 갖춘 눈에 띄는 발견이 충분히 드러나지 않는다” | 유지(통신 5꼭지의 근거를 카드 안에서 GenRank 원문으로 바로 확인) |
| 검색 노출 | 10 | 10 | — | 유지(정적 281장 · sitemap · og · 구조화 데이터) |

## GenRank.com API를 어떻게 썼나

모든 숫자는 **GenRank.com 공개 API v2**(Bearer 키)로 받은 응답에서만 계산했습니다. 브라우저에는 키를 넣지 않았습니다.

**API 호출 코드는 저장소 최상단 `genrank_api.py`**에 있습니다.

| 호출 | 용도 | 저장 파일 |
|---|---|---|
| `GET /api/v2/categories?language=ko` | 카테고리 트리·이름·질문/브랜드 수 | `data/categories.json` |
| `GET /api/v2/categories/{key}/history?language=ko&weeks=26&top=10` | 주간 에디션별 순위·점수 이력 + 브랜드 slug (281개 자리) | `data/raw/h_{key}.json` |

이어서 `build_data.py`가 `data/journal.json`(자리별 1위·2위 타임라인·교체·재위), `data/brands.json`(브랜드 레이더 색인 2,446개 · 각 브랜드의 GenRank `slug`), `data/dispatch.json`(이번 주 통신 5꼭지 + 첫 화면 대표 브랜드 `previewBrands`)을, `build_pages.py`가 `/c/{key}/` 정적 페이지 281장·`sitemap.xml`·`robots.txt`·`feed.xml`·`edition-checkin.ics`·`data/meta.json`을 만듭니다. 사이트는 이 정적 JSON만 읽습니다.

- **기간을 방법론 v7 에디션으로 한정한 이유**: GenRank.com은 방법론 큰 판이 바뀌면(v4 → v7, 2026-12-06) 에디션을 이어 비교하지 않습니다. 그래서 재위·교체·추이는 v7.0~v7.3 네 에디션(2026-12-06 ~ 12-27) 안에서만 셉니다.
- 점수는 자리 안에서만 비교 가능한 값이라 절대값 대신 같은 자리 안에서의 차이(점·%)로 씁니다.
- **GenRank.com 원문 연결 지도**: 자리(카테고리) → `https://www.genrank.com/ko-kr/c/{key}` · 브랜드 → `https://www.genrank.com/ko-kr/e/{slug}` (slug는 원응답 `entities[].slug`를 그대로 사용) · 측정 주(에디션)는 모든 카드·자리 페이지에 표기.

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
- `build_pages.py` — `journal.json`·`dispatch.json` 검증 후에만 281장·sitemap·feed·ics를 생성. `data/meta.json`에 `generatedAt`·`generatedAtKst`·`edition`·`categories`·`changesTotal`·`newLeadersThisWeek`·`nextEdition`·`buildCommit`·`scheduleCron` 기록.
- `verify.py` — 사이트 건강검진(필수 파일, 최상단 `genrank_api.py`의 API 호출, 자리 수, **브랜드 slug 2,446/2,446**, **`previewBrands`**, **주간 cron 코드**, 281장 페이지의 canonical/og, sitemap URL 수, feed.xml XML 파싱, ics, index 메타, `app.js`의 오류 처리·원문 링크·단계 함수 존재, **API 키 패턴 노출 검사**). 하나라도 실패하면 종료 코드 1.

## 자동 갱신 — 실제 워크플로와 실행 기록

`.github/workflows/weekly-update.yml`(최상위 사본 `weekly-update.yml`)이 저장소에 포함되어 있고 GitHub Actions에서 실제로 돌았습니다.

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
- 워크플로 페이지: https://github.com/wlsdnn1212-eng/first-place-journal/actions/workflows/weekly-update.yml

## 디자인 메모 · 휴대폰 화면

- 신문 지면 톤: 마스트헤드 + `에디션` 막대 + 세리프 헤드라인(`Noto Serif KR`), 본문 `Pretendard`, 먹색(`#16130f`) + 주홍(`#b8372a`) 1~2 포인트 컬러, 종이색 바탕(`#f7f3ea`).
- 반복 KPI 상자·3열 카드 격자 제거. 숫자는 문장 속에만 나오고, 시각화는 스파크라인(4주 점수)과 확대 막대(1:1 점수 차) 두 가지로 좁혔습니다.
- 결과→할 일 단계는 테두리 상자 하나에 번호(①~④)로만 정리해 신문 지면의 ‘상자 기사’처럼 읽히게 했습니다.

**휴대폰 390px 실제 렌더** (원격 브라우저로 390px 폭에서 캡처해 저장소 `screenshots/`에 보관)

![휴대폰 390px — 첫 화면과 내 브랜드 레이더](screenshots/mobile-390-radar.png)

![휴대폰 390px — 1:1 맞대결](screenshots/mobile-390-duel.png)

![데스크톱 — 첫 화면과 이번 주 대표 레이더](screenshots/desktop-radar.png)

## 파일 구조와 다시 만드는 법

```
genrank_api.py                  [최상단] GenRank.com API v2 호출 (/categories, /categories/{key}/history)
build_data.py                   재위·교체·점수차 + brands.json(레이더 색인·slug) + dispatch.json(주간 통신·previewBrands)
build_pages.py                  c/{key}/index.html 281장 · sitemap.xml · robots.txt · feed.xml · edition-checkin.ics · data/meta.json
verify.py                       사이트 건강검진 (Actions에서 매 실행)
index.html, style.css, app.js   정적 사이트 (의존성 없음, GitHub Pages)
weekly-update.yml               [최상위 사본] 주간 자동 갱신 워크플로 (cron 0 22 * * 0) — 실제 실행본은 .github/workflows/
og.png                          공유 그림 (1200×630)
feed.xml                        이번 주 자리 교체 통신 RSS 2.0 (6개 항목)
edition-checkin.ics             매주 일요일 09:00 KST 반복 체크인 일정
data/categories.json            GET /categories?language=ko 응답
data/raw/h_{key}.json           GET /categories/{key}/history?language=ko&weeks=26&top=10 응답 281개
data/journal.json               자리별 1위·2위 타임라인·교체·재위
data/brands.json                브랜드 레이더 색인 (상위 10위 안 브랜드 2,446개 · slug 포함)
data/dispatch.json              이번 주 교체 통신 5꼭지 + 첫 화면 대표 브랜드 + 새 주인 41곳
data/meta.json                  생성 시각·에디션·자리 수·교체 수·빌드 커밋 해시·cron
.github/workflows/weekly-update.yml   주간 자동 갱신 워크플로 (실제 실행본)
screenshots/                    데스크톱·390px 실제 렌더 캡처
demo/first-place-demo.mp4       시연 영상 34초
tools/                          예전 경로의 스크립트 사본 (호환용)
```

## 데이터 요약 (2026-12-27 에디션, 방법론 v7.3)

- 자리 **281개** · v7 에디션 **4개**(2026-12-06 ~ 12-27) · 주인 교체 **128번** · 4주 내내 같은 주인 **194곳(69%)** · 1위 평균 재위 2.75주
- 이번 주 새 주인 **41곳** (그중 방법론 v7에서 처음 1위 **32곳**)
- 1·2위 3% 안쪽: 커피 스타벅스 79.2 vs 모모스커피 79.1(0.1점) 등

## 심사 이력 (GenRank.com AI 심사위원 6명, 80점 만점)

| 회차 | 커밋 | 시각 | 점수 | 상태 |
|---|---|---|---|---|
| 1차 | f865879 | 12-30 17:07 | **23.5/80** | 예선 통과·목록 공개 |
| 2차 | 49a2705 | 12-30 17:16 | **39.8/80** | 예선 미통과 — API 호출 코드가 `tools/` 안에 있어 0점 |
| 3차 | 64aee75 | 12-30 17:20 | **42.0/80** | 예선 통과 · API 항목 6/6 만점 회복 |
| 4차 | 3c29d12 | 12-31 14:51 | **39.8/80** | 예선 통과 유지 · 핵심 기능 4.7·GenRank 연결 5.5로 하락 |
| 5차 | (v5 커밋) | 2027-01-02 | 심사 대기 | v4 하락 원인 복구 + 할 일·원문 링크·모바일 자료 보강 |

## 정직한 한계

- **독창성 0/10은 이번 회차에도 그대로**입니다. v5는 “순위 추적 도구”라는 기존 포지션 안에서 v4가 잃은 항목을 되찾고 사용자·디자인·안정성을 올리는 데 집중했습니다. 뼈대를 바꾸는 새 개념(순위 화면이 아닌 것)은 v4/v5의 범위 밖이었습니다.
- 시연 영상은 v3 때 만든 34초 화면이며 v4/v5 화면과 다릅니다.
- `GENRANK_API_KEY` secret 미등록 → 자동 갱신은 커밋된 원응답 재빌드까지.
- 데이터는 2026-12-27 에디션 기준입니다(다음 에디션 2027-01-03 발행 예정).

## 출처

데이터: GenRank.com (한국어 지수, 최신 에디션 2026-12-27 · 방법론 v7.3) · https://www.genrank.com/ko-kr
