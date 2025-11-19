import axios from 'axios';

const baseUrl = import.meta.env.VITE_API_URL ?? 'http://localhost:4000/api';
const adminKey = import.meta.env.VITE_ADMIN_API_KEY ?? '';

export const adminClient = axios.create({
  baseURL: `${baseUrl}/admin`,
  headers: {
    'x-admin-key': adminKey
  }
});

export const techClient = axios.create({
  baseURL: `${baseUrl}/tech/jobs`
});
