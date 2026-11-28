import dotenv from 'dotenv';
dotenv.config();

const isProd = process.env.NODE_ENV === 'production';

export const env = {
  isProd,
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/wanderlust',
  jwtSecret: process.env.JWT_SECRET || (isProd ? '' : 'dev-only-secret-change-me'),
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  useTransactions: process.env.USE_TRANSACTIONS === 'true',
};

if (isProd && env.jwtSecret.length < 16) {
  throw new Error('JWT_SECRET must be set to a long random value in production.');
}
