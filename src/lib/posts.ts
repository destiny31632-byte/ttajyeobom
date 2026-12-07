import { getCollection, type CollectionEntry } from 'astro:content';
import { TfIdfIndex } from './shared/similarity';
import { readingMinutes } from './shared/korean';
import popularData from '../data/popular.json';
import clustersData from '../data/clusters.json';

export type Post = CollectionEntry<'posts'>;

let cache: Post[] | null = null;

/** 발행된 글 (최신순). 개발 서버에서는 초안도 함께 보여 줍니다. */
export async function getPublishedPosts(): Promise<Post[]> {
  if (cache && import.meta.env.PROD) return cache;
  const all = await getCollection('posts', ({ data }) => import.meta.env.DEV || !data.draft);
  cache = all.sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf());
  return cache;
}

export const postUrl = (post: Post | string) => `/posts/${typeof post === 'string' ? post : post.id}/`;

export function tagSlug(tag: string): string {
  return tag.trim().replace(/\s+/g, '-');
}

export const tagUrl = (tag: string) => `/tags/${encodeURIComponent(tagSlug(tag))}/`;

export const categoryUrl = (slug: string) => `/category/${slug}/`;

export function lastModified(post: Post): Date {
  return post.data.updatedDate && post.data.updatedDate > post.data.pubDate ? post.data.updatedDate : post.data.pubDate;
}

export function readingTime(post: Post): number {
  return readingMinutes(post.body ?? '');
}

export async function getTagCounts(): Promise<{ tag: string; count: number }[]> {
  const posts = await getPublishedPosts();
  const counts = new Map<string, number>();
  for (const p of posts) for (const t of p.data.tags) counts.set(t, (counts.get(t) ?? 0) + 1);
  return [...counts.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag, 'ko'));
}

/**
 * 태그 페이지를 만들고 본문에서 링크할 최소 글 수.
 * 글이 1개뿐인 태그는 페이지로 만들어도 내용이 없는 얇은 페이지가 되고
 * 크롤러 예산만 잡아먹으므로 링크하지 않고 페이지도 만들지 않습니다.
 */
export const TAG_MIN_POSTS = 2;

/** 실제로 페이지를 만들 태그 목록 (TAG_MIN_POSTS편 이상) */
export async function getIndexableTagCounts(): Promise<{ tag: string; count: number }[]> {
  return (await getTagCounts()).filter((t) => t.count >= TAG_MIN_POSTS);
}

/** 본문 태그가 링크할 수 있는지 (얇은 태그 페이지로 가는 링크를 막는 데 사용) */
export async function getLinkedTagSet(): Promise<Set<string>> {
  return new Set((await getIndexableTagCounts()).map((t) => t.tag));
}

/**
 * 같은 주제(태그가 실제로 2편 이상에 붙은 경우)로 묶이는 글.
 * cluster 값이 글마다 제각각이라 신뢰하기 어려워, 실제로 재사용되는 태그를 기준으로 연결합니다.
 */
export async function getTopicSiblings(post: Post, limit = 6): Promise<{ post: Post; shared: string[] }[]> {
  const posts = await getPublishedPosts();
  const linked = await getLinkedTagSet();
  const tags = new Set(post.data.tags.filter((t) => linked.has(t)));
  if (!tags.size) return [];
  return posts
    .filter((p) => p.id !== post.id)
    .map((p) => ({ post: p, shared: p.data.tags.filter((t) => tags.has(t)) }))
    .filter((x) => x.shared.length > 0)
    .sort((a, b) => b.shared.length - a.shared.length || b.post.data.pubDate.valueOf() - a.post.data.pubDate.valueOf())
    .slice(0, limit);
}

/** 카테고리 안에서 여러 글이 함께 쓰는 태그 (허브 링크용) */
export async function getCategoryTopicTags(categorySlug: string, limit = 8): Promise<{ tag: string; count: number }[]> {
  const posts = await getPublishedPosts();
  const counts = new Map<string, number>();
  for (const p of posts.filter((x) => x.data.category === categorySlug))
    for (const t of p.data.tags) counts.set(t, (counts.get(t) ?? 0) + 1);
  return [...counts.entries()]
    .filter(([, count]) => count >= 3)
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag, 'ko'))
    .slice(0, limit);
}

/** 이전 글(더 오래된 글) / 다음 글(더 최신 글) */
export async function getPrevNext(post: Post): Promise<{ prev?: Post; next?: Post }> {
  const posts = await getPublishedPosts();
  const i = posts.findIndex((p) => p.id === post.id);
  if (i === -1) return {};
  return { next: posts[i - 1], prev: posts[i + 1] };
}

let index: TfIdfIndex | null = null;
let indexKey = '';

function docText(p: Post): string {
  const d = p.data;
  return [d.title, d.title, d.description, d.targetQuery, ...d.secondaryQueries, ...d.tags, d.cluster].join(' ');
}

function getIndex(posts: Post[]): TfIdfIndex {
  const key = posts.map((p) => p.id).join('|');
  if (index && key === indexKey) return index;
  index = new TfIdfIndex(3);
  for (const p of posts) index.add(p.id, docText(p));
  indexKey = key;
  return index;
}

/**
 * 관련 글: 같은 주제 묶음(cluster) > 같은 카테고리 > 겹치는 태그 > 텍스트 유사도 순으로 가중치.
 * 키워드 하나가 같다는 이유만으로 연결되지 않도록 최소 점수를 둡니다.
 */
export async function getRelatedPosts(post: Post, limit = 4): Promise<Post[]> {
  const posts = await getPublishedPosts();
  const idx = getIndex(posts);
  const tags = new Set(post.data.tags);
  return posts
    .filter((p) => p.id !== post.id)
    .map((p) => {
      const sharedTags = p.data.tags.filter((t) => tags.has(t)).length;
      const score =
        (p.data.cluster === post.data.cluster ? 3 : 0) +
        (p.data.category === post.data.category ? 1.2 : 0) +
        sharedTags * 0.8 +
        idx.similarity(post.id, p.id) * 5;
      return { p, score };
    })
    .filter((x) => x.score >= 1.6)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.p);
}

/** 인기 글: Search Console 클릭 데이터가 있으면 그 순서, 없으면 추천(featured) 글 */
export async function getPopularPosts(limit = 5): Promise<{ posts: Post[]; basis: 'search' | 'featured' }> {
  const posts = await getPublishedPosts();
  const bySlug = new Map(posts.map((p) => [p.id, p]));
  const ranked = (popularData.slugs ?? []).map((s: string) => bySlug.get(s)).filter(Boolean) as Post[];
  if (ranked.length >= 3) return { posts: ranked.slice(0, limit), basis: 'search' };
  const featured = posts.filter((p) => p.data.featured);
  const rest = posts.filter((p) => !p.data.featured);
  return { posts: [...featured, ...rest].slice(0, limit), basis: 'featured' };
}

export interface Cluster {
  id: string;
  name: string;
  category: string;
  description: string;
}

export function getClusters(): Cluster[] {
  return clustersData as Cluster[];
}

export function clusterName(id: string): string {
  return getClusters().find((c) => c.id === id)?.name ?? id;
}
