import { describe, expect, it } from 'vitest';
import { formatCents, groupDigits, parseYuanToCents } from '../src/utils/money';

describe('金额解析 parseYuanToCents', () => {
  it('1234.56 元解析为 123456 分', () => {
    expect(parseYuanToCents('1234.56')).toBe(123456);
    expect(parseYuanToCents('1234.5')).toBe(123450);
    expect(parseYuanToCents('1234')).toBe(123400);
    expect(parseYuanToCents('1234.')).toBe(123400);
  });

  it('小数位少于两位时按分补齐', () => {
    expect(parseYuanToCents('0.1')).toBe(10);
    expect(parseYuanToCents('0.01')).toBe(1);
    expect(parseYuanToCents('19.99')).toBe(1999);
  });

  it('支持千分位与首尾空格', () => {
    expect(parseYuanToCents(' 1,234.56 ')).toBe(123456);
  });

  it('支持负数金额', () => {
    expect(parseYuanToCents('-12.34')).toBe(-1234);
  });

  it('无效输入返回 null', () => {
    expect(parseYuanToCents('')).toBeNull();
    expect(parseYuanToCents('abc')).toBeNull();
    expect(parseYuanToCents('12.345')).toBeNull();
    expect(parseYuanToCents('1.2.3')).toBeNull();
    expect(parseYuanToCents('-')).toBeNull();
    expect(parseYuanToCents('1e3')).toBeNull();
    expect(parseYuanToCents(null)).toBeNull();
  });

  it('不会引入浮点误差', () => {
    const samples = ['0.07', '0.29', '1.15', '19.99', '1234.56', '999999.99'];
    for (const sample of samples) {
      const cents = parseYuanToCents(sample);
      expect(cents).not.toBeNull();
      expect(Number.isInteger(cents as number)).toBe(true);
      expect(formatCents(cents as number)).toMatch(/^-?\d+\.\d{2}$/);
    }
    expect(parseYuanToCents('0.07')).toBe(7);
    expect(parseYuanToCents('0.29')).toBe(29);
    expect(parseYuanToCents('1.15')).toBe(115);
  });
});

describe('金额格式化 formatCents', () => {
  it('123456 分显示为 1234.56 元', () => {
    expect(formatCents(123456)).toBe('1234.56');
    expect(formatCents(5)).toBe('0.05');
    expect(formatCents(0)).toBe('0.00');
    expect(formatCents(-1234)).toBe('-12.34');
    expect(formatCents(undefined)).toBe('');
  });

  it('可选千分位展示', () => {
    expect(formatCents(123456, { group: true })).toBe('1,234.56');
    expect(groupDigits('1234567')).toBe('1,234,567');
  });
});
