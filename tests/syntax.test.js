/**
 * Tests for Email Syntax Validator
 */

const {
  isValidEmailFormat,
  isValidLocalPart,
  isValidDomain,
  extractDomain,
  extractLocalPart
} = require('../src/validators/syntax');

describe('Email Syntax Validator', () => {
  
  describe('Valid Email Formats', () => {
    test('should accept standard email format', () => {
      expect(isValidEmailFormat('user@example.com')).toBe(true);
    });

    test('should accept email with dots in local part', () => {
      expect(isValidEmailFormat('first.last@example.com')).toBe(true);
    });

    test('should accept email with plus sign', () => {
      expect(isValidEmailFormat('user+tag@example.com')).toBe(true);
    });

    test('should accept email with numbers', () => {
      expect(isValidEmailFormat('user123@example456.com')).toBe(true);
    });

    test('should accept email with hyphen in domain', () => {
      expect(isValidEmailFormat('user@my-domain.com')).toBe(true);
    });

    test('should accept email with subdomain', () => {
      expect(isValidEmailFormat('user@mail.example.com')).toBe(true);
    });

    test('should accept email with underscore', () => {
      expect(isValidEmailFormat('user_name@example.com')).toBe(true);
    });
  });

  describe('Invalid Email Formats', () => {
    test('should reject email without @', () => {
      expect(isValidEmailFormat('userexample.com')).toBe(false);
    });

    test('should reject email with multiple @ symbols', () => {
      expect(isValidEmailFormat('user@@example.com')).toBe(false);
    });

    test('should reject email without domain', () => {
      expect(isValidEmailFormat('user@')).toBe(false);
    });

    test('should reject email without local part', () => {
      expect(isValidEmailFormat('@example.com')).toBe(false);
    });

    test('should reject email with consecutive dots', () => {
      expect(isValidEmailFormat('user..name@example.com')).toBe(false);
    });

    test('should reject email starting with dot', () => {
      expect(isValidEmailFormat('.user@example.com')).toBe(false);
    });

    test('should reject email ending with dot before @', () => {
      expect(isValidEmailFormat('user.@example.com')).toBe(false);
    });

    test('should reject email without TLD', () => {
      expect(isValidEmailFormat('user@example')).toBe(false);
    });

    test('should reject email with invalid characters', () => {
      expect(isValidEmailFormat('user name@example.com')).toBe(false);
    });

    test('should reject email with TLD less than 2 chars', () => {
      expect(isValidEmailFormat('user@example.c')).toBe(false);
    });
  });

  describe('Edge Cases', () => {
    test('should reject empty string', () => {
      expect(isValidEmailFormat('')).toBe(false);
    });

    test('should reject null', () => {
      expect(isValidEmailFormat(null)).toBe(false);
    });

    test('should reject undefined', () => {
      expect(isValidEmailFormat(undefined)).toBe(false);
    });

    test('should reject non-string input', () => {
      expect(isValidEmailFormat(123)).toBe(false);
    });

    test('should reject very long email (>320 chars)', () => {
      const longEmail = 'a'.repeat(300) + '@example.com';
      expect(isValidEmailFormat(longEmail)).toBe(false);
    });

    test('should accept email with spaces that are trimmed', () => {
      expect(isValidEmailFormat('  user@example.com  ')).toBe(true);
    });
  });

  describe('Local Part Validation', () => {
    test('should accept valid local part', () => {
      expect(isValidLocalPart('user')).toBe(true);
    });

    test('should reject local part starting with dot', () => {
      expect(isValidLocalPart('.user')).toBe(false);
    });

    test('should reject local part ending with dot', () => {
      expect(isValidLocalPart('user.')).toBe(false);
    });

    test('should reject local part with consecutive dots', () => {
      expect(isValidLocalPart('user..name')).toBe(false);
    });

    test('should reject local part longer than 64 chars', () => {
      expect(isValidLocalPart('a'.repeat(65))).toBe(false);
    });
  });

  describe('Domain Validation', () => {
    test('should accept valid domain', () => {
      expect(isValidDomain('example.com')).toBe(true);
    });

    test('should reject domain without TLD', () => {
      expect(isValidDomain('example')).toBe(false);
    });

    test('should reject domain with consecutive dots', () => {
      expect(isValidDomain('example..com')).toBe(false);
    });

    test('should reject domain starting with hyphen', () => {
      expect(isValidDomain('-example.com')).toBe(false);
    });
  });

  describe('Helper Functions', () => {
    test('should extract domain correctly', () => {
      expect(extractDomain('user@example.com')).toBe('example.com');
    });

    test('should extract local part correctly', () => {
      expect(extractLocalPart('user@example.com')).toBe('user');
    });

    test('should return null for invalid email in extractDomain', () => {
      expect(extractDomain('invalid')).toBe(null);
    });

    test('should convert domain to lowercase', () => {
      expect(extractDomain('user@EXAMPLE.COM')).toBe('example.com');
    });
  });
});
