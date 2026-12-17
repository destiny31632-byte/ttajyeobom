// 계산기 목록. 첫 화면, 계산기 모음, 글, 사이트맵이 함께 씁니다.
export type CalculatorId = 'salary' | 'year-end-tax' | 'annual-leave' | 'electricity' | 'heater' | 'gas';

export interface Calculator {
  id: CalculatorId;
  href: string;
  /** 검색 결과와 제목에 쓰는 이름 */
  name: string;
  /** 사람들이 실제로 묻는 말 */
  question: string;
  description: string;
  /** 글에서 계산기로 보내는 버튼 문구 */
  cta: string;
  updated: string;
}

export const CALCULATORS: Calculator[] = [
  {
    id: 'salary',
    href: '/calc/salary/',
    name: '월급 실수령액 계산기',
    question: '내 월급, 통장에는 얼마 들어올까?',
    description: '세전 월급이나 연봉을 넣으면 4대보험과 세금을 빼고 실제로 받는 돈을 보여 줘요. 2026년과 2027년을 비교할 수 있어요.',
    cta: '내 월급으로 계산하기',
    updated: '2026-12-18',
  },
  {
    id: 'year-end-tax',
    href: '/calc/year-end-tax/',
    name: '연말정산 환급금 계산기',
    question: '연말정산, 돌려받을까 더 낼까?',
    description: '총급여와 카드, 월세, 연금저축 금액을 넣으면 2026년 귀속 연말정산 결과를 어림잡아 볼 수 있어요.',
    cta: '내 환급금 계산하기',
    updated: '2026-12-18',
  },
  {
    id: 'annual-leave',
    href: '/calc/annual-leave/',
    name: '연차수당 계산기',
    question: '안 쓴 연차, 돈으로 얼마일까?',
    description: '월 통상임금과 남은 연차 일수로 하루치 금액과 받을 연차수당을 계산해요.',
    cta: '내 연차수당 계산하기',
    updated: '2026-12-18',
  },
  {
    id: 'electricity',
    href: '/calc/electricity/',
    name: '전기요금 계산기',
    question: '이번 달 전기요금, 얼마 나올까?',
    description: '한 달 사용량(kWh)을 넣으면 누진제를 적용한 주택용 전기요금을 항목별로 나눠 보여 줘요.',
    cta: '우리 집 전기요금 계산하기',
    updated: '2026-12-18',
  },
  {
    id: 'heater',
    href: '/calc/heater/',
    name: '난방기 전기요금 계산기',
    question: '난방기를 켜면 요금이 얼마나 더 나올까?',
    description: '난방기 소비전력과 쓰는 시간을 넣으면 누진 구간까지 반영해 한 달에 늘어나는 전기요금을 계산해요.',
    cta: '난방기 요금 계산하기',
    updated: '2026-12-18',
  },
  {
    id: 'gas',
    href: '/calc/gas/',
    name: '가스요금 계산기',
    question: '가스 100㎥ 쓰면 얼마일까?',
    description: '도시가스 사용량(㎥)으로 청구액을 계산하고, 청구액으로 사용량을 거꾸로 찾을 수 있어요. 서울 주택용 기준이에요.',
    cta: '우리 집 가스요금 계산하기',
    updated: '2026-12-18',
  },
];

export const getCalculator = (id: string): Calculator | undefined => CALCULATORS.find((c) => c.id === id);
