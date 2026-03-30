/**
 * Runs before any test file loads so Nest ConfigService and AWS SDK see defaults.
 */
process.env.DYNAMODB_ENDPOINT =
  process.env.DYNAMODB_ENDPOINT || 'http://127.0.0.1:8000';
process.env.AWS_REGION = process.env.AWS_REGION || 'us-east-1';
process.env.AWS_ACCESS_KEY_ID = process.env.AWS_ACCESS_KEY_ID || 'local';
process.env.AWS_SECRET_ACCESS_KEY =
  process.env.AWS_SECRET_ACCESS_KEY || 'local';
process.env.MESSAGES_TABLE = process.env.MESSAGES_TABLE || 'Messages';
process.env.USERS_TABLE = process.env.USERS_TABLE || 'Users';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'e2e-test-jwt-secret';
process.env.JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '1h';
process.env.LOG_LEVEL = process.env.LOG_LEVEL || 'error';
