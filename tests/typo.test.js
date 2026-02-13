/**
 * Tests for Typo Detection Module
 */

const {
  getDidYouMean,
  hasTypo,
  getTypoDetails,
  findSuggestedDomain,
  getAllSuggestions
} = require('../src/validators/typo');

describe('Typo Detection Module', () => {
  
  describe('Common Typo Patterns', () => {
    test('should suggest gmail.com for gmial.com', () => {
      expect(getDidYouMean('user@gmial.com')).toBe('user@gmail.com');
    });

    test('should suggest yahoo.com for yahooo.com', () => {
      expect(getDidYouMean('user@yahooo.com')).toBe('user@yahoo.com');
    });

    test('should suggest hotmail.com for hotmial.com', () => {
      expect(getDidYouMean('user@hotmial.com')).toBe('user@hotmail.com');
    });

    test('should suggest outlook.com for outlok.com', () => {
      expect(getDidYouMean('user@outlok.com')).toBe('user@outlook.com');
    });
  });

  describe('Levenshtein Distance Matching', () => {
    test('should suggest gmail.com for gmai.com (distance 1)', () => {
      expect(getDidYouMean('user@gmai.com')).toBe('user@gmail.com');
    });

    test('should suggest gmail.com for gmil.com (distance 1)', () => {
      expect(getDidYouMean('user@gmil.com')).toBe('user@gmail.com');
    });

    test('should not suggest for completely different domains', () => {
      expect(getDidYouMean('user@mycompany.com')).toBe(null);
    });

    test('should not suggest for already correct domains', () => {
      expect(getDidYouMean('user@gmail.com')).toBe(null);
    });
  });

  describe('hasTypo Function', () => {
    test('should return true for typo domains', () => {
      expect(hasTypo('user@gmial.com')).toBe(true);
    });

    test('should return false for correct domains', () => {
      expect(hasTypo('user@gmail.com')).toBe(false);
    });

    test('should return false for unknown domains', () => {
      expect(hasTypo('user@mycompany.com')).toBe(false);
    });
  });

  describe('getTypoDetails Function', () => {
    test('should return detailed info for typo', () => {
      const details = getTypoDetails('user@gmial.com');
      
      expect(details.hasTypo).toBe(true);
      expect(details.suggestion).toBe('user@gmail.com');
      expect(details.confidence).toBeGreaterThan(0);
      expect(details.originalDomain).toBe('gmial.com');
      expect(details.suggestedDomain).toBe('gmail.com');
    });

    test('should return no typo for correct email', () => {
      const details = getTypoDetails('user@gmail.com');
      
      expect(details.hasTypo).toBe(false);
      expect(details.suggestion).toBe(null);
      expect(details.confidence).toBe(0);
    });

    test('should have higher confidence for distance 1', () => {
      const details = getTypoDetails('user@gmai.com');
      expect(details.confidence).toBe(95);
    });
  });

  describe('findSuggestedDomain Function', () => {
    test('should find suggestion for typo domain', () => {
      expect(findSuggestedDomain('gmial.com')).toBe('gmail.com');
    });

    test('should return null for correct domain', () => {
      expect(findSuggestedDomain('gmail.com')).toBe(null);
    });

    test('should return null for unknown domain', () => {
      expect(findSuggestedDomain('mycompany.com')).toBe(null);
    });
  });

  describe('getAllSuggestions Function', () => {
    test('should return multiple suggestions sorted by distance', () => {
      const suggestions = getAllSuggestions('gmal.com');
      
      expect(suggestions.length).toBeGreaterThan(0);
      expect(suggestions[0]).toHaveProperty('domain');
      expect(suggestions[0]).toHaveProperty('distance');
      
      // Should be sorted by distance
      for (let i = 1; i < suggestions.length; i++) {
        expect(suggestions[i].distance).toBeGreaterThanOrEqual(suggestions[i - 1].distance);
      }
    });

    test('should limit results to maxResults', () => {
      const suggestions = getAllSuggestions('gmal.com', 2);
      expect(suggestions.length).toBeLessThanOrEqual(2);
    });
  });

  describe('Edge Cases', () => {
    test('should handle null email', () => {
      expect(getDidYouMean(null)).toBe(null);
    });

    test('should handle undefined email', () => {
      expect(getDidYouMean(undefined)).toBe(null);
    });

    test('should handle invalid email format', () => {
      expect(getDidYouMean('notanemail')).toBe(null);
    });

    test('should preserve local part in suggestion', () => {
      expect(getDidYouMean('john.doe@gmial.com')).toBe('john.doe@gmail.com');
    });
  });
});
