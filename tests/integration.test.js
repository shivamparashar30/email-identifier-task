/**
 * Integration Tests for Email Verification Module
 */

const { verifyEmail, validateSyntax, verifyBatch } = require('../src/index');

// Note: These tests may take longer due to actual DNS/SMTP calls
// Some tests may fail if network is unavailable

describe('Email Verification Integration Tests', () => {
  
  describe('Full Verification Flow', () => {
    test('should handle valid email format', async () => {
      const result = await verifyEmail('test@example.com');
      
      expect(result).toHaveProperty('email');
      expect(result).toHaveProperty('result');
      expect(result).toHaveProperty('resultcode');
      expect(result).toHaveProperty('subresult');
      expect(result).toHaveProperty('domain');
      expect(result).toHaveProperty('mxRecords');
      expect(result).toHaveProperty('executiontime');
      expect(result).toHaveProperty('timestamp');
      expect(result.email).toBe('test@example.com');
    }, 30000);

    test('should detect invalid syntax immediately', async () => {
      const result = await verifyEmail('invalid-email');
      
      expect(result.result).toBe('invalid');
      expect(result.resultcode).toBe(6);
      expect(result.subresult).toBe('invalid_syntax');
      expect(result.executiontime).toBeLessThan(1);
    });

    test('should detect typos and suggest corrections', async () => {
      const result = await verifyEmail('user@gmial.com');
      
      expect(result.result).toBe('invalid');
      expect(result.subresult).toBe('typo_detected');
      expect(result.didyoumean).toBe('user@gmail.com');
    });

    test('should return unknown for domains without MX records', async () => {
      const result = await verifyEmail('user@nonexistent-domain-12345.com');
      
      expect(result.result).toBe('invalid');
      expect(result.subresult).toBe('no_mx_records');
      expect(result.mxRecords).toEqual([]);
    }, 10000);
  });

  describe('Edge Cases', () => {
    test('should handle null email', async () => {
      const result = await verifyEmail(null);
      
      expect(result.result).toBe('invalid');
      expect(result.subresult).toBe('invalid_syntax');
    });

    test('should handle undefined email', async () => {
      const result = await verifyEmail(undefined);
      
      expect(result.result).toBe('invalid');
      expect(result.subresult).toBe('invalid_syntax');
    });

    test('should handle empty string', async () => {
      const result = await verifyEmail('');
      
      expect(result.result).toBe('invalid');
      expect(result.subresult).toBe('invalid_syntax');
    });

    test('should handle very long email', async () => {
      const longEmail = 'a'.repeat(300) + '@example.com';
      const result = await verifyEmail(longEmail);
      
      expect(result.result).toBe('invalid');
      expect(result.subresult).toBe('invalid_syntax');
    });

    test('should trim whitespace', async () => {
      const result = await verifyEmail('  user@example.com  ');
      
      expect(result.email).toBe('user@example.com');
    });
  });

  describe('Multiple @ Symbols', () => {
    test('should reject email with multiple @', async () => {
      const result = await verifyEmail('user@@example.com');
      
      expect(result.result).toBe('invalid');
      expect(result.subresult).toBe('invalid_syntax');
    });

    test('should reject email with @ at start', async () => {
      const result = await verifyEmail('@example.com');
      
      expect(result.result).toBe('invalid');
      expect(result.subresult).toBe('invalid_syntax');
    });

    test('should reject email with @ at end', async () => {
      const result = await verifyEmail('user@');
      
      expect(result.result).toBe('invalid');
      expect(result.subresult).toBe('invalid_syntax');
    });
  });

  describe('validateSyntax Function', () => {
    test('should validate correct syntax', () => {
      const result = validateSyntax('user@example.com');
      
      expect(result.valid).toBe(true);
      expect(result.domain).toBe('example.com');
      expect(result.error).toBe(null);
    });

    test('should reject invalid syntax', () => {
      const result = validateSyntax('invalid');
      
      expect(result.valid).toBe(false);
      expect(result.error).toBe('Invalid email format');
    });

    test('should suggest typo corrections', () => {
      const result = validateSyntax('user@gmial.com');
      
      expect(result.valid).toBe(true);
      expect(result.didyoumean).toBe('user@gmail.com');
    });
  });

  describe('Batch Verification', () => {
    test('should verify multiple emails sequentially', async () => {
      const emails = [
        'test1@example.com',
        'invalid',
        'test2@gmial.com'
      ];

      const results = await verifyBatch(emails, { parallel: false });
      
      expect(results).toHaveLength(3);
      expect(results[0]).toHaveProperty('email', 'test1@example.com');
      expect(results[1].subresult).toBe('invalid_syntax');
      expect(results[2].didyoumean).toBe('test2@gmail.com');
    }, 30000);

    test('should verify multiple emails in parallel', async () => {
      const emails = [
        'test1@example.com',
        'test2@example.com'
      ];

      const results = await verifyBatch(emails, { parallel: true, maxConcurrent: 2 });
      
      expect(results).toHaveLength(2);
    }, 30000);
  });

  describe('Result Structure', () => {
    test('should include all required fields', async () => {
      const result = await verifyEmail('test@example.com');
      
      expect(result).toHaveProperty('email');
      expect(result).toHaveProperty('result');
      expect(result).toHaveProperty('resultcode');
      expect(result).toHaveProperty('subresult');
      expect(result).toHaveProperty('domain');
      expect(result).toHaveProperty('mxRecords');
      expect(result).toHaveProperty('executiontime');
      expect(result).toHaveProperty('error');
      expect(result).toHaveProperty('timestamp');
      expect(result).toHaveProperty('didyoumean');
    }, 30000);

    test('should have valid result codes', async () => {
      const result = await verifyEmail('test@example.com');
      
      expect([1, 3, 6]).toContain(result.resultcode);
      expect(['valid', 'invalid', 'unknown']).toContain(result.result);
    }, 30000);

    test('should have ISO timestamp', async () => {
      const result = await verifyEmail('test@example.com');
      
      const date = new Date(result.timestamp);
      expect(date).toBeInstanceOf(Date);
      expect(date.toString()).not.toBe('Invalid Date');
    }, 30000);
  });

  describe('Performance', () => {
    test('should complete syntax validation quickly', async () => {
      const result = await verifyEmail('invalid');
      
      expect(result.executiontime).toBeLessThan(0.5);
    });

    test('should track execution time', async () => {
      const result = await verifyEmail('test@example.com');
      
      expect(result.executiontime).toBeGreaterThan(0);
      expect(typeof result.executiontime).toBe('number');
    }, 30000);
  });
});
