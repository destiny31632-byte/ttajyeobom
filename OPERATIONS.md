# 따져봄 운영

> **2026-12-17부터 새 글 자동 발행 중지 (운영자 결정).** 자세한 내용은 [EDITORIAL.md](EDITORIAL.md)에 있습니다. master에 push하면 바로 배포되므로 운영자 허락 없이 push하지 마세요.

## 명령

| 명령 | 하는 일 |
| --- | --- |
| `npm run dev` | 내 컴퓨터에서 미리 보기 |
| `npm run verify` | 빌드, 테스트, 페이지와 링크 검사, 무료 한도 검사. 실패하면 배포하지 않습니다 |
| `npm run gate -- <slug>` / `-- all --online` | 글 하나 / 모든 글과 출처 접속 검사 |
| `npm run publication:check` | 모든 글의 확인 기록과 유효기간, 발행 중지 규칙 검사 |
| `npm run assets:og` | 글과 계산기의 공유 이미지 다시 만들기. 제목을 바꾸면 실행합니다 |
| `npm run assets:brand` | 로고와 아이콘 다시 만들기 |
| `npm run sources:audit` | 출처 접속과 숫자 대조 보조 검사 |
| `npm run check:links` | 외부 링크 검사 |

검사가 통과했다고 글의 내용이 맞다는 뜻은 아닙니다. 조건과 의미는 원문을 읽고 대조해야 합니다.

## 계산기

- 계산식은 `src/lib/money/`와 `src/lib/electricity-estimate.mjs`에만 있습니다. 계산기와 글, 표가 모두 이 파일을 씁니다.
- 월급 계산은 2026년 근로소득 간이세액표(`tests/fixtures/withholding-table-2026.json`)와 맞는지 테스트합니다.
- 계산기를 더하려면 `src/config/calculators.ts`에 등록하고 `src/components/calc/`와 `src/pages/calc/`에 화면을 만듭니다.

해마다 고쳐야 하는 값:

| 때 | 고칠 것 | 파일 |
| --- | --- | --- |
| 12월~1월 | 4대보험 요율, 최저임금 | `src/lib/money/paycheck.mjs` |
| 2월 말 | 간이세액표 | `src/lib/money/paycheck.mjs`, 테스트 표 |
| 7월 | 국민연금 기준소득월액 상한과 하한 | `src/lib/money/paycheck.mjs` |
| 분기마다 | 전기 연료비조정단가 | `src/lib/electricity-estimate.mjs` |
| 요금이 바뀔 때 | 도시가스 단가 | `src/lib/money/gas.mjs` |
| 세법이 바뀔 때 | 연말정산 공제율과 한도 | `src/lib/money/year-end-tax.mjs` |

## 주소 이동

- `src/data/retired-posts.json`: 내린 글과 새 주소. 새 글로 대신할 수 있는 것만 옮기고, 원문은 `archive/posts/`에 있습니다.
- `scripts/build-redirects.mjs`: 빌드할 때 `_redirects`를 만듭니다. 없는 페이지로 보내면 빌드가 실패합니다.
- `worker/index.js`: `*.workers.dev`로 들어온 요청을 `https://ttajyeobom.com`의 같은 주소로 301 이동합니다.

글을 내릴 때는 파일을 `archive/posts/`로 옮기고 `retired-posts.json`에 `target`, `title`, `pubDate`를 적습니다. 글의 주소(slug)는 바꾸지 않습니다.

## 배포

`.github/workflows/deploy.yml`이 master push마다 설정 검사 → `verify` → `publication:check` → 온라인 글 검사 → Cloudflare 배포 → 실제 사이트 대조를 차례로 합니다. 하나라도 실패하면 배포하지 않습니다. 배포가 끝났다고 말하기 전에 실제 사이트에서 확인합니다.

저장소 변수: `SITE_URL`(https://ttajyeobom.com), `PUBLIC_CONTACT_EMAIL` 또는 `PUBLIC_CONTACT_URL`, `CLOUDFLARE_READY`, `CLOUDFLARE_FREE_CONFIRMED`, `EDITORIAL_ENABLED`(false로 둡니다). Cloudflare 인증 정보는 GitHub Secrets에만 둡니다.

## 예약 작업

- `.github/workflows/scheduled.yml`: 매일과 매주 글과 실제 사이트를 점검만 합니다. 글을 고치지 않습니다.
- `.github/workflows/editorial.yml`: 예전 자동 발행(외부 API). 예약을 없애고 GitHub에서도 사용 중지했습니다.
- Claude 클라우드 예약 작업 "따져봄 하루 2편 자동 글쓰기": 매일 오전 8시, 오후 8시(한국 시간). [automation/AUTOWRITE.md](automation/AUTOWRITE.md)를 따라 재확인 기한이 다가온 글을 고치고 새 글 1편을 써서 `claude/autowrite-*` 브랜치에 올립니다. 주제는 [automation/topics.json](automation/topics.json)에서 고릅니다. 실행 기록과 보고는 https://claude.ai/code/routines 에서 봅니다.
- `.github/workflows/autowrite.yml`: 그 브랜치를 master 위로 옮기고, 글·조사·확인 기록·공유 이미지·주제 목록 말고 다른 파일이 바뀌었으면 거부합니다. 공유 이미지를 나눔고딕으로 다시 만들고 배포와 같은 검사를 통과하면 master에 합친 뒤 배포를 시작합니다. 통과하지 못한 브랜치는 남겨 둡니다.
- 멈추기: 예약 작업은 https://claude.ai/code/routines 에서 끕니다. 자동 발행만 막으려면 `automation/config/publishing-freeze.json`의 `frozen`을 `true`로 바꿉니다.

## 호스팅과 비용

Cloudflare Workers 무료 플랜의 정적 파일 호스팅을 씁니다. 광고를 싣는 사이트라 Vercel Hobby는 쓰지 않습니다. 비용 기준은 [COSTS.md](COSTS.md)에 있습니다.
