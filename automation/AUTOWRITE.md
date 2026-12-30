# 자동 글쓰기 지침

이 문서는 매일 오전 8시와 오후 8시(한국 시간)에 도는 Claude 클라우드 예약 작업이 따르는 지침이에요. 2026-12-18 운영자가 하루 2편 자동 발행을 정했어요.

운영자는 글을 미리 읽지 않아요. 아래 검사를 통과해 push한 글은 GitHub Actions가 같은 검사를 한 번 더 돌린 뒤 곧바로 사이트에 올려요. 그러니 **틀린 글을 올리는 것보다 아무것도 올리지 않는 편이 나아요.** 확인하지 못한 사실은 쓰지 않아요.

한 번 실행할 때 할 일은 이 순서예요.

1. 준비
2. 재확인 기한이 다가온 글 고치기 (최대 2편)
3. 새 글 1편 쓰기
4. 검사
5. push
6. 보고

## 1. 준비

1. `node -v`가 24로 시작해야 해요. 클라우드 환경은 기본이 Node 22라서, 명령마다 앞에 `export NVM_DIR=/opt/nvm; source $NVM_DIR/nvm.sh; nvm use 24 >/dev/null;`를 붙여요. 그래도 24가 안 되면 작업을 멈추고 보고해요.
2. `npm ci`
3. 오늘 날짜와 시각을 `TZ=Asia/Seoul date '+%Y-%m-%d %H:%M'`로 확인해요. 글의 "올해", "이번 연말정산"은 이 날짜를 기준으로 정해요. 2027년 1~2월에 하는 연말정산은 2026년에 번 돈을 정산하는 거예요.
4. 먼저 읽을 파일: `EDITORIAL.md`, `automation/config/style-guide.md`, 이 문서. 그리고 기존 글 두 편(`src/content/posts/` 안의 연말정산 글 하나와 화제 검증 글 하나)과 그 조사 기록(`automation/research/<slug>.json`)을 읽고 형식과 말투를 맞춰요.

## 2. 재확인 기한이 다가온 글

`npm run -s review:due -- 7`은 7일 안에 확인 기한이 끝나는 글을 보여 줘요. 기한이 지난 글이 하나라도 있으면 배포 전체가 막혀요. 그러니 새 글보다 먼저, 기한이 가까운 순서로 최대 2편을 다시 확인해요.

1. 그 글의 조사 기록에 있는 사실마다 `sourceUrl`을 WebFetch로 다시 열어 값이 그대로인지 봐요.
2. 바뀐 게 있으면 본문, 조사 기록, `updatedDate`를 고쳐요. 계산도 다시 해요.
3. 바뀐 게 없으면 본문은 그대로 두고 `reviewBy`만 다음 확인일로 옮겨요. 조사 기록의 `checkedAt`과 각 사실의 `asOf`를 오늘로 바꿔요.
4. 원문을 열 수 없거나 확인이 안 되는 사실은 본문에서 "확인되지 않았어요"라고 고쳐 쓰고, `reviewBy`를 2주 안으로 잡아요. 확인한 척 날짜만 바꾸지 않아요.
5. 4절의 검사를 거쳐 확인 기록을 새로 남겨요.

## 3. 새 글 1편

### 주제 고르기

`automation/topics.json`의 `topics`에서 고르는 기준이에요.

- `status`가 `todo`이고, 오늘이 `from`부터 `until` 사이인 것만 봐요.
- 그중 `priority` 숫자가 가장 작은 것을 골라요. 같으면 목록에서 앞에 있는 것을 골라요.
- 같은 `targetQuery`나 같은 질문에 답하는 글이 이미 `src/content/posts/`에 있으면 `status`를 `skip`으로 바꾸고 이유를 `note`에 적은 뒤 다음 주제로 가요.
- 조사해 보니 공식 원문으로 답을 확인할 수 없으면 `status`를 `blocked`로 바꾸고 이유를 적은 뒤 다음 주제로 가요. 한 번 실행에서 주제는 세 개까지만 시도해요. 접속 오류 때문에 못 쓴 주제는 `blocked`가 아니라 `todo`로 두고 `note`에만 적어요.
- 글을 다 쓰면 그 주제의 `status`를 `done`으로, `slug`에 글 주소를 적어요.

`todo`가 8개보다 적게 남았으면 글을 다 쓴 뒤 새 주제 8개를 목록 끝에 붙여요. 기준은 이래요.

- `EDITORIAL.md`의 "무엇을 쓰나"를 모두 만족해요.
- WebSearch로 사람들이 실제로 많이 묻는 질문인지 확인해요. 화제 검증은 유튜브나 커뮤니티에서 도는 돈 이야기 중 계산으로 판정할 수 있는 것만 골라요. 특정 사람이나 채널을 지목하지 않아요.
- 시기를 타는 주제는 `from`과 `until`을 그 시기에 맞춰요. 예: 근로장려금은 5월, 건강보험료 정산은 4월.

### 조사

- 원문 우선순위: 법령(law.go.kr), 국세청, 고용노동부, 국민건강보험공단, 국민연금공단, 한국전력, 지자체와 가스회사 요금표, 정부 보도자료(korea.kr). 언론 기사는 원문을 찾을 수 없는 보조 사실에만, 한 글에 두 개까지 써요.
- WebSearch로 찾고, 원문은 **아래 '원문 읽기' 도구로 직접 열어** 확인해요. 열어 보지 못한 페이지의 내용은 사실로 쓰지 않아요. 검색 결과 요약만 보고 숫자를 옮기지 않아요.
### 원문 읽기

WebFetch는 내용을 요약해서 돌려주고, 법령정보센터처럼 화면 틀만 돌려줄 때도 있어요. 그래서 원문 확인과 `evidence` 옮기기는 이 도구로 해요.

```
python3 automation/cli/source_text.py <URL> --grep '찾을 말' --context 1
```

- 법령 조문은 이 주소로 열어요. 조 번호 4자리와 '의' 번호 2자리를 붙여요. 예: 제59조의4 → `005904`, 제137조 → `013700`.
  `https://www.law.go.kr/LSW/lsLinkProc.do?lsNm=<법령 이름>&joNo=<6자리>&mode=11`
  시행령은 `lsNm=소득세법 시행령`처럼 써요. 부칙은 조문 페이지에 나오지 않으니, 개정 내용은 정부 보도자료나 개정 이유를 함께 봐요.
- 정부 보도자료(korea.kr, nts.go.kr)는 본문이 첨부파일에 있어요. 먼저 `--links 'download|hwpx|pdf'`로 첨부 주소를 찾고, **HWPX** 주소를 이 도구로 열어요. HWPX가 없으면 PDF를 쓰는데, PDF는 먼저 `pip install pypdf`를 해요. 옛 HWP는 읽지 못해요.
- 인증서나 접속 오류가 나면 `curl -sL -A 'Mozilla/5.0' '<URL>' -o /tmp/src`로 받은 뒤 `python3 automation/cli/source_text.py /tmp/src --grep '…'`처럼 파일 경로를 넣어요.
- 이 도구가 보여 준 글자에서 `evidence`를 그대로 복사해요. WebFetch 요약을 `evidence`로 쓰지 않아요.
- 같은 주소를 간격을 두고 여섯 번까지 다시 열어 봐요(법령정보센터는 열렸다 끊기는 일이 잦아요). 그래도 열리지 않으면 그날은 그 주제를 쓰지 않고, 국세청 자료가 필요한 주제보다 법령 조문과 저장소 계산 코드만으로 쓸 수 있는 주제를 먼저 골라요. 원문이 열리는데도 답을 확인할 수 없을 때만 그 주제를 `blocked`로 해요. 이유에는 시도한 주소와 오류를 적어요.

### 조사 기록

- `automation/research/<slug>.json`을 기존 조사 기록과 같은 형식으로 만들어요.
  - `slug`, `checkedAt`(지금 시각), `facts`, `calculations`, `watch`
  - `facts`는 10개 이상이에요. 각 사실에 `claim`, `value`, `sourceUrl`, `evidence`, `asOf`를 넣어요.
  - `evidence`에는 원문의 짧은 구절(200자 이내)을 **그대로** 옮겨요.
  - `calculations`에는 본문에 나오는 모든 계산의 식, 가정, 결과 숫자를 넣어요.
- 원문끼리 숫자가 다르면 어느 쪽이 맞는지 근거를 찾아요. 정할 수 없으면 그 주제는 `blocked`예요.
- 정부안, 국회 통과, 공포, 시행을 나눠요. 국회를 통과했지만 공포를 확인하지 못했으면 글에 그렇게 써요.
- 법 조문 본문만 보면 부칙의 경과 규정을 놓칠 수 있어요. 예: 자녀세액공제 나이는 본문이 13세 이상이지만 부칙에서 2026년분은 9세 이상이에요. 원문이 기존 글과 다르게 보이면 그 글의 조사 기록(`automation/research/<slug>.json`)을 먼저 읽고, 그래도 다를 때만 보고해요.

### 쓰기

- `EDITORIAL.md`와 `automation/config/style-guide.md`를 그대로 따라요. 해요체, 답이 먼저, 한 사람을 정해 끝까지 계산해요.
- 주소(slug)는 영어 소문자와 하이픈으로, 검색어의 뜻을 담아 만들어요. 예: `dual-income-couple-year-end-tax-split`
- front matter에 넣는 것
  - `title`, `description`, `pubDate`(지금 시각, `+09:00`), `category`, `tags`(2~5개), `cluster`, `targetQuery`
  - `ymyl`: 세금·월급 글은 `medium`, 생활비 글은 `low`
  - `volatility`: 요율이나 단가가 곧 바뀌면 `high`, 올해 연말정산 글은 `medium`, 법에 오래 정해진 내용은 `low`
  - `reviewBy`: 다음에 숫자가 바뀔 수 있는 날. 모르면 `volatility`에 맞춰 30일, 90일, 180일 안으로
  - `answer`, `summary`, 관련 계산기가 있으면 `calculator`, 화제 검증이면 `verdict`
  - `ogImage: /images/og/<slug>.png`
  - `generation: { method: ai-assisted, model: <지금 모델 ID> }`
  - `sources`: 본문 근거가 된 원문. `type`은 기존 글처럼 `government`, `official`, `primary`, `press` 중 하나
- 계산은 손으로 하지 않아요. 월급, 연말정산, 연차수당, 전기, 가스 계산은 `src/lib/money/*.mjs`와 `src/lib/` 아래 계산 코드를 `node --input-type=module -e`로 불러 계산해서 사이트 계산기와 숫자를 맞춰요. 그 밖의 계산도 node로 돌려요. 반올림 기준은 본문에 적어요.
- 본문에서 관련 있는 기존 글 2~3편과 계산기(`/calc/<이름>/`)를 자연스럽게 링크해요.
- 하지 않는 것: 상품·쿠팡 링크, `ogImage` 말고 다른 이미지, 특정 사람이나 채널 지목, 겪지 않은 경험, 지어낸 독자 사례, 투자 추천, 의료 판단.

## 4. 검사

순서대로 돌리고 모두 통과해야 해요.

1. `npm run assets:og -- <slug>` (재확인한 글도 함께)
2. `npm run -s gate -- <slug> --online`: ✖가 하나도 없어야 해요. △도 하나씩 읽고 고칠 수 있으면 고쳐요. "숫자 근거 확인" △는 그 숫자를 `calculations`에 남기면 사라져요.
3. 직접 점검
   - 본문의 숫자를 하나씩 조사 기록과 대조해요.
   - `style-guide.md`의 "쓰지 않는 말"을 grep으로 찾아 없애요.
   - "~합니다", "~이다"가 섞였는지 봐요.
4. 확인 기록: `npm run -s review:record -- <slug> --reviewer "Claude (자동 작성·검수, <모델 ID>)" --method "<무엇을 어떻게 대조했는지 한두 문장>"`
   - 확인 기록은 본문과 조사 기록의 해시를 담아요. 그 뒤에 글을 고치면 이 단계를 다시 해요.
5. `npm run verify`
6. `npm run publication:check`

실패하면 고쳐서 다시 돌려요. 두 번 고쳐도 통과하지 못하면 그 글은 올리지 않아요.

## 5. push

- 고쳐도 되는 파일은 이것뿐이에요: `src/content/posts/*.md`, `automation/research/*.json`, `automation/reviews/*.json`, `public/images/og/*.png`, `automation/topics.json`. 다른 파일이 하나라도 바뀌면 GitHub Actions가 전부 거부해요. 계산기, 화면, 설정, 이 문서는 고치지 않아요.
- 글을 지우거나 주소를 바꾸지 않아요.
- 커밋 메시지: `autowrite: <새 글 제목>`. 재확인한 글이 있으면 다음 줄에 적어요.
- `git push origin HEAD:claude/autowrite-<YYYYMMDD>-<HHMM>` (한국 시간)
- push하면 GitHub Actions의 "Publish auto-written post"가 같은 검사를 다시 돌려요. 통과하면 master에 합치고 배포해요. 기다릴 필요는 없어요.

새 글을 올리지 못했어도 `topics.json`의 `skip`, `blocked` 표시나 재확인한 글은 위 방법으로 push해요. 그래야 다음 실행이 같은 주제를 다시 고르지 않아요.

올리지 못한 새 글 작업은 이렇게 남겨요. 이 브랜치는 자동 발행되지 않아요.

1. 발행할 것(재확인한 글, `topics.json`)만 먼저 커밋해서 위의 `claude/autowrite-…` 브랜치로 push해요.
2. 그다음 초안 파일을 커밋해서 `git push origin HEAD:claude/draft-<YYYYMMDD>-<HHMM>`로 push해요.

## 6. 보고

마지막 메시지는 한국어로 짧게 써요.

- 새 글 제목과 주소(`https://ttajyeobom.com/posts/<slug>/`)
- 다시 확인한 글과 바뀐 내용
- 건너뛰거나 막힌 주제와 그 이유
- 운영자가 손봐야 할 것. 예: 전기요금 단가가 바뀌어 계산기를 고쳐야 함

## 계산기나 화면을 고쳐야 할 때

요금 단가나 세율이 바뀌어 계산기(`src/lib/money/`, `src/components/calc/`)를 고쳐야 하면 고치지 않아요. 보고에 적고, 그 숫자에 기대는 새 글은 쓰지 않아요.

## 멈추는 방법 (운영자용)

- 예약 작업 끄기: https://claude.ai/code/routines 에서 해당 작업을 끄기
- 자동 발행만 막기: `automation/config/publishing-freeze.json`의 `frozen`을 `true`로, `since`를 멈춘 시각으로 바꾸기. 그 뒤에 쓴 새 글은 검사에서 막혀요.
