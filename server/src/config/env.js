import dotenv from 'dotenv';

dotenv.config();

const nodeEnv = process.env.NODE_ENV || 'development';
const jwtSecret =
  process.env.JWT_SECRET ||
  (nodeEnv === 'production' ? '' : 'opsdeck-local-dev-secret-key-min-32-chars');

if (!jwtSecret || jwtSecret.length < 16) {
  throw new Error('JWT_SECRET must be set and at least 16 characters long.');
}

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv,
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/opsdeck',
  mongoTestUri: process.env.MONGO_TEST_URI || 'mongodb://127.0.0.1:27017/opsdeck_test',
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
};
