import { describe, expect, it } from 'vitest';
import InputValidator from './input_validator';

describe('InputValidator.isNameValid', () => {
  it('rejects names shorter than 5 characters', () => {
    expect(InputValidator.isNameValid('abc')).toBe(false);
    expect(InputValidator.isNameValid('')).toBe(false);
  });

  it('accepts a 5 character name (lower bound)', () => {
    expect(InputValidator.isNameValid('alice')).toBe(true);
  });

  it('accepts a 50 character name (upper bound)', () => {
    expect(InputValidator.isNameValid('a'.repeat(50))).toBe(true);
  });

  it('rejects names longer than 50 characters', () => {
    expect(InputValidator.isNameValid('a'.repeat(51))).toBe(false);
  });

  it('rejects names containing http', () => {
    expect(InputValidator.isNameValid('hi http://evil')).toBe(false);
  });
});

describe('InputValidator.isIntroValid', () => {
  it('rejects intros shorter than 50 characters', () => {
    expect(InputValidator.isIntroValid('short')).toBe(false);
    expect(InputValidator.isIntroValid('a'.repeat(49))).toBe(false);
  });

  it('accepts a 50 character intro (lower bound)', () => {
    expect(InputValidator.isIntroValid('a'.repeat(50))).toBe(true);
  });

  it('accepts a 1000 character intro (upper bound)', () => {
    expect(InputValidator.isIntroValid('a'.repeat(1000))).toBe(true);
  });

  it('rejects intros longer than 1000 characters', () => {
    expect(InputValidator.isIntroValid('a'.repeat(1001))).toBe(false);
  });

  it('rejects intros containing http', () => {
    const intro = `${'a'.repeat(60)} http://spam`;
    expect(InputValidator.isIntroValid(intro)).toBe(false);
  });
});
