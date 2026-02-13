/**
 * Email Verification Module
 * Main entry point that orchestrates all verification steps
 */

const { isValidEmailFormat, extractDomain } = require('./validators/syntax');
const { getDidYouMean, hasTypo } = require('./validators/typo');
const { getMailServers } = require('./services/dns');
const { verifyWithFallback, parseSMTPCode, isTemporaryFailure } = require('./services/smtp');
const { RESULT_CODES } = require('./utils/constants');

/**
 * Main email verification function
 * @param {string} email - Email address to verify
 * @returns {Promise<Object>} - Detailed verification result
 */
async function verifyEmail(email) {
  const startTime = Date.now();
  
  // Initialize result object
  const result = {
    email: email ? email.trim() : email,
    result: 'invalid',
    resultcode: RESULT_CODES.INVALID,
    subresult: null,
    domain: null,
    mxRecords: [],
    executiontime: 0,
    error: null,
    timestamp: new Date().toISOString(),
    didyoumean: null
  };

  try {
    // Step 1: Validate email syntax
    if (!isValidEmailFormat(email)) {
      result.subresult = 'invalid_syntax';
      result.executiontime = (Date.now() - startTime) / 1000;
      
      // Check for typos even with invalid syntax
      const suggestion = getDidYouMean(email);
      if (suggestion) {
        result.didyoumean = suggestion;
        result.subresult = 'typo_detected';
      }
      
      return result;
    }

    // Step 2: Extract domain
    const domain = extractDomain(email);
    result.domain = domain;

    // Step 3: Check for typos
    const suggestion = getDidYouMean(email);
    if (suggestion) {
      result.didyoumean = suggestion;
      result.subresult = 'typo_detected';
      result.executiontime = (Date.now() - startTime) / 1000;
      return result;
    }

    // Step 4: DNS MX Lookup
    const mailServers = await getMailServers(domain);
    result.mxRecords = mailServers;

    if (mailServers.length === 0) {
      result.result = 'invalid';
      result.resultcode = RESULT_CODES.INVALID;
      result.subresult = 'no_mx_records';
      result.executiontime = (Date.now() - startTime) / 1000;
      return result;
    }

    // Step 5: SMTP Verification
    try {
      const smtpResult = await verifyWithFallback(email, mailServers);
      
      const parsedResult = parseSMTPCode(smtpResult.code);
      result.result = parsedResult.result;
      result.resultcode = parsedResult.resultcode;
      result.subresult = parsedResult.subresult;
      result.smtpCode = smtpResult.code;
      result.smtpMessage = smtpResult.message;
      
    } catch (error) {
      // SMTP verification failed
      if (isTemporaryFailure(error)) {
        result.result = 'unknown';
        result.resultcode = RESULT_CODES.UNKNOWN;
        result.subresult = 'connection_error';
      } else {
        result.result = 'unknown';
        result.resultcode = RESULT_CODES.UNKNOWN;
        result.subresult = 'smtp_error';
      }
      result.error = error.message;
    }

  } catch (error) {
    // Unexpected error
    result.result = 'unknown';
    result.resultcode = RESULT_CODES.UNKNOWN;
    result.subresult = 'verification_error';
    result.error = error.message;
  }

  // Calculate execution time
  result.executiontime = (Date.now() - startTime) / 1000;
  
  return result;
}

/**
 * Quick syntax-only validation (no SMTP)
 * @param {string} email - Email address
 * @returns {Object} - Validation result
 */
function validateSyntax(email) {
  const result = {
    email: email,
    valid: false,
    error: null,
    didyoumean: null
  };

  if (!isValidEmailFormat(email)) {
    result.error = 'Invalid email format';
    
    const suggestion = getDidYouMean(email);
    if (suggestion) {
      result.didyoumean = suggestion;
    }
    
    return result;
  }

  result.valid = true;
  result.domain = extractDomain(email);
  
  // Check for typos even with valid syntax
  const suggestion = getDidYouMean(email);
  if (suggestion) {
    result.didyoumean = suggestion;
  }
  
  return result;
}

/**
 * Batch verify multiple emails
 * @param {Array<string>} emails - Array of email addresses
 * @param {Object} options - Options { parallel: boolean, maxConcurrent: number }
 * @returns {Promise<Array>} - Array of verification results
 */
async function verifyBatch(emails, options = {}) {
  const { parallel = false, maxConcurrent = 5 } = options;

  if (!parallel) {
    // Sequential verification
    const results = [];
    for (const email of emails) {
      const result = await verifyEmail(email);
      results.push(result);
    }
    return results;
  }

  // Parallel verification with concurrency limit
  const results = [];
  for (let i = 0; i < emails.length; i += maxConcurrent) {
    const batch = emails.slice(i, i + maxConcurrent);
    const batchResults = await Promise.all(
      batch.map(email => verifyEmail(email))
    );
    results.push(...batchResults);
  }

  return results;
}

/**
 * Get statistics from verification result
 * @param {Object} result - Verification result
 * @returns {Object} - Statistics
 */
function getStats(result) {
  return {
    isValid: result.result === 'valid',
    isInvalid: result.result === 'invalid',
    isUnknown: result.result === 'unknown',
    hasTypo: result.didyoumean !== null,
    hasMX: result.mxRecords.length > 0,
    executionTime: result.executiontime
  };
}

// Example usage function
async function exampleUsage() {
  console.log('=== Email Verification Module ===\n');

  // Test 1: Valid email
  console.log('Test 1: Valid Email');
  const result1 = await verifyEmail('user@gmail.com');
  console.log(JSON.stringify(result1, null, 2));
  console.log('\n---\n');

  // Test 2: Invalid syntax
  console.log('Test 2: Invalid Syntax');
  const result2 = await verifyEmail('invalid-email');
  console.log(JSON.stringify(result2, null, 2));
  console.log('\n---\n');

  // Test 3: Typo detection
  console.log('Test 3: Typo Detection');
  const result3 = await verifyEmail('user@gmial.com');
  console.log(JSON.stringify(result3, null, 2));
  console.log('\n---\n');

  // Test 4: No MX records
  console.log('Test 4: Domain with no MX records');
  const result4 = await verifyEmail('user@example-no-mx-12345.com');
  console.log(JSON.stringify(result4, null, 2));
}

// Export functions
module.exports = {
  verifyEmail,
  validateSyntax,
  verifyBatch,
  getStats
};

// Run example if executed directly
if (require.main === module) {
  exampleUsage()
    .then(() => console.log('\nExample completed!'))
    .catch(err => console.error('Error:', err));
}