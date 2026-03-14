import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import ProtectedRoute from './components/ProtectedRoute';

// Public Pages
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import EventDetails from './pages/EventDetails';
import SeatSelection from './pages/SeatSelection';
import Payment from './pages/Payment';

// Dashboards
import CustomerDashboard from './dashboards/CustomerDashboard';
import OrganizerDashboard from './dashboards/OrganizerDashboard';
import AdminDashboard from './dashboards/AdminDashboard';

// Components
import Navbar from './components/Navbar';

function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <Router>
          <div className="flex flex-col min-h-screen">
            <Navbar />
            <main className="flex-grow">
              <Routes>
                {/* Public Routes */}
                <Route path="/" element={<Home />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/event/:id" element={<EventDetails />} />

                {/* Protected Customer Routes */}
                <Route element={<ProtectedRoute allowedRoles={['customer']} />}>
                  <Route path="/event/:id/seats" element={<SeatSelection />} />
                  <Route path="/event/:id/payment" element={<Payment />} />
                  <Route path="/customer/*" element={<CustomerDashboard />} />
                </Route>

                {/* Protected Organizer Routes */}
                <Route element={<ProtectedRoute allowedRoles={['organizer']} />}>
                  <Route path="/organizer/*" element={<OrganizerDashboard />} />
                </Route>

                {/* Protected Admin Routes */}
                <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
                  <Route path="/admin/*" element={<AdminDashboard />} />
                </Route>
              </Routes>
            </main>
          </div>
        </Router>
      </ToastProvider>
    </AuthProvider>
  );
}

export default App;
