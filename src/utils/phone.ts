/** 手机号规范化与展示格式化。 */

export function normalizePhone(raw: string | null | undefined): string {
  let digits = String(raw ?? '').replace(/[\s\-()]/g, '');
  if (digits.startsWith('+86')) digits = digits.slice(3);
  else if (digits.startsWith('0086')) digits = digits.slice(4);
  else if (digits.startsWith('86') && digits.length === 13) digits = digits.slice(2);
  return digits;
}

export function formatPhoneDisplay(digits: string | null | undefined): string {
  const value = String(digits ?? '');
  if (/^1\d{10}$/.test(value)) {
    return value.slice(0, 3) + ' ' + value.slice(3, 7) + ' ' + value.slice(7);
  }
  return value;
}

export function isValidPhone(digits: string | null | undefined): boolean {
  return /^1[3-9]\d{9}$/.test(String(digits ?? ''));
}
