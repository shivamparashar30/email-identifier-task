/**
 * Typo Detection Module
 * Detects common email domain typos and suggests corrections
 */

const { findClosestMatch, levenshteinDistance } = require('../utils/levenshtein');
const { COMMON_DOMAINS, TYPO_PATTERNS } = require('../utils/constants');
const { extractDomain } = require('./syntax');

/**
 * Get "did you mean" suggestion for an email address
 * @param {string} email - Email address to check
 * @returns {string|null} - Suggested correction or null
 */
function getDidYouMean(email) {
  if (!email || typeof email !== 'string') {
    return null;
  }

  const domain = extractDomain(email);
  if (!domain) {
    return null;
  }

  // First check exact typo patterns
  const exactMatch = TYPO_PATTERNS[domain];
  if (exactMatch) {
    const localPart = email.split('@')[0];
    return `${localPart}@${exactMatch}`;
  }

  // Then check using Levenshtein distance
  const suggestion = findSuggestedDomain(domain);
  if (suggestion) {
    const localPart = email.split('@')[0];
    return `${localPart}@${suggestion}`;
  }

  return null;
}

/**
 * Find suggested domain based on fuzzy matching
 * @param {string} domain - Domain to check
 * @returns {string|null} - Suggested domain or null
 */
function findSuggestedDomain(domain) {
  if (!domain) {
    return null;
  }

  // If domain is already in common domains, no suggestion needed
  if (COMMON_DOMAINS.includes(domain)) {
    return null;
  }

  // Find closest match with edit distance <= 2
  const result = findClosestMatch(domain, COMMON_DOMAINS, 2);
  
  if (result && result.distance > 0) {
    return result.match;
  }

  return null;
}

/**
 * Check if email has a typo
 * @param {string} email - Email address
 * @returns {boolean} - True if typo detected
 */
function hasTypo(email) {
  return getDidYouMean(email) !== null;
}

/**
 * Get detailed typo information
 * @param {string} email - Email address
 * @returns {Object} - { hasTypo: boolean, suggestion: string|null, confidence: number }
 */
function getTypoDetails(email) {
  const suggestion = getDidYouMean(email);
  
  if (!suggestion) {
    return {
      hasTypo: false,
      suggestion: null,
      confidence: 0
    };
  }

  const domain = extractDomain(email);
  const suggestedDomain = extractDomain(suggestion);
  const distance = levenshteinDistance(domain, suggestedDomain);

  // Calculate confidence based on edit distance
  // Distance 1 = 95% confidence, Distance 2 = 85% confidence
  const confidence = distance === 1 ? 95 : 85;

  return {
    hasTypo: true,
    suggestion,
    confidence,
    originalDomain: domain,
    suggestedDomain
  };
}

/**
 * Get all possible suggestions for a domain
 * @param {string} domain - Domain to check
 * @param {number} maxResults - Maximum number of suggestions (default: 3)
 * @returns {Array} - Array of { domain: string, distance: number }
 */
function getAllSuggestions(domain, maxResults = 3) {
  if (!domain) {
    return [];
  }

  const suggestions = [];

  for (const commonDomain of COMMON_DOMAINS) {
    const distance = levenshteinDistance(domain, commonDomain);
    
    if (distance > 0 && distance <= 2) {
      suggestions.push({
        domain: commonDomain,
        distance
      });
    }
  }

  // Sort by distance (closest first)
  suggestions.sort((a, b) => a.distance - b.distance);

  return suggestions.slice(0, maxResults);
}

module.exports = {
  getDidYouMean,
  findSuggestedDomain,
  hasTypo,
  getTypoDetails,
  getAllSuggestions
};
