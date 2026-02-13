# Email Verifier Module

A comprehensive Node.js module for email verification using SMTP protocol with typo detection.

## Features

- ✅ **Email Syntax Validation** - RFC 5322 compliant regex validation
- ✅ **DNS MX Lookup** - Verifies mail server existence
- ✅ **SMTP Verification** - Checks if mailbox actually exists
- ✅ **Typo Detection** - Suggests corrections for common typos (gmial.com → gmail.com)
- ✅ **Detailed Results** - Comprehensive response with status codes
- ✅ **Error Handling** - Graceful handling of timeouts and failures

## Installation

```bash
npm install
```

## Usage

```javascript
const { verifyEmail } = require('./src/index');

async function main() {
  const result = await verifyEmail('user@example.com');
  console.log(result);
}

main();
```

## Response Format

```javascript
{
  email: "user@example.com",
  result: "valid",           // "valid" | "invalid" | "unknown"
  resultcode: 1,             // 1=valid, 3=unknown, 6=invalid
  subresult: "mailbox_exists",
  domain: "example.com",
  mxRecords: ["mx1.example.com"],
  executiontime: 2.5,        // seconds
  error: null,
  timestamp: "2026-02-12T10:30:00.000Z",
  didyoumean: null           // Suggested correction if typo detected
}
```

## Testing

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch
```

## License

MIT
