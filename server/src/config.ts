import dotenv from 'dotenv';

dotenv.config();

const required = (key: string, fallback?: string) => {
  const value = process.env[key] ?? fallback;
  if (!value) {
    throw new Error(`Missing required env var ${key}`);
  }
  return value;
};

export const config = {
  port: Number(process.env.PORT ?? 4000),
  databaseUrl: required('DATABASE_URL'),
  adminApiKey: required('ADMIN_API_KEY'),
  uploadDir: process.env.UPLOAD_DIR ?? 'uploads',
  baseUrl: process.env.BASE_URL ?? 'http://localhost:4000'
};
