/**
 * Levenshtein Distance Algorithm
 * Calculates the edit distance between two strings
 * Used for typo detection and fuzzy matching
 */

/**
 * Calculate Levenshtein distance between two strings
 * @param {string} str1 - First string
 * @param {string} str2 - Second string
 * @returns {number} - Edit distance (number of operations needed to transform str1 to str2)
 */
function levenshteinDistance(str1, str2) {
  // Handle edge cases
  if (!str1 || !str2) {
    return Math.max(str1?.length || 0, str2?.length || 0);
  }

  const len1 = str1.length;
  const len2 = str2.length;

  // If one string is empty, distance is the length of the other
  if (len1 === 0) return len2;
  if (len2 === 0) return len1;

  // Create 2D matrix for dynamic programming
  const matrix = Array(len1 + 1)
    .fill(null)
    .map(() => Array(len2 + 1).fill(0));

  // Initialize first row and column
  for (let i = 0; i <= len1; i++) {
    matrix[i][0] = i;
  }
  for (let j = 0; j <= len2; j++) {
    matrix[0][j] = j;
  }

  // Fill matrix using dynamic programming
  for (let i = 1; i <= len1; i++) {
    for (let j = 1; j <= len2; j++) {
      const cost = str1[i - 1] === str2[j - 1] ? 0 : 1;

      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,      // Deletion
        matrix[i][j - 1] + 1,      // Insertion
        matrix[i - 1][j - 1] + cost // Substitution
      );
    }
  }

  return matrix[len1][len2];
}

/**
 * Calculate similarity percentage between two strings
 * @param {string} str1 - First string
 * @param {string} str2 - Second string
 * @returns {number} - Similarity percentage (0-100)
 */
function calculateSimilarity(str1, str2) {
  if (!str1 || !str2) {
    return 0;
  }

  const distance = levenshteinDistance(str1, str2);
  const maxLength = Math.max(str1.length, str2.length);

  if (maxLength === 0) {
    return 100;
  }

  const similarity = ((maxLength - distance) / maxLength) * 100;
  return Math.round(similarity * 100) / 100; // Round to 2 decimal places
}

/**
 * Check if two strings are similar within a threshold
 * @param {string} str1 - First string
 * @param {string} str2 - Second string
 * @param {number} maxDistance - Maximum allowed edit distance (default: 2)
 * @returns {boolean} - True if similar, false otherwise
 */
function areSimilar(str1, str2, maxDistance = 2) {
  if (!str1 || !str2) {
    return false;
  }

  const distance = levenshteinDistance(str1, str2);
  return distance <= maxDistance;
}

/**
 * Find the closest match from a list of strings
 * @param {string} target - Target string
 * @param {string[]} candidates - Array of candidate strings
 * @param {number} maxDistance - Maximum allowed edit distance (default: 2)
 * @returns {Object|null} - { match: string, distance: number } or null
 */
function findClosestMatch(target, candidates, maxDistance = 2) {
  if (!target || !candidates || candidates.length === 0) {
    return null;
  }

  let closestMatch = null;
  let minDistance = Infinity;

  for (const candidate of candidates) {
    const distance = levenshteinDistance(target, candidate);
    
    if (distance <= maxDistance && distance < minDistance) {
      minDistance = distance;
      closestMatch = candidate;
    }
  }

  return closestMatch ? { match: closestMatch, distance: minDistance } : null;
}

module.exports = {
  levenshteinDistance,
  calculateSimilarity,
  areSimilar,
  findClosestMatch
};
