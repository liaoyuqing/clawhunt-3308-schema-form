/**
 * 金额换算：用户按「元」输入，表单值为整数「分」。
 * 全过程使用十进制字符串解析，不经过浮点运算。
 */

const YUAN_PATTERN = /^-?\d+(?:\.\d{0,2})?$/;

/** 解析「元」文本为整数分；无效输入返回 null。 */
export function parseYuanToCents(input: string | number | null | undefined): number | null {
  if (input === null || input === undefined) return null;
  const raw = String(input).replace(/[\s,]/g, '');
  if (raw === '' || raw === '-' || raw === '.' || raw === '-.') return null;
  if (!YUAN_PATTERN.test(raw)) return null;
  const negative = raw.startsWith('-');
  const body = negative ? raw.slice(1) : raw;
  const dotIndex = body.indexOf('.');
  const integerPart = dotIndex === -1 ? body : body.slice(0, dotIndex);
  const fractionPart = dotIndex === -1 ? '' : body.slice(dotIndex + 1);
  if (integerPart.length + 2 > 15) return null;
  const digits = integerPart + fractionPart.padEnd(2, '0');
  const cents = Number(digits);
  if (!Number.isSafeInteger(cents)) return null;
  return negative ? -cents : cents;
}

/** 整数分格式化为「元」文本，默认两位小数、不带千分位。 */
export function formatCents(cents: number | null | undefined, options: { group?: boolean } = {}): string {
  if (cents === null || cents === undefined || !Number.isFinite(cents) || !Number.isInteger(cents)) {
    return '';
  }
  const negative = cents < 0;
  const abs = Math.abs(cents);
  const integerPart = Math.floor(abs / 100);
  const fractionPart = String(abs % 100).padStart(2, '0');
  const integerText = options.group ? groupDigits(String(integerPart)) : String(integerPart);
  return (negative ? '-' : '') + integerText + '.' + fractionPart;
}

export function groupDigits(digits: string): string {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}
