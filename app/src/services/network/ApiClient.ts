import axios, { AxiosInstance } from 'axios';

export const apiClient: AxiosInstance = axios.create({
  baseURL: 'https://<YOUR_CLOUD_REGION>-<YOUR_PROJECT>.cloudfunctions.net', // Phase 3 endpoint
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
});

// Add interceptor for exponential backoff on 5xx or network errors
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    // Simple retry logic can go here. For now, reject to trigger queueing
    return Promise.reject(error);
  }
);
