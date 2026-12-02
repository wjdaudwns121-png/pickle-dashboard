# 텔레그램 대장 봇 설정

클로드가 대장이 되어 텔레그램으로 받은 명령을 오이피클·부이·클로드에게 나눕니다.

```
사용자(텔레그램 그룹) → 웹훅(netlify/functions/telegram.js)
  → 분담표대로 분배(_route.js, 키가 있으면 클로드가 직접 분배)
  → 게시판 기록(ops-board 브랜치의 ops/board.json)
  → 텔레그램에 "📌 T-0001 → 부이 …" 알림
오이피클·부이 → 작업 후 report 주소로 결과 보고 → 게시판 갱신 + 텔레그램 알림
대시보드 → board 주소로 건수·최근 지시 표시
```

## 명령 쓰는 법 (텔레그램)

- `@부이 카드뉴스 오늘 주제 제작` / `@피클 …` / `@클로드 …` : 직접 지정
- `@전체 현황 한 줄씩 보고` : 오이피클과 부이 모두에게
- 그냥 쓰면 분담표 키워드로 나눕니다(`ANTHROPIC_API_KEY`가 있으면 클로드가 문장을 쪼개서 분배)
- `/상태` 현황, `/완료 T-0001 결과` 수동 완료, `/도움말`

## 분담표 (_route.js의 ROLES와 같아야 합니다)

| 영역 | 담당 |
|---|---|
| 카드뉴스 제작 | 부이 |
| 인스타그램 게시(22:30) | 오이피클 |
| 쿠팡 리뷰 작성·수정 | 부이 |
| 블로그·체험단·앱테크·경품 응모 | 오이피클 |
| 현황판·명령 창구·분배 | 클로드 |

## Netlify 환경변수 (Site configuration → Environment variables)

비밀값은 여기에만 넣고 채팅·코드·저장소에는 올리지 마세요.

| 이름 | 값 |
|---|---|
| `TELEGRAM_BOT_TOKEN` | BotFather에서 만든 봇 토큰 |
| `TELEGRAM_WEBHOOK_SECRET` | 직접 정한 긴 임의 문자열(영문·숫자) |
| `TELEGRAM_ALLOWED_USER_ID` | 명령을 내릴 본인의 텔레그램 숫자 ID |
| `TELEGRAM_CHAT_ID` | 그룹의 숫자 ID(음수). 이 그룹 밖 메시지는 무시 |
| `GITHUB_TOKEN` | pickle-dashboard 저장소 Contents 읽기·쓰기만 허용한 fine-grained 토큰 |
| `BOARD_REPORT_TOKEN` | 오이피클·부이가 보고할 때 쓸 임의 문자열 |
| `ANTHROPIC_API_KEY` | (선택) 있으면 클로드가 명령을 쪼개 분배. 사용량만큼 과금됩니다 |

선택값: `GITHUB_REPO`(기본 `wjdaudwns121-png/pickle-dashboard`), `GITHUB_BOARD_BRANCH`(기본 `ops-board`), `ANTHROPIC_MODEL`.

## 웹훅 연결 (한 번만)

환경변수를 저장하고 배포가 끝난 뒤 브라우저 주소창에 한 줄로 엽니다.

```
https://api.telegram.org/bot<봇토큰>/setWebhook?url=https://pickle-dashboard-b6os.netlify.app/.netlify/functions/telegram&secret_token=<TELEGRAM_WEBHOOK_SECRET>
```

`{"ok":true,...}`가 나오면 끝입니다. 봇을 그룹에 넣고, BotFather에서 `/setprivacy` → Disable로 바꿔야 그룹 메시지를 받습니다.

## 오이피클·부이의 보고 방법

작업을 마치면 아래 주소로 POST합니다(`Authorization: Bearer <BOARD_REPORT_TOKEN>`).

```
POST https://pickle-dashboard-b6os.netlify.app/.netlify/functions/report
{"id":"T-0001","status":"진행|완료|막힘","result":"한 줄 결과"}
```

URL 호출이 어려우면 사용자가 텔레그램에 `/완료 T-0001 결과`를 써도 됩니다.

## 안전장치

- 비밀 헤더가 맞는 텔레그램 요청만 처리하고, 지정한 사용자 ID의 메시지만 명령으로 받습니다.
- 게시판 원본은 `ops-board` 브랜치에만 있어 공개 사이트에 올라가지 않고, 쓰기 커밋에는 `[skip ci]`를 붙여 재배포를 막습니다.
- 대시보드의 공개 요약에는 건수와 제목만 나가고 결과 본문은 나가지 않습니다.
- 지시문에는 비밀번호·계정·주소 같은 민감정보를 쓰지 마세요.
