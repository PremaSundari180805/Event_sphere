import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../utils/api';

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null); // { id, name, email, role, phone, profileImage }
    const [loading, setLoading] = useState(true);

    const mapUser = (dbUser) => ({
        id: dbUser._id,
        name: dbUser.name,
        email: dbUser.email,
        role: dbUser.role,
        phone: dbUser.phone || '',
        profileImage: dbUser.profileImage || ''
    });

    // Load user data on app mount if token exists
    useEffect(() => {
        const loadUser = async () => {
            const token = localStorage.getItem('token');

            if (token) {
                try {
                    // Fetch real user info from the database
                    const res = await api.get('/auth/me');
                    setUser(mapUser(res.data.data));
                } catch (error) {
                    // If token is invalid or expired
                    console.error("Auth Error:", error.response?.data?.error || error.message);
                    logout();
                }
            }
            setLoading(false);
        };

        loadUser();
    }, []);

    // Standard Login (Calls Backend)
    const login = async (email, password) => {
        setLoading(true);
        try {
            const res = await api.post('/auth/login', { email, password });

            const { token, user: userData } = res.data;

            // Store token globally
            localStorage.setItem('token', token);

            // Update Context
            setUser(userData);
            return { success: true, role: userData.role };
        } catch (error) {
            return {
                success: false,
                error: error.response?.data?.error || 'Login failed. Please try again.'
            };
        } finally {
            setLoading(false);
        }
    };

    // Standard Register (Calls Backend)
    const register = async (name, email, password, role) => {
        setLoading(true);
        try {
            const res = await api.post('/auth/register', {
                name,
                email,
                password,
                role
            });

            const { token, user: userData } = res.data;

            // Store token globally
            localStorage.setItem('token', token);

            // Update Context
            setUser(userData);
            return { success: true, role: userData.role };
        } catch (error) {
            return {
                success: false,
                error: error.response?.data?.error || 'Registration failed. Please try again.'
            };
        } finally {
            setLoading(false);
        }
    };

    // Logout
    const logout = () => {
        setUser(null);
        localStorage.removeItem('token');
    };

    const updateProfile = async (payload) => {
        try {
            const res = await api.put('/auth/me', payload);
            setUser(mapUser(res.data.data));
            return { success: true };
        } catch (error) {
            return {
                success: false,
                error: error.response?.data?.error || 'Profile update failed.'
            };
        }
    };

    return (
        <AuthContext.Provider value={{ user, login, register, logout, updateProfile, loading }}>
            {!loading && children}
        </AuthContext.Provider>
    );
};
