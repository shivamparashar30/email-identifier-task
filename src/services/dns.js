/**
 * DNS MX Lookup Service
 * Queries DNS to get mail exchange records for a domain
 */

const dns = require('dns').promises;
const { TIMEOUTS } = require('../utils/constants');

/**
 * Perform MX lookup for a domain with timeout
 * @param {string} domain - Domain to lookup
 * @returns {Promise<Array>} - Array of MX records sorted by priority
 */
async function lookupMXRecords(domain) {
  if (!domain || typeof domain !== 'string') {
    throw new Error('Invalid domain provided');
  }

  try {
    // Create promise with timeout
    const mxRecords = await Promise.race([
      dns.resolveMx(domain),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error('DNS lookup timeout')), TIMEOUTS.DNS_LOOKUP)
      )
    ]);

    // Sort by priority (lower priority value = higher priority)
    const sortedRecords = mxRecords
      .sort((a, b) => a.priority - b.priority)
      .map(record => ({
        exchange: record.exchange,
        priority: record.priority
      }));

    return sortedRecords;
  } catch (error) {
    // Handle specific DNS errors
    if (error.code === 'ENODATA' || error.code === 'ENOTFOUND') {
      return [];
    }
    throw error;
  }
}

/**
 * Get mail servers (exchange names only) from MX records
 * @param {string} domain - Domain to lookup
 * @returns {Promise<Array<string>>} - Array of mail server hostnames
 */
async function getMailServers(domain) {
  try {
    const mxRecords = await lookupMXRecords(domain);
    return mxRecords.map(record => record.exchange);
  } catch (error) {
    // Don't log errors for expected DNS failures (no MX records)
    const expectedErrors = ['ENODATA', 'ENOTFOUND', 'EBADNAME'];
    if (!expectedErrors.includes(error.code)) {
      console.error(`Error getting mail servers for ${domain}:`, error.message);
    }
    return [];
  }
}

/**
 * Check if domain has MX records
 * @param {string} domain - Domain to check
 * @returns {Promise<boolean>} - True if MX records exist
 */
async function hasMXRecords(domain) {
  try {
    const mxRecords = await lookupMXRecords(domain);
    return mxRecords.length > 0;
  } catch (error) {
    return false;
  }
}

/**
 * Get primary mail server (highest priority)
 * @param {string} domain - Domain to lookup
 * @returns {Promise<string|null>} - Primary mail server or null
 */
async function getPrimaryMailServer(domain) {
  try {
    const mxRecords = await lookupMXRecords(domain);
    
    if (mxRecords.length === 0) {
      return null;
    }

    // Return the first record (highest priority due to sorting)
    return mxRecords[0].exchange;
  } catch (error) {
    return null;
  }
}

/**
 * Get detailed MX information
 * @param {string} domain - Domain to lookup
 * @returns {Promise<Object>} - { exists: boolean, records: Array, primary: string|null }
 */
async function getMXInfo(domain) {
  try {
    const mxRecords = await lookupMXRecords(domain);
    
    return {
      exists: mxRecords.length > 0,
      records: mxRecords,
      primary: mxRecords.length > 0 ? mxRecords[0].exchange : null,
      count: mxRecords.length
    };
  } catch (error) {
    return {
      exists: false,
      records: [],
      primary: null,
      count: 0,
      error: error.message
    };
  }
}

/**
 * Validate domain and perform MX lookup
 * @param {string} domain - Domain to validate
 * @returns {Promise<Object>} - Validation result
 */
async function validateDomain(domain) {
  if (!domain || typeof domain !== 'string') {
    return {
      valid: false,
      error: 'Invalid domain'
    };
  }

  try {
    const mxInfo = await getMXInfo(domain);
    
    return {
      valid: mxInfo.exists,
      domain: domain,
      mxRecords: mxInfo.records.map(r => r.exchange),
      primaryMX: mxInfo.primary,
      error: mxInfo.error || null
    };
  } catch (error) {
    return {
      valid: false,
      domain: domain,
      mxRecords: [],
      primaryMX: null,
      error: error.message
    };
  }
}

module.exports = {
  lookupMXRecords,
  getMailServers,
  hasMXRecords,
  getPrimaryMailServer,
  getMXInfo,
  validateDomain
};