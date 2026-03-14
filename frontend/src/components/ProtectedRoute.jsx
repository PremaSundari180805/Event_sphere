import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ProtectedRoute = ({ allowedRoles }) => {
    const { user, loading } = useAuth();

    if (loading) {
        return <div className="flex h-screen items-center justify-center">Loading...</div>;
    }

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    if (allowedRoles && !allowedRoles.includes(user.role)) {
        // redirect based on role
        if (user.role === 'customer') return <Navigate to="/" replace />;
        if (user.role === 'organizer') return <Navigate to="/organizer" replace />;
        if (user.role === 'admin') return <Navigate to="/admin" replace />;

        return <Navigate to="/login" replace />;
    }

    return <Outlet />;
};

export default ProtectedRoute;
