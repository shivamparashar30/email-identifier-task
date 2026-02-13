/**
 * Email Syntax Validator
 * Validates email format according to RFC 5322 standards
 */

/**
 * Validates email format using regex
 * @param {string} email - Email address to validate
 * @returns {boolean} - True if valid format, false otherwise
 */
function isValidEmailFormat(email) {
  // Handle null, undefined, or non-string inputs
  if (!email || typeof email !== 'string') {
    return false;
  }

  // Trim whitespace
  email = email.trim();

  // Check basic length constraints
  if (email.length === 0 || email.length > 320) {
    return false;
  }

  // RFC 5322 compliant regex (simplified but comprehensive)
  // Matches: local-part@domain
  const emailRegex = /^[a-zA-Z0-9._+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

  // Basic format check
  if (!emailRegex.test(email)) {
    return false;
  }

  // Split into local and domain parts
  const parts = email.split('@');
  
  // Must have exactly one @ symbol
  if (parts.length !== 2) {
    return false;
  }

  const [localPart, domain] = parts;

  // Validate local part (before @)
  if (!isValidLocalPart(localPart)) {
    return false;
  }

  // Validate domain part (after @)
  if (!isValidDomain(domain)) {
    return false;
  }

  return true;
}

/**
 * Validates the local part of email (before @)
 * @param {string} localPart - Local part of email
 * @returns {boolean}
 */
function isValidLocalPart(localPart) {
  if (!localPart || localPart.length === 0 || localPart.length > 64) {
    return false;
  }

  // Cannot start or end with dot
  if (localPart.startsWith('.') || localPart.endsWith('.')) {
    return false;
  }

  // Cannot have consecutive dots
  if (localPart.includes('..')) {
    return false;
  }

  // Valid characters: alphanumeric, dot, underscore, plus, hyphen
  const localPartRegex = /^[a-zA-Z0-9._+-]+$/;
  return localPartRegex.test(localPart);
}

/**
 * Validates the domain part of email (after @)
 * @param {string} domain - Domain part of email
 * @returns {boolean}
 */
function isValidDomain(domain) {
  if (!domain || domain.length === 0 || domain.length > 255) {
    return false;
  }

  // Cannot start or end with hyphen or dot
  if (domain.startsWith('-') || domain.endsWith('-') || 
      domain.startsWith('.') || domain.endsWith('.')) {
    return false;
  }

  // Cannot have consecutive dots
  if (domain.includes('..')) {
    return false;
  }

  // Must have at least one dot (for TLD)
  if (!domain.includes('.')) {
    return false;
  }

  // Split domain into labels (parts separated by dots)
  const labels = domain.split('.');

  // Each label must be valid
  for (const label of labels) {
    if (!isValidDomainLabel(label)) {
      return false;
    }
  }

  // TLD (last label) must be at least 2 characters
  const tld = labels[labels.length - 1];
  if (tld.length < 2) {
    return false;
  }

  return true;
}

/**
 * Validates a single domain label
 * @param {string} label - Domain label
 * @returns {boolean}
 */
function isValidDomainLabel(label) {
  if (!label || label.length === 0 || label.length > 63) {
    return false;
  }

  // Cannot start or end with hyphen
  if (label.startsWith('-') || label.endsWith('-')) {
    return false;
  }

  // Valid characters: alphanumeric and hyphen
  const labelRegex = /^[a-zA-Z0-9-]+$/;
  return labelRegex.test(label);
}

/**
 * Extract domain from email
 * @param {string} email - Email address
 * @returns {string|null} - Domain or null if invalid
 */
function extractDomain(email) {
  if (!email || typeof email !== 'string') {
    return null;
  }

  const parts = email.split('@');
  if (parts.length !== 2) {
    return null;
  }

  return parts[1].toLowerCase();
}

/**
 * Extract local part from email
 * @param {string} email - Email address
 * @returns {string|null} - Local part or null if invalid
 */
function extractLocalPart(email) {
  if (!email || typeof email !== 'string') {
    return null;
  }

  const parts = email.split('@');
  if (parts.length !== 2) {
    return null;
  }

  return parts[0];
}

module.exports = {
  isValidEmailFormat,
  isValidLocalPart,
  isValidDomain,
  isValidDomainLabel,
  extractDomain,
  extractLocalPart
};
