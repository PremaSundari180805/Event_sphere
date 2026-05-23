import axios from 'axios';

// Create an Axios instance pointing to your backend API
const api = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL || 'https://eventsphere-production-1bb9.up.railway.app',
    headers: {
        'Content-Type': 'application/json',
    },
});

// Request interceptor to add the JWT token to every request automatically
api.interceptors.request.use(
    (config) => {
        // Get the token from local storage
        const token = localStorage.getItem('token');

        // If token exists, append it to the Authorization header
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }

        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

export default api;
