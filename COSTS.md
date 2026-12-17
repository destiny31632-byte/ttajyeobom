# 비용과 사용량 보호

2026-12-18 운영 상태 갱신. 목표는 도메인을 제외한 월 고정비 0원입니다.

| 구성 | 선택·현황 | 비용 보호 |
| --- | --- | --- |
| 소스·예약 점검 | GitHub 공개 저장소, 표준 Ubuntu runner 실행 확인 | 공개 저장소의 Actions 실행 분은 무료. 작업당 10~15분 제한, 동시 실행 방지. 서버 시험의 공식 자료·초안·검토 보고서를 Actions 산출물로7일 보관, 비밀값 제외 |
| 정적 호스팅 | Cloudflare Workers Static Assets 무료 플랜 배포 확인 | 정적 자산 요청 무료·무제한. 주소 이동용 Worker 1개(worker/index.js)가 문서 요청에만 실행되며 무료 한도는 하루 100,000회. 무료 플랜 정적 파일 20,000개 제한. 실제 배포 및 운영 페이지 검증 완료 |
| Vercel Hobby | 수익화 호스팅으로 사용하지 않음 | 비상업 전용이며 AdSense 포함 광고는 상업 이용으로 분류됨. 자동 유료 업그레이드 금지 |
| 외부 문장 생성 API | 2026-12-17부터 사용하지 않음 | 예약 발행을 껐고 `EDITORIAL_ENABLED=false`. 다시 켜기 전에 무료 상태를 새로 확인 |
| Azure 기존 VM | Azure for Students, Standard_B1s | 잔여 학생 크레딧 확인 불가. 메모리 여유 약 223MB, 기존 서비스 여러 개. 추가 배포하지 않음 |
| 도메인 | ttajyeobom.com 사용 중 | 해마다 갱신 비용이 듭니다 |
| DB·CMS | 없음 | 저장소 파일만 사용 |
| 글꼴 | Pretendard를 jsDelivr CDN에서 불러옴 | 무료. 개인정보처리방침에 적어 둠 |

글 작성은 2026-12-18부터 Claude 클라우드 예약 작업이 하루 두 번 합니다(Sonnet 5.5). 운영자의 Claude 요금제 사용량에서 빠지며, 별도 API 결제는 연결하지 않았습니다. 사용량이 모자라면 그 회차는 실행되지 않거나 멈춥니다. 자동 작성 글을 검사하고 합치는 `autowrite.yml`과 매일, 매주 점검은 공개 저장소 표준 runner 무료 조건을 사용합니다. 개발 작업과 콘텐츠 생성 API는 별개의 사용량입니다. Codex는 5시간·주간 잔여가 5% 미만이면 중단하며 리셋/추가 크레딧을 사용하지 않습니다. 조회가 안 되면 중단합니다.

외부 무료 작성 서비스를 연결하더라도 실패 시 유료 제공자로 전환하지 않습니다. 계정 로그인 또는 환경 변수 존재만으로 무료 과금 차단이 증명되지는 않습니다.

자료: [GitHub Actions billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions), [Cloudflare Static Assets](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/), [Cloudflare limits](https://developers.cloudflare.com/workers/platform/limits/), [Vercel 상업 이용 기준](https://vercel.com/docs/limits/fair-use-guidelines).

- 무료 정적 파일은 버전당20,000개, 파일당25MiB까지이며 `npm run verify`에서 한도 초과를 차단합니다. 2026-10-11 검증한122개/1.96MiB는 파일 준비 상태이고 계정의 무료 플랜 확인을 대신하지 않습니다. 근거: https://developers.cloudflare.com/workers/platform/limits/#static-assets

## 2026-10-10 전용 무료 작성 프로젝트
결제 미연결 무료 프로젝트 gen-lang-client-0349899722 확인. Gemini3.8Flash 입력·출력 무료(공식 가격 문서 확인), 계정 한도5RPM/250KTPM/20RPD. 공개 공식문서와 공개될 초안만 전달하며 개인정보와 비밀값을 프롬프트에 넣지 않는다. 무료 입력은 공급자 제품 개선에 이용될 수 있다. 호출 보호 하루4회·월124회, 요청당100,000토큰 예산 예약, 실패 차감·무재시도·유료대체 금지. 월정액 가입 없음. 확인30일 만료 시 중지. 오늘 시험4회 모두 기록했고 자동작성 활성화는 보류했다.
