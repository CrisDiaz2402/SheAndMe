import { describe, expect, it } from 'vitest';
import { InvalidConfigurationError } from '../errors/DomainError';
import { AccessCode, isSingleDigit } from './AccessCode';

describe('AccessCode', () => {
  it('validates single numeric digits', () => {
    expect(isSingleDigit('0')).toBe(true);
    expect(isSingleDigit('9')).toBe(true);
    expect(isSingleDigit('a')).toBe(false);
    expect(isSingleDigit('12')).toBe(false);
    expect(isSingleDigit('')).toBe(false);
  });

  it('rejects non-positive lengths', () => {
    expect(() => AccessCode.empty(0)).toThrow(InvalidConfigurationError);
    expect(() => AccessCode.empty(-2)).toThrow(InvalidConfigurationError);
  });

  it('appends only single digits up to requiredLength', () => {
    const code = AccessCode.empty(4)
      .appendDigit('1')
      .appendDigit('x')
      .appendDigit('23')
      .appendDigit('2')
      .appendDigit('3')
      .appendDigit('4')
      .appendDigit('5');

    expect(code.value).toBe('1234');
    expect(code.length).toBe(4);
    expect(code.isComplete()).toBe(true);
  });

  it('removes the last digit and clears cleanly without mutating previous instances', () => {
    const initial = AccessCode.empty(3).appendDigit('1').appendDigit('2');
    const trimmed = initial.removeLastDigit();
    const cleared = initial.clear();

    expect(initial.value).toBe('12');
    expect(trimmed.value).toBe('1');
    expect(trimmed.isComplete()).toBe(false);
    expect(cleared.value).toBe('');
    expect(cleared.removeLastDigit().value).toBe('');
  });
});
