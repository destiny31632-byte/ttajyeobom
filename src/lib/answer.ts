/** 답에서 형광펜을 칠할 첫 문장과 나머지를 나눕니다 (소수점은 문장 끝으로 보지 않음) */
export function splitFirstSentence(text: string): [string, string] {
  const m = text.trim().match(/^(.+?[.!?])\s+(.+)$/s);
  return m ? [m[1], m[2]] : [text.trim(), ''];
}
