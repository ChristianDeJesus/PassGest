import axios from 'axios';

const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:3001/api'
});

// Interceptor para inyectar automáticamente el token JWT en cada petición
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('passgest_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
}, (error) => {
  return Promise.reject(error);
});

// Interceptor de respuesta para detectar tokens expirados y redirigir al login
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // Token inválido o expirado
      localStorage.removeItem('passgest_token');
      localStorage.removeItem('passgest_usuario');
      if (window.location.pathname !== '/login' && window.location.pathname !== '/registro') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;
