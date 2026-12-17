import { getCollection, type CollectionEntry } from 'astro:content';
import { TfIdfIndex } from './shared/similarity';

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

export const categoryUrl = (slug: string) => `/category/${slug}/`;

export function lastModified(post: Post): Date {
  return post.data.updatedDate && post.data.updatedDate > post.data.pubDate ? post.data.updatedDate : post.data.pubDate;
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
