import { InvalidConfigurationError } from '../errors/DomainError';

const SINGLE_DIGIT_PATTERN = /^[0-9]$/;

export function isSingleDigit(value: string): boolean {
  return SINGLE_DIGIT_PATTERN.test(value);
}

export class AccessCode {
  readonly value: string;
  readonly requiredLength: number;

  private constructor(value: string, requiredLength: number) {
    if (!Number.isInteger(requiredLength) || requiredLength <= 0) {
      throw new InvalidConfigurationError('La longitud del código de acceso debe ser mayor a 0.');
    }
    this.value = value;
    this.requiredLength = requiredLength;
  }

  static empty(requiredLength: number): AccessCode {
    return new AccessCode('', requiredLength);
  }

  get length(): number {
    return this.value.length;
  }

  appendDigit(digit: string): AccessCode {
    if (!isSingleDigit(digit) || this.value.length >= this.requiredLength) {
      return this;
    }
    return new AccessCode(this.value + digit, this.requiredLength);
  }

  removeLastDigit(): AccessCode {
    if (this.value.length === 0) {
      return this;
    }
    return new AccessCode(this.value.slice(0, -1), this.requiredLength);
  }

  clear(): AccessCode {
    return AccessCode.empty(this.requiredLength);
  }

  isComplete(): boolean {
    return this.value.length === this.requiredLength;
  }
}
