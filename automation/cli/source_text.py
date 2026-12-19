"""원문 페이지나 첨부파일을 받아 글자 그대로의 텍스트로 보여 줍니다.

WebFetch는 요약을 돌려주거나, 법령정보센터처럼 화면 틀만 돌려줄 때가 있습니다.
조사 기록의 evidence는 이 도구가 보여 주는 원문에서 그대로 옮깁니다.

사용:
  python3 automation/cli/source_text.py <URL> [--grep 정규식] [--context 2] [--links 정규식] [--max 8000]

- HTML: 스크립트를 빼고 본문 글자만 보여 줍니다.
- HWPX(정부 보도자료 첨부): 압축을 풀어 본문 글자를 보여 줍니다.
- PDF: pypdf나 pdftotext가 있으면 글자를 뽑습니다. 없으면 `pip install pypdf`를 먼저 해요.
- HWP(옛 한글 파일): 읽지 못합니다. 같은 자료의 HWPX나 PDF 링크를 쓰세요.
- --links: 페이지의 링크 중 글자나 주소가 정규식에 맞는 것을 보여 줍니다(첨부파일 찾기).
표준 라이브러리만 씁니다.
"""
from __future__ import annotations

import argparse
import html
import io
import os
import re
import shutil
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import zipfile
from html.parser import HTMLParser

UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36'
LIMIT = 30 * 1024 * 1024
BLOCK = re.compile(r'(?i)</?(p|div|br|li|tr|h[1-6]|table|section|article|dd|dt|pre|blockquote)\b[^>]*>')


def fetch(url: str) -> tuple[bytes, str, str]:
    # 한글이 들어간 주소(예: law.go.kr/법령/소득세법)도 받을 수 있게 퍼센트 인코딩합니다.
    url = urllib.parse.quote(url, safe=":/?&=%#+,;@!$*'()~[]")
    req = urllib.request.Request(url, headers={'User-Agent': UA, 'Accept-Language': 'ko-KR,ko;q=0.9'})
    last = None
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=40) as res:
                data = res.read(LIMIT + 1)
                if len(data) > LIMIT:
                    raise SystemExit('파일이 30MB보다 커서 읽지 않았어요.')
                return data, res.headers.get('Content-Type', ''), res.geturl()
        except urllib.error.HTTPError as err:
            if err.code < 500:
                raise SystemExit(f'원문 서버가 {err.code}로 거절했어요: {url}')
            last = err
        except (urllib.error.URLError, TimeoutError, ConnectionError) as err:
            last = err
        time.sleep(3 * (attempt + 1))
    raise SystemExit(f'세 번 시도했지만 원문을 받지 못했어요({last}): {url}')


def decode(data: bytes, content_type: str) -> str:
    m = re.search(r'charset=([\w-]+)', content_type, re.I) or re.search(rb'charset=["\']?([\w-]+)', data[:4000], re.I)
    names = [m.group(1).decode() if isinstance(m.group(1), bytes) else m.group(1)] if m else []
    for name in names + ['utf-8', 'cp949']:
        try:
            return data.decode(name)
        except (LookupError, UnicodeDecodeError):
            continue
    return data.decode('utf-8', errors='replace')


def html_text(page: str) -> str:
    page = re.sub(r'(?is)<(script|style|noscript)[^>]*>.*?</\1>', ' ', page)
    page = re.sub(r'(?s)<!--.*?-->', ' ', page)
    page = BLOCK.sub('\n', page)
    text = html.unescape(re.sub(r'<[^>]+>', ' ', page))
    lines = (re.sub(r'[ \t\r\f\v\u00a0]+', ' ', line).strip() for line in text.split('\n'))
    return '\n'.join(line for line in lines if line)


def hwpx_text(data: bytes) -> str:
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        sections = sorted(n for n in z.namelist() if re.match(r'Contents/section\d+\.xml$', n))
        if not sections:
            raise SystemExit('HWPX 안에서 본문(Contents/section*.xml)을 찾지 못했어요.')
        out = []
        for name in sections:
            xml = z.read(name).decode('utf-8', errors='replace')
            for para in re.split(r'</(?:\w+:)?p>', xml):
                words = re.findall(r'<(?:\w+:)?t(?:\s[^>]*)?>(.*?)</(?:\w+:)?t>', para, re.S)
                line = html.unescape(''.join(re.sub(r'<[^>]+>', '', w) for w in words)).strip()
                if line:
                    out.append(line)
        return '\n'.join(out)


def pdf_text(data: bytes) -> str:
    try:
        from pypdf import PdfReader  # type: ignore
        return '\n'.join((page.extract_text() or '') for page in PdfReader(io.BytesIO(data)).pages)
    except ImportError:
        pass
    if shutil.which('pdftotext'):
        res = subprocess.run(['pdftotext', '-layout', '-', '-'], input=data, capture_output=True, timeout=120)
        return res.stdout.decode('utf-8', errors='replace')
    raise SystemExit('PDF를 읽으려면 먼저 `pip install pypdf`를 실행해요. 같은 자료의 HWPX가 있으면 그쪽이 더 정확해요.')


class Links(HTMLParser):
    def __init__(self, base: str):
        super().__init__()
        self.base, self.href, self.buf, self.found = base, None, [], []

    def handle_starttag(self, tag, attrs):
        if tag == 'a':
            self.href, self.buf = dict(attrs).get('href'), []

    def handle_data(self, data):
        if self.href is not None:
            self.buf.append(data)

    def handle_endtag(self, tag):
        if tag == 'a' and self.href:
            text = re.sub(r'\s+', ' ', ''.join(self.buf)).strip()
            self.found.append((text, urllib.parse.urljoin(self.base, html.unescape(self.href))))
            self.href = None


def main() -> None:
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8')
    ap = argparse.ArgumentParser(description='원문을 글자 그대로 보여 줍니다.')
    ap.add_argument('url', help='원문 주소. curl로 받아 둔 파일 경로도 돼요')
    ap.add_argument('--grep', help='이 정규식에 맞는 줄만 보여 줘요')
    ap.add_argument('--context', type=int, default=1, help='--grep 앞뒤로 보여 줄 줄 수')
    ap.add_argument('--links', help='링크 글자나 주소가 이 정규식에 맞는 것을 보여 줘요')
    ap.add_argument('--max', type=int, default=8000, help='최대 글자 수')
    args = ap.parse_args()

    if os.path.isfile(args.url):
        with open(args.url, 'rb') as fh:
            data, ctype, final = fh.read(LIMIT + 1), '', args.url
    else:
        data, ctype, final = fetch(args.url)
    if data[:2] == b'PK':
        kind, text = 'HWPX', hwpx_text(data)
    elif data[:4] == b'%PDF':
        kind, text = 'PDF', pdf_text(data)
    elif data[:8] == b'\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1':
        raise SystemExit('옛 한글(HWP) 파일이라 읽지 못해요. 같은 자료의 HWPX나 PDF 링크를 쓰세요.')
    else:
        page = decode(data, ctype)
        if args.links:
            parser = Links(final)
            parser.feed(page)
            pat = re.compile(args.links, re.I)
            seen = set()
            for text, href in parser.found:
                if (pat.search(text) or pat.search(href)) and (text, href) not in seen:
                    seen.add((text, href))
                    print(f'{text or "(글자 없음)"}\t{href}')
            return
        kind, text = 'HTML', html_text(page)

    print(f'[{kind}] {final} · {len(text):,}자')
    if args.grep:
        lines = text.split('\n')
        pat = re.compile(args.grep)
        hits = [i for i, line in enumerate(lines) if pat.search(line)]
        if not hits:
            print('맞는 줄이 없어요.')
        shown = set()
        for i in hits:
            for j in range(max(0, i - args.context), min(len(lines), i + args.context + 1)):
                if j not in shown:
                    shown.add(j)
                    print(f'{j + 1}: {lines[j][:1500]}')
            print('---')
        return
    print(text[: args.max])
    if len(text) > args.max:
        print(f'\n… 이하 {len(text) - args.max:,}자 생략. --grep이나 --max를 쓰세요.')


if __name__ == '__main__':
    main()
