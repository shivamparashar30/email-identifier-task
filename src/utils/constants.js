/**
 * Constants and configuration for email verification
 */

// Common email domains for typo detection
const COMMON_DOMAINS = [
  'gmail.com',
  'yahoo.com',
  'hotmail.com',
  'outlook.com',
  'aol.com',
  'icloud.com',
  'live.com',
  'msn.com',
  'ymail.com',
  'protonmail.com',
  'zoho.com',
  'mail.com'
];

// Common typo patterns
const TYPO_PATTERNS = {
  'gmial.com': 'gmail.com',
  'gmai.com': 'gmail.com',
  'gmil.com': 'gmail.com',
  'yahooo.com': 'yahoo.com',
  'yaho.com': 'yahoo.com',
  'hotmial.com': 'hotmail.com',
  'hotmil.com': 'hotmail.com',
  'outlok.com': 'outlook.com',
  'outloo.com': 'outlook.com',
  'gnail.com': 'gmail.com',
  'gmaill.com': 'gmail.com'
};

// Timeout configurations (in milliseconds)
const TIMEOUTS = {
  DNS_LOOKUP: 5000,
  SMTP_CONNECT: 10000,
  SMTP_COMMAND: 5000
};

// Result codes
const RESULT_CODES = {
  VALID: 1,
  UNKNOWN: 3,
  INVALID: 6
};

// SMTP response codes
const SMTP_CODES = {
  SUCCESS: [250, 251],
  TEMPORARY_FAILURE: [450, 451, 452],
  PERMANENT_FAILURE: [550, 551, 552, 553]
};

module.exports = {
  COMMON_DOMAINS,
  TYPO_PATTERNS,
  TIMEOUTS,
  RESULT_CODES,
  SMTP_CODES
};
