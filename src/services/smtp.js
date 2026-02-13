/**
 * SMTP Verification Service
 * Connects to mail server and verifies mailbox existence
 */

const net = require('net');
const { TIMEOUTS, SMTP_CODES } = require('../utils/constants');

/**
 * Verify email address via SMTP
 * @param {string} email - Email address to verify
 * @param {string} mailServer - Mail server hostname
 * @param {number} port - SMTP port (default: 25)
 * @returns {Promise<Object>} - Verification result
 */
async function verifyViaSMTP(email, mailServer, port = 25) {
  return new Promise((resolve, reject) => {
    const client = new net.Socket();
    let response = '';
    let step = 0;
    
    const commands = [
      `EHLO verify.email\r\n`,
      `MAIL FROM:<verify@verify.email>\r\n`,
      `RCPT TO:<${email}>\r\n`,
      `QUIT\r\n`
    ];

    // Set connection timeout
    const connectionTimeout = setTimeout(() => {
      client.destroy();
      reject(new Error('Connection timeout'));
    }, TIMEOUTS.SMTP_CONNECT);

    // Set command timeout
    let commandTimeout = null;

    const resetCommandTimeout = () => {
      if (commandTimeout) clearTimeout(commandTimeout);
      commandTimeout = setTimeout(() => {
        client.destroy();
        reject(new Error('Command timeout'));
      }, TIMEOUTS.SMTP_COMMAND);
    };

    client.connect(port, mailServer, () => {
      clearTimeout(connectionTimeout);
      resetCommandTimeout();
    });

    client.on('data', (data) => {
      response += data.toString();
      
      // Check if we have a complete response (ends with \r\n)
      if (!response.endsWith('\r\n')) {
        return;
      }

      resetCommandTimeout();
      
      const code = parseInt(response.substring(0, 3));
      const lines = response.trim().split('\r\n');
      const lastLine = lines[lines.length - 1];

      // Handle different steps
      if (step === 0) {
        // Initial connection response (220)
        if (code === 220) {
          client.write(commands[step]);
          step++;
          response = '';
        } else {
          client.destroy();
          reject(new Error(`Connection failed: ${code}`));
        }
      } else if (step === 1) {
        // EHLO response (250)
        if (code === 250) {
          client.write(commands[step]);
          step++;
          response = '';
        } else {
          client.destroy();
          reject(new Error(`EHLO failed: ${code}`));
        }
      } else if (step === 2) {
        // MAIL FROM response (250)
        if (code === 250) {
          client.write(commands[step]);
          step++;
          response = '';
        } else {
          client.destroy();
          reject(new Error(`MAIL FROM failed: ${code}`));
        }
      } else if (step === 3) {
        // RCPT TO response (critical step)
        client.write(commands[step]); // Send QUIT
        
        clearTimeout(commandTimeout);
        
        const result = {
          code,
          message: lastLine,
          success: false,
          exists: false
        };

        if (SMTP_CODES.SUCCESS.includes(code)) {
          // 250, 251 = Mailbox exists
          result.success = true;
          result.exists = true;
          result.status = 'valid';
        } else if (SMTP_CODES.TEMPORARY_FAILURE.includes(code)) {
          // 450, 451, 452 = Temporary failure, greylisting
          result.status = 'unknown';
          result.greylisted = true;
        } else if (SMTP_CODES.PERMANENT_FAILURE.includes(code)) {
          // 550, 551, 552, 553 = Mailbox doesn't exist
          result.status = 'invalid';
          result.exists = false;
        } else {
          // Other codes
          result.status = 'unknown';
        }

        // Close connection gracefully
        setTimeout(() => {
          client.destroy();
          resolve(result);
        }, 100);
      }
    });

    client.on('error', (err) => {
      clearTimeout(connectionTimeout);
      clearTimeout(commandTimeout);
      reject(err);
    });

    client.on('timeout', () => {
      client.destroy();
      reject(new Error('Socket timeout'));
    });
  });
}

/**
 * Verify email with fallback to multiple MX servers
 * @param {string} email - Email address to verify
 * @param {Array<string>} mailServers - Array of mail servers to try
 * @returns {Promise<Object>} - Verification result
 */
async function verifyWithFallback(email, mailServers) {
  if (!mailServers || mailServers.length === 0) {
    throw new Error('No mail servers provided');
  }

  let lastError = null;

  // Try each mail server in order
  for (const mailServer of mailServers) {
    try {
      const result = await verifyViaSMTP(email, mailServer);
      return {
        ...result,
        mailServer,
        attempted: mailServers.indexOf(mailServer) + 1,
        totalServers: mailServers.length
      };
    } catch (error) {
      lastError = error;
      // Continue to next server
      continue;
    }
  }

  // All servers failed
  throw lastError || new Error('All mail servers failed');
}

/**
 * Parse SMTP response code to determine result
 * @param {number} code - SMTP response code
 * @returns {Object} - { result: string, subresult: string }
 */
function parseSMTPCode(code) {
  if (SMTP_CODES.SUCCESS.includes(code)) {
    return {
      result: 'valid',
      resultcode: 1,
      subresult: 'mailbox_exists'
    };
  } else if (SMTP_CODES.TEMPORARY_FAILURE.includes(code)) {
    return {
      result: 'unknown',
      resultcode: 3,
      subresult: 'greylisted'
    };
  } else if (SMTP_CODES.PERMANENT_FAILURE.includes(code)) {
    return {
      result: 'invalid',
      resultcode: 6,
      subresult: 'mailbox_does_not_exist'
    };
  } else {
    return {
      result: 'unknown',
      resultcode: 3,
      subresult: 'unknown_response'
    };
  }
}

/**
 * Check if SMTP error indicates temporary failure
 * @param {Error} error - Error object
 * @returns {boolean}
 */
function isTemporaryFailure(error) {
  const tempErrors = [
    'timeout',
    'ETIMEDOUT',
    'ECONNREFUSED',
    'ECONNRESET',
    'greylisted'
  ];

  return tempErrors.some(err => 
    error.message.toLowerCase().includes(err.toLowerCase()) ||
    error.code === err
  );
}

module.exports = {
  verifyViaSMTP,
  verifyWithFallback,
  parseSMTPCode,
  isTemporaryFailure
};
