import { describe, expect, it } from 'vitest';
import { PHONE_COUNTRIES, isValidEmail, isValidEmailOtp, isValidOtp, normalizePhone } from '../src/phone.ts';

describe('normalizePhone', () => {
  it('normalises Moroccan formats to E.164', () => {
    expect(normalizePhone('0612345678')).toBe('+212612345678');
    expect(normalizePhone('06 12 34 56 78')).toBe('+212612345678');
    expect(normalizePhone('+212 6-12-34-56-78')).toBe('+212612345678');
    expect(normalizePhone('00212712345678')).toBe('+212712345678');
    expect(normalizePhone('212612345678')).toBe('+212612345678');
    expect(normalizePhone('612345678')).toBe('+212612345678');
  });

  it('rejects implausible numbers instead of guessing', () => {
    expect(normalizePhone('')).toBeNull();
    expect(normalizePhone('06123')).toBeNull();
    expect(normalizePhone('0912345678')).toBeNull(); // pas de préfixe 9 au Maroc
    expect(normalizePhone('+2126123456789')).toBeNull(); // trop long
    expect(normalizePhone('abc0612345678')).toBeNull();
  });

  it('accepts other countries in E.164', () => {
    expect(normalizePhone('+33 6 12 34 56 78')).toBe('+33612345678');
    expect(normalizePhone('0033612345678')).toBe('+33612345678');
    expect(normalizePhone('+0123456789')).toBeNull();
  });
});

describe('North African countries', () => {
  it('normalises mobile numbers with the chosen country', () => {
    expect(normalizePhone('0551 23 45 67', '213')).toBe('+213551234567');
    expect(normalizePhone('+213 6 61 23 45 67')).toBe('+213661234567');
    expect(normalizePhone('20 123 456', '216')).toBe('+21620123456');
    expect(normalizePhone('21 123 456', '216')).toBe('+21621123456'); // commence par 21 sans être l'indicatif
    expect(normalizePhone('091 234 5678', '218')).toBe('+218912345678');
    expect(normalizePhone('010 1234 5678', '20')).toBe('+201012345678');
    expect(normalizePhone('22 12 34 56', '222')).toBe('+22222123456');
  });

  it('rejects numbers that are not mobiles of that country', () => {
    expect(normalizePhone('0212345678', '213')).toBeNull(); // fixe / trop court en Algérie
    expect(normalizePhone('0812345678', '218')).toBeNull();
    expect(normalizePhone('0201234567', '20')).toBeNull();
    expect(normalizePhone('+2131234')).toBeNull();
  });

  it('lists every offered country with an example that validates', () => {
    expect(PHONE_COUNTRIES.map((c) => c.id)).toEqual(['MA', 'DZ', 'TN', 'LY', 'EG', 'MR']);
    for (const c of PHONE_COUNTRIES) expect(normalizePhone(c.example, c.dial)).toMatch(new RegExp(`^\\+${c.dial}\\d+$`));
  });
});

describe('isValidOtp', () => {
  it('accepts 6 digits only', () => {
    expect(isValidOtp('123456')).toBe(true);
    expect(isValidOtp(' 123456 ')).toBe(true);
    expect(isValidOtp('12345')).toBe(false);
    expect(isValidOtp('12a456')).toBe(false);
  });
});

describe('e-mail sign-in helpers', () => {
  it('validates e-mail addresses loosely', () => {
    expect(isValidEmail('pecheur@gmail.com')).toBe(true);
    expect(isValidEmail(' a.b@site.ma ')).toBe(true);
    expect(isValidEmail('pecheur@gmail')).toBe(false);
    expect(isValidEmail('pe cheur@gmail.com')).toBe(false);
    expect(isValidEmail('')).toBe(false);
  });
  it('accepts e-mail codes of 6 to 10 digits', () => {
    expect(isValidEmailOtp('123456')).toBe(true);
    expect(isValidEmailOtp('12345678')).toBe(true);
    expect(isValidEmailOtp('12345')).toBe(false);
    expect(isValidEmailOtp('12345a')).toBe(false);
  });
});
