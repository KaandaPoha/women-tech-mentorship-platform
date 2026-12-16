import axios from 'axios';
import { API_BASE_URL } from '../utils/constants';

const axiosInstance = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Only redirect once, even if several parallel requests all return 401.
let redirectingToLogin = false;

axiosInstance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      const onAuthPage = ['/login', '/register'].some((p) =>
        window.location.pathname.startsWith(p)
      );
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      if (!onAuthPage && !redirectingToLogin) {
        redirectingToLogin = true;
        window.location.assign('/login?expired=1');
      }
    }
    return Promise.reject(error);
  }
);

export default axiosInstance;
