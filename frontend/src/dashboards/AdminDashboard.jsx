import React, { useMemo, useState } from 'react';
import { Routes, Route, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../utils/api';
import { LayoutDashboard, Users, Calendar, CreditCard, BarChart2, LogOut, CheckCircle, XCircle } from 'lucide-react';

const AdminHome = () => {
    const [stats, setStats] = useState({ totalUsers: 0, totalEvents: 0, totalRevenue: 0, pendingApprovals: 0 });
    const [loading, setLoading] = useState(true);

    React.useEffect(() => {
        const fetchStats = async () => {
            try {
                const res = await api.get('/dashboard/admin');
                setStats(res.data.data);
            } catch (error) {
                console.error('Dashboard fetch error', error);
            } finally {
                setLoading(false);
            }
        };
        fetchStats();
    }, []);

    if (loading) return <div>Loading dashboard...</div>;

    return (
        <div className="space-y-6">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Admin Overview</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                    <h3 className="text-gray-500 font-medium mb-2 flex items-center gap-2"><Users className="w-4 h-4 text-blue-500" /> Total Users</h3>
                    <p className="text-4xl font-black text-gray-900">{stats.totalUsers}</p>
                </div>
                <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                    <h3 className="text-gray-500 font-medium mb-2 flex items-center gap-2"><Calendar className="w-4 h-4 text-indigo-500" /> Total Events</h3>
                    <p className="text-4xl font-black text-gray-900">{stats.totalEvents}</p>
                </div>
                <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                    <h3 className="text-gray-500 font-medium mb-2 flex items-center gap-2"><CreditCard className="w-4 h-4 text-green-500" /> Total Revenue</h3>
                    <p className="text-4xl font-black text-green-600">${stats.totalRevenue}</p>
                </div>
                <div className="bg-gradient-to-br from-indigo-500 to-indigo-700 rounded-2xl p-6 text-white shadow-lg">
                    <h3 className="text-indigo-100 font-medium mb-2">Pending Approvals</h3>
                    <p className="text-4xl font-black text-white">{stats.pendingApprovals}</p>
                </div>
            </div>
        </div>
    );
};

const EventApprovals = () => {
    const { notifyError } = useToast();
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);

    const fetchEvents = async () => {
        try {
            const res = await api.get('/admin/events');
            const pendingEvents = res.data.data.filter((e) => e.status === 'pending');
            setEvents(pendingEvents);
        } catch (error) {
            console.error('Error fetching events:', error);
        } finally {
            setLoading(false);
        }
    };

    React.useEffect(() => {
        fetchEvents();
    }, []);

    const handleAction = async (id, action) => {
        try {
            const endpoint = action === 'approve' ? 'approve' : 'reject';
            await api.patch(`/admin/events/${id}/${endpoint}`);
            setEvents(events.filter((e) => e._id !== id));
        } catch (error) {
            notifyError(error.response?.data?.error || 'Failed to update event status');
        }
    };

    const documentItems = (docs = {}) => ([
        ['Organizer ID', docs.organizerIdProof],
        ['Organization', docs.organizationProof],
        ['Venue', docs.venueProof],
        ['Permit', docs.eventPermit],
        ['Bank KYC', docs.bankKycProof]
    ]);

    const getDocumentUrl = (filePath) => {
        if (!filePath) return null;
        // If it's already a full URL, return as is
        if (filePath.startsWith('http')) return filePath;
        // Base API URL may include `/api`; the uploads route is mounted at root `/uploads`
        const base = api.defaults.baseURL.replace(/\/api$/, '');
        const filename = filePath.split('\\').pop() || filePath.split('/').pop();
        return `${base}/uploads/${filename}`;
    };

    return (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 md:p-8">
            <h2 className="text-2xl font-bold text-gray-900 border-b border-gray-100 pb-6 mb-6">Event Approvals</h2>
            <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                        <tr>
                            <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Event</th>
                            <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Organizer</th>
                            <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Date</th>
                            <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Documents</th>
                            <th className="px-6 py-3 text-right text-xs font-semibold text-gray-500 uppercase">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                        {events.length === 0 ? (
                            <tr><td colSpan="5" className="text-center py-10 text-gray-500 italic">{loading ? 'Loading...' : 'No events pending approval.'}</td></tr>
                        ) : events.map((event) => (
                            <tr key={event._id} className="hover:bg-gray-50 transition-colors">
                                <td className="px-6 py-4">
                                    <div className="font-bold text-gray-900">{event.title}</div>
                                    <div className="text-xs text-gray-500">{event.category}</div>
                                </td>
                                <td className="px-6 py-4 text-sm">{event.organizerId?.name || 'Unknown'}</td>
                                <td className="px-6 py-4 text-sm">{new Date(event.date).toLocaleDateString()}</td>
                                <td className="px-6 py-4 text-sm">
                                    <div className="flex flex-wrap gap-2">
                                        {documentItems(event.documents).map(([label, filePath]) => {
                                            const url = getDocumentUrl(filePath);
                                            return url ? (
                                                <a
                                                    key={label}
                                                    href={url}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="px-2 py-1 text-xs rounded bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
                                                >
                                                    {label}
                                                </a>
                                            ) : (
                                                <span key={label} className="px-2 py-1 text-xs rounded bg-red-50 text-red-700">
                                                    {label}: Missing</span>
                                            );
                                        })}
                                    </div>
                                </td>
                                <td className="px-6 py-4 text-right">
                                    <div className="flex justify-end gap-2">
                                        <button onClick={() => handleAction(event._id, 'approve')} className="text-green-600 hover:text-green-800 bg-green-50 p-2 rounded-lg hover:bg-green-100">
                                            <CheckCircle className="w-5 h-5" />
                                        </button>
                                        <button onClick={() => handleAction(event._id, 'reject')} className="text-red-600 hover:text-red-800 bg-red-50 p-2 rounded-lg hover:bg-red-100">
                                            <XCircle className="w-5 h-5" />
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

const UserManagement = () => {
    const { notifyError } = useToast();
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [query, setQuery] = useState('');

    React.useEffect(() => {
        const fetchUsers = async () => {
            try {
                const res = await api.get('/admin/users');
                setUsers(res.data.data || []);
            } catch (error) {
                console.error('Error fetching users:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchUsers();
    }, []);

    const filteredUsers = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return users;
        return users.filter((u) => (`${u.name} ${u.email} ${u.role}`).toLowerCase().includes(q));
    }, [query, users]);

    const handleToggleBlock = async (userId) => {
        try {
            const res = await api.patch(`/admin/users/${userId}/toggle-block`);
            setUsers((prev) => prev.map((user) => (user._id === userId ? res.data.data : user)));
        } catch (error) {
            notifyError(error.response?.data?.error || 'Failed to update user');
        }
    };

    return (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 md:p-8">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-gray-100 pb-6 mb-6">
                <h2 className="text-2xl font-bold text-gray-900">User Management</h2>
                <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search by name/email/role"
                    className="border border-gray-200 rounded-lg px-3 py-2 text-sm"
                />
            </div>

            <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                        <tr>
                            <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">User</th>
                            <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Role</th>
                            <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Joined</th>
                            <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Status</th>
                            <th className="px-6 py-3 text-right text-xs font-semibold text-gray-500 uppercase">Action</th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                        {loading ? (
                            <tr><td colSpan="5" className="py-8 text-center text-gray-500">Loading users...</td></tr>
                        ) : filteredUsers.length === 0 ? (
                            <tr><td colSpan="5" className="py-8 text-center text-gray-500">No users found.</td></tr>
                        ) : filteredUsers.map((user) => (
                            <tr key={user._id} className="hover:bg-gray-50">
                                <td className="px-6 py-4">
                                    <div className="font-semibold">{user.name}</div>
                                    <div className="text-xs text-gray-500">{user.email}</div>
                                </td>
                                <td className="px-6 py-4 capitalize">{user.role}</td>
                                <td className="px-6 py-4 text-sm">{new Date(user.createdAt).toLocaleDateString()}</td>
                                <td className="px-6 py-4">
                                    <span className={`px-2 py-1 rounded-full text-xs font-semibold ${user.isBlocked ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                                        {user.isBlocked ? 'Blocked' : 'Active'}
                                    </span>
                                </td>
                                <td className="px-6 py-4 text-right">
                                    <button
                                        onClick={() => handleToggleBlock(user._id)}
                                        className={`px-3 py-1 rounded-lg text-sm font-semibold ${user.isBlocked ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}
                                    >
                                        {user.isBlocked ? 'Unblock' : 'Block'}
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

const Transactions = () => {
    const [transactions, setTransactions] = useState([]);
    const [loading, setLoading] = useState(true);

    React.useEffect(() => {
        const fetchTransactions = async () => {
            try {
                const res = await api.get('/admin/transactions');
                setTransactions(res.data.data);
            } catch (error) {
                console.error('Error fetching transactions:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchTransactions();
    }, []);

    if (loading) return <div>Loading transactions...</div>;

    return (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 md:p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-6 border-b border-gray-100 pb-6">Recent Transactions</h2>
            <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                        <tr>
                            <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Order ID</th>
                            <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">User / Event</th>
                            <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Amount</th>
                            <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Status</th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                        {transactions.length === 0 ? (
                            <tr><td colSpan="4" className="text-center py-10 text-gray-500 italic">No transactions found.</td></tr>
                        ) : transactions.map((tx) => (
                            <tr key={tx._id} className="hover:bg-gray-50 transition-colors">
                                <td className="px-6 py-4 whitespace-nowrap text-xs font-mono font-bold text-indigo-600">{tx.orderId}</td>
                                <td className="px-6 py-4 whitespace-nowrap">
                                    <div className="text-sm font-semibold text-gray-900">{tx.eventId?.title}</div>
                                    <div className="text-xs text-gray-500">{tx.userId?.email}</div>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm font-black text-gray-800">${tx.amount}</td>
                                <td className="px-6 py-4 whitespace-nowrap">
                                    <span className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full shadow-sm border ${tx.paymentStatus === 'success' ? 'bg-green-100 text-green-800 border-green-200' : 'bg-red-100 text-red-800 border-red-200'
                                        }`}>
                                        {tx.paymentStatus}
                                    </span>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

const AdminAnalytics = () => {
    const [analytics, setAnalytics] = useState({ monthlyRevenue: [], eventStatusBreakdown: [], userRoleBreakdown: [] });
    const [loading, setLoading] = useState(true);

    React.useEffect(() => {
        const fetchAnalytics = async () => {
            try {
                const res = await api.get('/admin/analytics');
                setAnalytics(res.data.data);
            } catch (error) {
                console.error('Error fetching analytics:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchAnalytics();
    }, []);

    if (loading) return <div>Loading analytics...</div>;

    return (
        <div className="space-y-6">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                <h3 className="text-xl font-bold mb-4">Monthly Revenue</h3>
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {analytics.monthlyRevenue.length === 0 && <p className="text-gray-500">No data available.</p>}
                    {analytics.monthlyRevenue.map((row) => (
                        <div key={row._id} className="border rounded-lg p-3 bg-gray-50">
                            <p className="text-sm text-gray-500">{row._id}</p>
                            <p className="text-xl font-bold text-green-700">${row.revenue}</p>
                            <p className="text-xs text-gray-600">{row.transactions} transactions</p>
                        </div>
                    ))}
                </div>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                    <h3 className="text-xl font-bold mb-4">Event Status Breakdown</h3>
                    <div className="space-y-2">
                        {analytics.eventStatusBreakdown.map((row) => (
                            <div key={row._id} className="flex justify-between border-b pb-2">
                                <span className="capitalize">{row._id}</span>
                                <span className="font-bold">{row.count}</span>
                            </div>
                        ))}
                    </div>
                </div>
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                    <h3 className="text-xl font-bold mb-4">User Role Breakdown</h3>
                    <div className="space-y-2">
                        {analytics.userRoleBreakdown.map((row) => (
                            <div key={row._id} className="flex justify-between border-b pb-2">
                                <span className="capitalize">{row._id}</span>
                                <span className="font-bold">{row.count}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};

const AdminDashboard = () => {
    const { user, logout } = useAuth();
    const location = useLocation();

    return (
        <div className="bg-gray-50 min-h-[calc(100vh-64px)] flex">
            <div className="w-64 bg-gray-900 text-gray-300 flex-shrink-0 hidden md:flex flex-col h-full sticky top-16 shadow-2xl z-10" style={{ height: 'calc(100vh - 64px)' }}>
                <div className="p-6 pb-4 border-b border-gray-800 bg-gray-950">
                    <div className="w-16 h-16 rounded-full bg-indigo-500 text-white flex items-center justify-center text-2xl font-black shadow-lg mb-4 border-2 border-indigo-400">
                        {user?.name?.charAt(0).toUpperCase() || 'A'}
                    </div>
                    <h2 className="text-xl font-bold text-white tracking-wide">{user?.name || 'Administrator'}</h2>
                    <p className="text-xs font-bold text-indigo-400 uppercase tracking-widest mt-1">Super Admin</p>
                </div>

                <nav className="flex-1 px-4 space-y-2 py-6 overflow-y-auto">
                    <Link to="/admin" className={`flex items-center px-4 py-3 rounded-xl transition-all font-medium ${location.pathname === '/admin' ? 'bg-indigo-600 text-white shadow-md' : 'hover:bg-gray-800 hover:text-white'}`}>
                        <LayoutDashboard className="w-5 h-5 mr-3" /> Dashboard
                    </Link>
                    <Link to="/admin/events" className={`flex items-center px-4 py-3 rounded-xl transition-all font-medium ${location.pathname === '/admin/events' ? 'bg-indigo-600 text-white shadow-md' : 'hover:bg-gray-800 hover:text-white'}`}>
                        <Calendar className="w-5 h-5 mr-3" /> Event Approvals
                    </Link>
                    <Link to="/admin/users" className={`flex items-center px-4 py-3 rounded-xl transition-all font-medium ${location.pathname === '/admin/users' ? 'bg-indigo-600 text-white shadow-md' : 'hover:bg-gray-800 hover:text-white'}`}>
                        <Users className="w-5 h-5 mr-3" /> Users Management
                    </Link>
                    <Link to="/admin/transactions" className={`flex items-center px-4 py-3 rounded-xl transition-all font-medium ${location.pathname === '/admin/transactions' ? 'bg-indigo-600 text-white shadow-md' : 'hover:bg-gray-800 hover:text-white'}`}>
                        <CreditCard className="w-5 h-5 mr-3" /> Transactions
                    </Link>
                    <Link to="/admin/analytics" className={`flex items-center px-4 py-3 rounded-xl transition-all font-medium ${location.pathname === '/admin/analytics' ? 'bg-indigo-600 text-white shadow-md' : 'hover:bg-gray-800 hover:text-white'}`}>
                        <BarChart2 className="w-5 h-5 mr-3" /> Analytics
                    </Link>
                </nav>

                <div className="p-4 border-t border-gray-800 bg-gray-950">
                    <button
                        onClick={logout}
                        className="w-full flex items-center px-4 py-3 text-red-500 hover:bg-red-900/50 hover:text-red-400 rounded-xl transition-all font-medium"
                    >
                        <LogOut className="w-5 h-5 mr-3" />
                        Logout System
                    </button>
                </div>
            </div>

            <div className="flex-1 p-4 sm:p-8 overflow-y-auto w-full">
                <div className="max-w-6xl mx-auto w-full">
                    <Routes>
                        <Route index element={<AdminHome />} />
                        <Route path="events" element={<EventApprovals />} />
                        <Route path="users" element={<UserManagement />} />
                        <Route path="transactions" element={<Transactions />} />
                        <Route path="analytics" element={<AdminAnalytics />} />
                    </Routes>
                </div>
            </div>
        </div>
    );
};

export default AdminDashboard;
