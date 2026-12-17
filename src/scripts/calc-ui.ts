// 계산기 화면 공통: 쉼표 넣기, 한글로 읽기, 입력할 때마다 다시 계산
export const won = (n: number): string => `${Math.round(n).toLocaleString('ko-KR')}원`;
export const minus = (n: number): string => (n > 0 ? `−${Math.round(n).toLocaleString('ko-KR')}` : '0');

/** 3215000 → "321만 5,000원" */
export function readWon(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return '';
  const eok = Math.floor(n / 1e8);
  const man = Math.floor((n % 1e8) / 1e4);
  const rest = Math.floor(n % 1e4);
  const parts = [eok && `${eok.toLocaleString('ko-KR')}억`, man && `${man.toLocaleString('ko-KR')}만`, rest && rest.toLocaleString('ko-KR')].filter(Boolean);
  return `${parts.join(' ')}${rest ? '원' : ' 원'}`;
}

type Control = HTMLInputElement | HTMLSelectElement;

export class CalcForm {
  form: HTMLFormElement;
  constructor(form: HTMLFormElement) {
    this.form = form;
  }

  /** 빈 칸은 NaN 이 아니라 fallback 으로 읽습니다 */
  num(name: string, fallback = 0): number {
    const el = this.form.elements.namedItem(name) as Control | RadioNodeList | null;
    const raw = (el && 'value' in el ? el.value : '').replace(/[^\d.]/g, '');
    return raw === '' ? fallback : Number(raw);
  }
  value(name: string): string {
    const el = this.form.elements.namedItem(name) as Control | RadioNodeList | null;
    return el && 'value' in el ? el.value : '';
  }
  set(key: string, text: string): void {
    this.form.querySelectorAll<HTMLElement>(`[data-out="${key}"]`).forEach((el) => {
      if (el.textContent !== text) el.textContent = text;
    });
  }
  show(key: string, visible: boolean): void {
    this.form.querySelectorAll<HTMLElement>(`[data-show="${key}"]`).forEach((el) => (el.hidden = !visible));
  }
}

function formatMoney(input: HTMLInputElement): void {
  const before = input.value.slice(0, input.selectionStart ?? input.value.length).replace(/\D/g, '').length;
  const digits = input.value.replace(/\D/g, '').slice(0, 11);
  const next = digits ? Number(digits).toLocaleString('ko-KR') : '';
  if (next !== input.value) {
    input.value = next;
    let pos = 0;
    for (let seen = 0; pos < next.length && seen < before; pos++) if (/\d/.test(next[pos])) seen++;
    if (document.activeElement === input) input.setSelectionRange(pos, pos);
  }
  const hint = input.closest('.field')?.querySelector<HTMLElement>('[data-read]');
  if (hint) hint.textContent = readWon(Number(digits)) || hint.dataset.read || '';
}

/** data-calc 이 같은 폼을 모두 찾아 입력할 때마다 update 를 부릅니다 */
export function mountCalc(id: string, update: (calc: CalcForm) => void): void {
  document.querySelectorAll<HTMLFormElement>(`form[data-calc="${id}"]`).forEach((form) => {
    const calc = new CalcForm(form);
    const run = () => update(calc);
    form.addEventListener('submit', (e) => e.preventDefault());
    form.addEventListener('input', (e) => {
      const el = e.target;
      if (el instanceof HTMLInputElement && el.dataset.money !== undefined) formatMoney(el);
      run();
    });
    form.querySelectorAll<HTMLInputElement>('[data-money]').forEach(formatMoney);
    run();
  });
}
