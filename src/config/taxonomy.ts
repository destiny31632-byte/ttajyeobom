// 카테고리/작성자처럼 사이트와 자동화 파이프라인이 함께 쓰는 순수 데이터.
// (import.meta.env 를 쓰지 않으므로 Node 스크립트에서도 그대로 import 가능)

export interface Category {
  slug: string;
  name: string;
  shortName: string;
  description: string;
  /** 파이프라인이 주제를 분류할 때 참고하는 키워드 */
  keywords: string[];
  /** 광고 친화도 기본값 (0~1) */
  adFriendliness: number;
}

export const CATEGORIES: Category[] = [
  {
    slug: 'pay',
    name: '월급·회사',
    shortName: '월급',
    description: '월급에서 빠지는 4대보험, 수습 급여, 연차수당, 퇴사할 때 정산까지. 회사에서 받을 돈을 계산해요.',
    keywords: ['월급', '실수령액', '4대보험', '최저임금', '연차', '퇴사', '퇴직금', '수습'],
    adFriendliness: 0.9,
  },
  {
    slug: 'tax',
    name: '연말정산',
    shortName: '연말정산',
    description: '카드, 월세, 부양가족, 연금저축. 공제마다 조건이 되는지, 세금이 얼마나 줄어드는지 계산해요.',
    keywords: ['연말정산', '소득공제', '세액공제', '환급', '경정청구', '기부금', '의료비', '교육비'],
    adFriendliness: 0.9,
  },
  {
    slug: 'bills',
    name: '공과금·난방비',
    shortName: '공과금',
    description: '전기, 가스, 자동차세 고지서가 어떻게 계산되는지 풀어 보고 줄일 수 있는 부분을 찾아요.',
    keywords: ['전기요금', '가스요금', '난방비', '자동차세', '누진제', '고지서'],
    adFriendliness: 0.9,
  },
  {
    slug: 'check',
    name: '화제 검증',
    shortName: '검증',
    description: '돈 아낀다고 소문난 방법이 정말 맞는지, 공식 자료와 계산으로 확인해요.',
    keywords: ['사실', '진짜', '소문', '꿀팁', '검증'],
    adFriendliness: 0.85,
  },
];

export const CATEGORY_SLUGS = CATEGORIES.map((c) => c.slug) as [string, ...string[]];

export function getCategory(slug: string): Category | undefined {
  return CATEGORIES.find((c) => c.slug === slug);
}

export interface Author {
  id: string;
  name: string;
  role: string;
  shortBio: string;
  bio: string[];
  focus: string[];
}

// 작성자 정보는 사실만 적습니다. 실명/사진/경력은 운영자가 직접 알려 준 내용으로만 추가하세요.
export const AUTHORS: Record<string, Author> = {
  editor: {
    id: 'editor',
    name: '따져봄 운영자',
    role: '개인 운영자',
    shortBio:
      '주제를 정하고 글을 공개할지 결정해요. 자료 정리, 초안, 계산 검산에는 AI 도구(Claude)를 써요. 세무사나 노무사는 아니에요.',
    bio: [
      '따져봄은 한 사람이 운영해요. 어떤 주제를 다룰지, 글을 공개할지, 틀린 글을 어떻게 고칠지 정하고 책임져요.',
      '자료를 모아 정리하고 초안을 쓰고 계산을 검산하는 일에는 AI 도구(Claude)를 써요. 세율, 요율, 요금 단가는 법령과 공공기관 안내에서 가져오고, 글 끝에 출처와 확인한 날짜를 적어요.',
      '운영자는 세무사나 노무사가 아니에요. 글과 계산기는 일반적인 조건으로 계산한 참고 자료예요. 사정이 복잡하면 국세상담센터(126)나 고용노동부(1350)에 확인하는 편이 안전해요.',
    ],
    focus: ['월급과 4대보험', '연말정산', '전기·가스요금', '생활비 소문 검증'],
  },
};

export const DEFAULT_AUTHOR_ID = 'editor';

export type YmylLevel = 'none' | 'low' | 'medium' | 'high';
export const YMYL_LEVELS: [YmylLevel, ...YmylLevel[]] = ['none', 'low', 'medium', 'high'];

export const SOURCE_TYPES = [
  'government',
  'official',
  'primary',
  'press',
  'expert',
  'reference',
] as const;
export type SourceType = (typeof SOURCE_TYPES)[number];

export const SOURCE_TYPE_LABELS: Record<SourceType, string> = {
  government: '정부·공공기관',
  official: '공식 문서',
  primary: '원자료',
  press: '언론 보도',
  expert: '전문 매체',
  reference: '참고 자료',
};

export const IMAGE_KINDS = ['own-chart', 'own-diagram', 'commons', 'public-domain', 'cc', 'official'] as const;

/** 상업적 사이트에서 쓸 수 있는 라이선스만 허용 (NC/ND 제외) */
export const ALLOWED_IMAGE_LICENSES = [
  'CC0',
  'CC0 1.0',
  'Public domain',
  'PD',
  'CC BY 2.0',
  'CC BY 2.5',
  'CC BY 3.0',
  'CC BY 4.0',
  'CC BY-SA 2.0',
  'CC BY-SA 2.5',
  'CC BY-SA 3.0',
  'CC BY-SA 4.0',
  'KOGL Type 1',
  '자체 제작 (CC BY 4.0)',
];
