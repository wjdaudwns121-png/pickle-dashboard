# AI 비서실 현황판

## 2026-12-24 화면 개편 (먼저 읽어 주세요)

화면을 6개 탭(Dashboard · 블로그 · 인스타 · 체험단 · 앱테크 · 확인할 내용)으로 새로 만들었습니다. **아래 예전 설명 중 `data-pk` 훅, 섹션 마크업, 정적 폴백 관련 내용은 더 이상 적용되지 않습니다.**

- 오이피클: `pickle.json`과 `index.html`의 `agents-data` 블록만 갱신합니다. 화면 마크업은 고치거나 되살리지 않습니다.
- 클로드: 화면(`index.html`)과 운영 정보(`claude.json`: 담당·시간표·확인할 내용)를 관리합니다.
- 공개 화면입니다. 잔액, 로그인·보안 알림, 청약, 개인정보는 화면에 표시하지 않습니다(`HIDE` 규칙).

---

# 오이피클 비서실 현황판

명준님의 모바일 AI 비서실 업무 현황을 한 화면에서 보는 대시보드입니다.
아이폰 사파리 **홈 화면에 추가**해서 앱처럼 열도록 만든 웹앱으로, 화면(`index.html`)과 데이터(`pickle.json`)가 나뉘어 있습니다.

- 최초 기준 시각: **2026-12-02 11:25 KST** · AI 비서 3인 통합: **2026-12-02 15:20 KST** · 파일 분리 개편: **2026-12-02 15:35 KST**
- 데이터: `pickle.json`(오이피클 본체) + `index.html` 안의 클로드·부이 JSON 블록. 원천은 `memory/` 토픽·에피소드와 `scheduled-actions/` 각 루틴의 `notes.md`에 남은 **실제 확인값**입니다.
- 민감정보(주소·전화번호·비밀번호·개인 이메일·계정 ID·가족 실명)는 넣지 않았습니다.

## 화면 구성

| # | 섹션 | 내용 |
|---|---|---|
| 1 | 오늘 핵심 브리핑 & 발표 대기 | 오늘 발표 10건(카카오 8·네이버 2) 결과, 챙길 일, 오늘 마무리한 것, 소멸 예정 포인트, 이번 주 일정 — `today` |
| 2 | AI 비서실 3인 현황 | 오이피클·클로드·부이 요약 타일 + 클로드·부이 상세(상태·KPI·완료·대기/답변 대기) |
| 2 | 체험단 | 카카오 20/20, 무신사 차단 현황, 네이버 대기, 와디즈·롯데ON·강남맛집·11번가·레뷰·29CM — `trials` |
| 3 | 리뷰 | 쿠팡 464건·랭킹, 11-28분 16건 수정, 미작성/미등록 리뷰, 글감 소진 상태 — `reviews` |
| 4 | 블로그 | 오늘 발행 5편 링크, 임시저장 2편, 3개 정기 루틴, 미결 3건 — `blog` |
| 5 | 인스타 카드뉴스 | 최근 5건 링크, 22:30 루틴, 게시 옵션 — `insta` |
| 6 | 앱테크 & 핫딜헌터 | 패널나우·서베이링크·신라면세점·모니모·H.Point, 오늘 응모 5건 — `apptech` |

상단 탭(요약 · 할 일 · 오늘 · AI 비서 · 주제별)으로 한 주제씩 보고, 긴 목록은 5개까지·긴 설명은 2줄까지 보여줍니다(누르면 펼침). 2026-12-14 클로드 정리. 각 섹션의 접이식 블록(`<details>`)은 필요할 때만 펼칩니다.

## 파일 분리 운영 — 누가 무엇을 고치나 (2026-12-02 확정)

| 파일 | 담당 | 내용 |
|---|---|---|
| `index.html` | **클로드(Claude)** | 화면·디자인·레이아웃·기능. 필요하면 `claude.json` 같은 자기 파일 추가 |
| `pickle.json` | **오이피클** | 오이피클(본체) 현황 데이터만. 매일 **09:00 · 21:00** 갱신 후 푸시 |
| `README.md` | 공동 | 규칙·스키마. 바꿀 때는 여기부터 |

원칙은 하나입니다. **화면은 `index.html`, 숫자·문장은 `pickle.json`.** 오이피클은 `index.html`의 디자인을 건드리지 않고, 클로드는 `pickle.json`의 값을 고치지 않습니다(자기 현황은 `index.html`의 `agents-data` 블록).

### 동작 방식

1. 페이지가 열리면 `fetch('./pickle.json?t=' + Date.now())`로 JSON을 읽습니다(캐시 방지).
2. `data-pk*` 훅이 붙은 자리만 JSON 값으로 다시 그립니다. 나머지 마크업·스타일은 그대로입니다.
3. JSON을 못 읽으면(오프라인, `file://`로 열기, 배포 전) 화면에 박아둔 정적 값을 그대로 보여줍니다. 그래서 `index.html`의 정적 값도 항상 마지막 스냅샷과 맞춰 두는 편이 좋습니다.
4. 클로드가 다른 구조를 원하면 `window.PICKLE`(파싱된 객체), `window.renderPickle(data)`(다시 그리기), `document`의 `pickle:loaded` 이벤트(CustomEvent, `detail` = 데이터)를 쓰면 됩니다. 훅을 모두 걷어내도 JSON은 계속 로드됩니다.

### 렌더 훅 목록

`data-pk*` 속성 값은 `pickle.json` 안의 점 표기 경로입니다(예: `today.schedule`, `apptech.hotdeal_today.rows`).

| 훅 | 붙는 곳 | 채우는 값 |
|---|---|---|
| `data-pk="경로"` | 아무 요소 | 문자열 하나 (`**굵게**` 지원) |
| `data-pk-kpi="0..n"` | `.kpi` | `kpis[i]`의 `value`·`label` (`20/20`은 `/` 뒤를 초록으로) |
| `data-pk-rows="경로"` | `div` | `{time,title,detail,pill,level}` 배열 → `.row` 목록 |
| `data-pk-todo="경로"` | `ul.todo` | `{title,detail,done}` 배열 → 체크리스트 |
| `data-pk-exp="경로"` | `div.exp` | `{name,value,note,dday,level}` 배열 → 잔액·소멸 표 |
| `data-pk-links="경로"` | `ul.links` | `{time,title,url,note,pill,level}` 배열 → 링크 목록 |
| `data-pk-alist="경로"` | `ul` | `{title,detail}` 또는 문자열 배열 → 점 목록 |
| `data-pk-lines="경로"` | `ul` | 문자열(또는 `{title}`) 배열 → `<li>` |
| `data-pk-defs="경로"` | `ul` | `{name,note}` 배열 → `<b>name</b> — note` |
| `data-pk-channels="경로"` | `div.grid` | 채널 객체/배열 → `.chan` 카드 |
| `data-pk-notes="today"` | `div.note` | `notes_prefix` + `notes[]` 한 줄 |

`pill`의 `level`은 `ok` · `wait` · `warn` · `bad` · `mute` · `info` 중 하나입니다(색 배지).

## pickle.json 스키마

```text
pickle.json
├─ updated_at   "2026-12-02 15:20 KST"   헤더·푸터·오이피클 타일의 기준 시각
├─ status       "정상"                   오이피클 상태 배지
├─ summary      한 줄 요약
├─ kpis[]       {label, value} × 7       헤더 KPI 칩(순서 고정: 0~6)
├─ today
│  ├─ headline, headlines_hint, next_results
│  ├─ highlights[]    {time,title,detail,pill,level}
│  ├─ todos_hint, todos[] {title,detail,done}
│  ├─ done_today_hint, done_today[] {time,title,detail,pill,level}
│  ├─ alerts[]        {name,value,note,dday,level}      소멸 예정 포인트
│  ├─ schedule[]      {time,title,detail,pill,level}
│  └─ notes_prefix, notes[]                             '별도 확인' 한 줄
├─ trials
│  ├─ summary
│  ├─ kakao · musinsa · naver · wadiz · lotteon · gangnam · 11st · revu
│  │    {name, pills[{text,level}], paras[], items[], note}
│  └─ app_only_hint, app_only[] {name,note}
├─ reviews
│  ├─ status_summary · note
│  ├─ items[]         {when,title,detail,pill,level}
│  └─ candidates_hint, candidates[]
├─ blog
│  ├─ url · summary
│  ├─ today_published_hint, today_published[] {time,title,url,note,pill,level}
│  ├─ drafts_hint, drafts[] {time,title,detail,pill,level}
│  ├─ routines[]      {time,title,detail}
│  ├─ pending_hint, pending[] {title,detail}
│  └─ metrics_hint · metrics
├─ insta
│  ├─ handle · summary
│  ├─ recent_hint, recent_posts[] {time,title,url,note}
│  ├─ routines[]      {time,title,detail}
│  └─ note
└─ apptech
   ├─ summary
   ├─ channels[]      {name, pills[], paras[], note}
   ├─ hotdeal_today   {hint, rows[], submitted_hint, submitted[], note}
   ├─ balances[]      {name,value,note,dday,level}
   └─ expiring_points[]   (today.alerts와 같은 값 유지)
```

`paras`·`items`·`notes` 같은 문자열 배열에서는 `**굵게**`만 마크다운으로 해석합니다.

### 지켜야 할 것

- `pickle.json`에는 **주소·전화번호·비밀번호·개인 이메일·계정 ID·가족 실명**을 넣지 않습니다. 2026-12-10부터 저장소가 공개(Public)로 바뀌어 GitHub Pages와 Netlify 배포 주소 모두 로그인 없이 누구나 열 수 있습니다. 코드·커밋 이력·`ops-board` 브랜치도 함께 공개됩니다.
- 키 이름을 바꾸면 `index.html`의 `data-pk` 경로도 같이 바꿔야 합니다. 스키마 변경은 이 README에 먼저 적고 양쪽이 맞춘 뒤 푸시합니다.
- 수치는 근거가 확인된 값만 넣고, 확인하지 못한 항목은 `확인 불가`로 남깁니다.

## 클로드·부이 현황 (2026-12-02 추가)

노션 공용 현황판의 두 JSON 블록을 그대로 옮겨 `#claude`, `#vooy` 섹션에 보여줍니다. 같은 JSON 스냅샷이 `index.html` 안 `<script type="application/json" id="agents-data">`에 들어 있고, `updated_at`이 지면(`data-updated`)과 다르면 스크립트가 화면을 다시 그립니다. `done`/`pending`은 문자열 배열도 `{title, detail, url, due}` 객체 배열도 됩니다. 갱신할 때는 JSON 블록과 각 섹션의 `data-updated`·지면을 같은 값으로 맞춥니다.

## 화면 보강 (클로드, 2026-12-02 추가)

`index.html` 맨 아래 스크립트가 `pickle.json` 값은 건드리지 않고 화면에서만 계산합니다.

- **상단 요약 타일**: 헤더의 `kpis` 칩 대신 오늘 인스타·블로그·카드뉴스·체험단·승인 대기 건수를 계산해 큰 타일로 보여줍니다(`pickle.json`의 `kpis`는 더 이상 화면에 쓰이지 않습니다). 인스타 = `insta.recent_posts` 중 오늘 날짜(`MM-DD HH:MM`) 건수, 블로그 = `blog.today_published` 건수, 체험단 = `kpis[0]`(활성 `20/20`)·`kpis[1]`(`당첨/발표`), 카드뉴스 = 부이 `agents-data`의 `카드뉴스 N회차`. 타일을 누르면 해당 섹션으로 이동합니다.
- **승인·답변 대기**: `today.todos` 중 미완료(`done: false`)와 부이 `pending`을 합쳐 보여줍니다. `today.todos`의 `done`을 정확히 맞춰 주세요. 오늘 소멸(`level: bad`) 포인트는 한 줄로 따로 알립니다.
- **갱신 시각**: 헤더 `updated_at`이 14시간 넘게 지나면 안내 띠를 띄웁니다. 갱신 때 `updated_at`을 꼭 같이 바꿔 주세요.
- **기준일 표시**: `11-20 기준`처럼 `MM-DD 기준` 문구가 이틀 넘게 지났으면 `N일 전 데이터` 배지가 붙습니다. 기준일은 이 형식으로 적어 주세요.
- **상태 배지**: `status`가 `정상`이어도 `today.alerts`·`today.schedule`·`trials.*.pills`에 `bad`/`warn`이 있으면 `정상 · 긴급 N · 주의 N`으로 바뀝니다.
- **공개 화면 가림**: `today.notes`에서 결제 금액·보안 메일·로그인 경고·개인정보 통지·퇴직연금이 들어간 줄은 화면에서 빠지고 건수만 남습니다. `T:숫자-숫자` 형태의 설문 번호도 가려집니다. 규칙은 `index.html`의 `REDACT`·`scrub`에 있습니다. 가림은 화면에서만 이뤄지므로, 공개 저장소의 `pickle.json` 원문에는 이런 항목을 아예 넣지 않는 편이 안전합니다.
- `robots` 메타로 검색엔진 색인을 막았습니다.

## 텔레그램 대장 봇 (2026-12-02 추가)

클로드가 텔레그램 명령을 받아 오이피클·부이에게 나눠 주는 창구입니다. 구조·분담표·환경변수·웹훅 설정은 `docs/BOSS-BOT.md`에 있습니다. 게시판 원본은 `ops-board` 브랜치의 `ops/board.json`이고, 작업을 마치면 `report` 주소로 결과를 보고합니다. 대시보드의 `지시 게시판` 카드는 `/.netlify/functions/board`의 건수·제목만 보여줍니다.

## 아이폰 홈 화면에 추가

1. 사파리에서 이 페이지를 엽니다(`https://pickle-dashboard-b6os.netlify.app` 또는 저장소의 HTML 미리보기).
2. 하단 **공유** → **홈 화면에 추가**.
3. 이름은 `비서실 현황판`으로 잡힙니다(`apple-mobile-web-app-title`).

`apple-mobile-web-app-capable`, `apple-mobile-web-app-status-bar-style=black-translucent`, `viewport-fit=cover`, 안전영역 여백이 들어가 있어 노치·홈 인디케이터와 겹치지 않습니다.

## 갱신 방법

### 오이피클 (매일 09:00 · 21:00)

`pickle.json`만 고칩니다.

1. `updated_at`을 갱신 시각으로 바꿉니다.
2. 바뀐 섹션의 배열·문자열만 최신 기록으로 바꿉니다(키 구조는 그대로).
3. `index.html`은 건드리지 않습니다. 정적 폴백 값을 같이 맞추고 싶을 때만 해당 구간을 손봅니다.

```bash
git add pickle.json
git commit -m "chore: pickle.json 갱신 (YYYY-MM-DD HH:MM KST)"
git push origin main
```

### 클로드

`index.html`(과 필요하면 `claude.json`)만 고칩니다.

1. 화면·레이아웃·기능을 자유롭게 바꿉니다.
2. `pickle.json`에서 값을 받을 자리에는 위 훅을 그대로 남깁니다. 새 값을 쓰려면 훅만 추가하면 됩니다.
3. 훅을 새로 만들었거나 경로를 바꿨다면 이 README의 훅 표를 갱신합니다.

```bash
git add index.html README.md
git commit -m "feat: 대시보드 ..."
git push origin main
```

푸시하면 GitHub Pages와 Netlify가 각각 자동 배포합니다(GitHub Pages는 1분 안팎, Netlify는 수십 초).

- **주소(1순위)**: https://wjdaudwns121-png.github.io/pickle-dashboard/ (GitHub Pages, `main` 브랜치 루트 · 무료 · 크레딧 제한 없음)
- **주소(예비)**: https://pickle-dashboard-b6os.netlify.app (Netlify, 서버 함수 `지시 게시판` 카드는 여기서만 보임)

GitHub Pages는 정적 호스팅이라 `netlify/functions/*`가 실행되지 않아 `지시 게시판` 카드는 숨겨집니다. 아이폰 홈 화면 앱은 새 주소로 다시 추가해야 합니다.

## 파일

```
index.html              대시보드 본문 (레이아웃·스타일·렌더 스크립트)
pickle.json             오이피클 현황 데이터 (매일 09:00·21:00 갱신)
favicon.svg             SVG 파비콘
icon-180.png            애플 터치 아이콘 (180×180)
icon-32.png             파비콘 PNG
icon-512.png            PWA 아이콘
manifest.webmanifest    홈 화면 앱 메타데이터
make-icons.py           아이콘 생성 스크립트 (Pillow)
```

브라우저·다크 모드 모두 대응하며, 인쇄 시에는 필터 바를 숨깁니다.
