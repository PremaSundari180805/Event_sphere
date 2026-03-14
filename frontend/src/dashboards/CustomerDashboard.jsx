import React from 'react';
import { Routes, Route, Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../utils/api';
import { downloadTicket } from '../utils/ticket';
import { LayoutDashboard, Ticket, CreditCard, User, LogOut, Download, Compass } from 'lucide-react';

const namePattern = /^[A-Za-z\s.'-]{2,50}$/;
const phonePattern = /^[0-9+\-\s()]{7,20}$/;

const SidebarItem = ({ to, icon, label, active }) => (
    <Link
        to={to}
        className={`flex items-center px-4 py-3 rounded-xl transition-all font-medium ${active
            ? 'bg-indigo-600 text-white shadow-md'
            : 'text-gray-600 hover:bg-gray-100 hover:text-indigo-600'
            }`}
    >
        {icon}
        {label}
    </Link>
);

const CustomerHome = () => {
    const [stats, setStats] = React.useState({ totalTickets: 0, upcomingEvents: 0, recentActivity: [] });
    const [loading, setLoading] = React.useState(true);

    React.useEffect(() => {
        const fetchDashboard = async () => {
            try {
                const res = await api.get('/dashboard/customer');
                setStats(res.data.data);
            } catch (error) {
                console.error('Dashboard fetch error', error);
            } finally {
                setLoading(false);
            }
        };
        fetchDashboard();
    }, []);

    if (loading) return <div>Loading dashboard...</div>;

    return (
        <div className="space-y-6">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Overview</h2>
            <div className="flex justify-end -mt-2 mb-2">
                <Link
                    to="/?category=all#explore-events"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 text-white font-semibold hover:bg-indigo-700 transition-colors"
                >
                    <Compass className="w-4 h-4" />
                    Explore Events
                </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-gradient-to-br from-indigo-500 to-indigo-700 rounded-2xl p-6 text-white shadow-lg">
                    <h3 className="text-indigo-100 font-medium mb-2 focus:outline-none">Total Tickets</h3>
                    <p className="text-4xl font-black">{stats.totalTickets}</p>
                </div>
                <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                    <h3 className="text-gray-500 font-medium mb-2">Upcoming Events</h3>
                    <p className="text-4xl font-black text-gray-900">{stats.upcomingEvents}</p>
                </div>
                <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                    <h3 className="text-gray-500 font-medium mb-2">Past Events</h3>
                    <p className="text-4xl font-black text-gray-900">0</p>
                </div>
            </div>

            <div className="mt-8 bg-white rounded-2xl shadow-sm border border-gray-100 p-6 overflow-hidden">
                <h3 className="text-lg font-bold text-gray-900 mb-4 border-b pb-4">Recent Activity</h3>
                <div className="space-y-4">
                    {stats.recentActivity.length === 0 && <p className="text-gray-500">No recent activity.</p>}
                    {stats.recentActivity.map((activity, i) => (
                        <div key={i} className="flex items-center justify-between py-3 border-b border-gray-50 last:border-0 last:pb-0">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center text-green-600 font-bold">OK</div>
                                <div>
                                    <p className="font-semibold text-gray-800">{activity.activity}</p>
                                    <p className="text-xs text-gray-500">{new Date(activity.date).toLocaleDateString()}</p>
                                </div>
                            </div>
                            <span className="text-sm font-bold text-gray-900">+${activity.amount}</span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

const CustomerBookings = () => {
    const navigate = useNavigate();
    const { notifySuccess, notifyError } = useToast();
    const [searchParams, setSearchParams] = useSearchParams();
    const [bookings, setBookings] = React.useState([]);
    const [loading, setLoading] = React.useState(true);

    React.useEffect(() => {
        const fetchBookings = async () => {
            try {
                const res = await api.get('/bookings/my');
                setBookings(res.data.data);
            } catch (error) {
                console.error('Bookings fetch error', error);
            } finally {
                setLoading(false);
            }
        };
        fetchBookings();
    }, []);

    React.useEffect(() => {
        const paymentStatus = searchParams.get('paymentStatus');
        if (!paymentStatus) return;

        const bookingId = searchParams.get('bookingId');
        const txnid = searchParams.get('txnid');
        if (paymentStatus === 'success') {
            notifySuccess(`Payment successful${bookingId ? ` for booking ${bookingId.slice(-8).toUpperCase()}` : ''}${txnid ? ` (Txn: ${txnid})` : ''}.`);
        } else {
            notifyError(`Payment failed${bookingId ? ` for booking ${bookingId.slice(-8).toUpperCase()}` : ''}${txnid ? ` (Txn: ${txnid})` : ''}.`);
        }

        setSearchParams({}, { replace: true });
    }, [notifyError, notifySuccess, searchParams, setSearchParams]);

    if (loading) return <div>Loading bookings...</div>;

    return (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <h2 className="text-2xl font-bold text-gray-900 mb-6 border-b pb-4 border-gray-100">My Bookings</h2>
            <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50 rounded-t-xl">
                        <tr>
                            <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider rounded-tl-xl">Event Details</th>
                            <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Seats</th>
                            <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                            <th className="px-6 py-3 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider rounded-tr-xl">Action</th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                        {bookings.length === 0 && (
                            <tr><td colSpan="4" className="px-6 py-4 text-center text-gray-500">No bookings found.</td></tr>
                        )}
                        {bookings.map((b) => (
                            <tr key={b._id} className="hover:bg-gray-50 transition-colors">
                                <td className="px-6 py-4 whitespace-nowrap">
                                    <div className="font-bold text-gray-900">{b.eventId?.title}</div>
                                    <div className="text-sm text-gray-500">{new Date(b.eventId?.date).toLocaleDateString()}</div>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-indigo-600 font-semibold">{b.seatNumbers.join(', ')}</td>
                                <td className="px-6 py-4 whitespace-nowrap">
                                    <span className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full shadow-sm border ${b.bookingStatus === 'confirmed' ? 'bg-green-100 text-green-800 border-green-200' : 'bg-yellow-100 text-yellow-800 border-yellow-200'
                                        }`}>
                                        {b.bookingStatus}
                                    </span>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                    {b.bookingStatus === 'pending' ? (
                                        <button
                                            onClick={() => navigate(`/event/${b.eventId?._id}/payment`, {
                                                state: {
                                                    bookingId: b._id,
                                                    eventId: b.eventId?._id,
                                                    eventName: b.eventId?.title || 'this event',
                                                    selectedSeats: b.seatNumbers || [],
                                                    price: b.seatNumbers?.length ? b.totalAmount / b.seatNumbers.length : 0,
                                                    totalAmount: b.totalAmount,
                                                    resumePayment: true
                                                }
                                            })}
                                            className="text-white bg-indigo-600 hover:bg-indigo-700 px-3 py-2 rounded-lg inline-flex items-center gap-1 transition-colors"
                                        >
                                            Pay Now
                                        </button>
                                    ) : (
                                        <button
                                            onClick={() => downloadTicket({
                                                bookingId: b._id,
                                                eventName: b.eventId?.title,
                                                eventDate: b.eventId?.date,
                                                eventVenue: b.eventId?.venue,
                                                seats: b.seatNumbers,
                                                amount: b.totalAmount,
                                                qrCode: b.qrCode
                                            })}
                                            className="text-indigo-600 hover:text-indigo-900 bg-indigo-50 p-2 rounded-lg hover:bg-indigo-100 inline-flex items-center gap-1 transition-colors"
                                        >
                                            <Download className="w-4 h-4" /> Ticket
                                        </button>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

const CustomerHistory = () => {
    const [rows, setRows] = React.useState([]);
    const [loading, setLoading] = React.useState(true);

    React.useEffect(() => {
        const fetchHistory = async () => {
            try {
                const res = await api.get('/bookings/history');
                setRows(res.data.data || []);
            } catch (error) {
                console.error('History fetch error', error);
            } finally {
                setLoading(false);
            }
        };
        fetchHistory();
    }, []);

    if (loading) return <div>Loading history...</div>;

    return (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <h2 className="text-2xl font-bold text-gray-900 mb-6 border-b pb-4 border-gray-100">Payment History</h2>
            <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                        <tr>
                            <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Date</th>
                            <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Event</th>
                            <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Seats</th>
                            <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Order</th>
                            <th className="px-6 py-3 text-right text-xs font-semibold text-gray-500 uppercase">Amount</th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                        {rows.length === 0 && (
                            <tr><td colSpan="5" className="px-6 py-4 text-center text-gray-500">No transactions found.</td></tr>
                        )}
                        {rows.map((tx) => (
                            <tr key={tx._id} className="hover:bg-gray-50">
                                <td className="px-6 py-4 text-sm">{new Date(tx.createdAt).toLocaleString()}</td>
                                <td className="px-6 py-4 text-sm font-semibold">{tx.eventId?.title || 'Event'}</td>
                                <td className="px-6 py-4 text-sm">{tx.bookingId?.seatNumbers?.join(', ') || '-'}</td>
                                <td className="px-6 py-4 text-xs font-mono">{tx.orderId}</td>
                                <td className="px-6 py-4 text-right text-sm font-bold">${tx.amount}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

const CustomerProfile = () => {
    const { updateProfile } = useAuth();
    const { notifyError, notifySuccess } = useToast();
    const [form, setForm] = React.useState({ name: '', email: '', phone: '', profileImage: '' });
    const [formError, setFormError] = React.useState('');
    const [loading, setLoading] = React.useState(true);
    const [saving, setSaving] = React.useState(false);

    React.useEffect(() => {
        const loadProfile = async () => {
            try {
                const res = await api.get('/auth/me');
                const u = res.data.data;
                setForm({
                    name: u.name || '',
                    email: u.email || '',
                    phone: u.phone || '',
                    profileImage: u.profileImage || ''
                });
            } catch (error) {
                console.error('Profile fetch error', error);
            } finally {
                setLoading(false);
            }
        };
        loadProfile();
    }, []);

    const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

    const onSave = async (e) => {
        e.preventDefault();
        setFormError('');

        if (!namePattern.test(form.name.trim())) {
            setFormError('Name must be 2-50 letters and can include spaces, dot, apostrophe, and hyphen.');
            return;
        }
        if (form.phone && !phonePattern.test(form.phone.trim())) {
            setFormError('Phone must be 7-20 characters in valid format.');
            return;
        }
        if (form.profileImage && !/^https?:\/\/.+/i.test(form.profileImage.trim())) {
            setFormError('Profile image URL must start with http:// or https://');
            return;
        }

        setSaving(true);
        const result = await updateProfile({
            name: form.name.trim(),
            phone: form.phone.trim(),
            profileImage: form.profileImage.trim() || undefined
        });
        setSaving(false);
        if (!result.success) {
            notifyError(result.error || 'Failed to update profile');
            return;
        }
        notifySuccess('Profile updated');
    };

    if (loading) return <div>Loading profile...</div>;

    return (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <h2 className="text-2xl font-bold text-gray-900 mb-6 border-b pb-4 border-gray-100">Profile Settings</h2>
            <form className="space-y-4 max-w-xl" onSubmit={onSave}>
                {formError && <p className="text-sm text-red-600">{formError}</p>}
                <div>
                    <label className="block text-sm font-medium mb-1">Name</label>
                    <input name="name" value={form.name} onChange={onChange} minLength={2} maxLength={50} className="w-full border rounded-lg px-3 py-2" />
                </div>
                <div>
                    <label className="block text-sm font-medium mb-1">Email</label>
                    <input name="email" value={form.email} disabled className="w-full border rounded-lg px-3 py-2 bg-gray-100" />
                </div>
                <div>
                    <label className="block text-sm font-medium mb-1">Phone</label>
                    <input name="phone" value={form.phone} onChange={onChange} minLength={7} maxLength={20} className="w-full border rounded-lg px-3 py-2" />
                </div>
                <div>
                    <label className="block text-sm font-medium mb-1">Profile Image URL</label>
                    <input name="profileImage" value={form.profileImage} onChange={onChange} className="w-full border rounded-lg px-3 py-2" />
                </div>
                <button type="submit" disabled={saving} className="bg-indigo-600 text-white px-5 py-2 rounded-lg">
                    {saving ? 'Saving...' : 'Save Changes'}
                </button>
            </form>
        </div>
    );
};

const CustomerDashboard = () => {
    const { user, logout } = useAuth();
    const location = useLocation();

    return (
        <div className="bg-gray-50 min-h-[calc(100vh-64px)] flex">
            <div className="w-64 bg-white border-r border-gray-200 flex-shrink-0 hidden md:flex flex-col h-full sticky top-16" style={{ height: 'calc(100vh - 64px)' }}>
                <div className="p-6">
                    <div className="w-16 h-16 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-2xl font-black shadow-inner border-2 border-indigo-200 mb-4">
                        {user?.name?.charAt(0).toUpperCase()}
                    </div>
                    <h2 className="text-xl font-bold text-gray-900">{user?.name}</h2>
                    <p className="text-sm text-gray-500 capitalize">{user?.role} Account</p>
                </div>

                <nav className="flex-1 px-4 space-y-2 pb-4">
                    <SidebarItem to="/customer" icon={<LayoutDashboard className="w-5 h-5 mr-3" />} label="Overview" active={location.pathname === '/customer'} />
                    <SidebarItem to="/customer/bookings" icon={<Ticket className="w-5 h-5 mr-3" />} label="My Bookings" active={location.pathname === '/customer/bookings'} />
                    <SidebarItem to="/customer/history" icon={<CreditCard className="w-5 h-5 mr-3" />} label="Payment History" active={location.pathname === '/customer/history'} />
                    <SidebarItem to="/customer/profile" icon={<User className="w-5 h-5 mr-3" />} label="Profile" active={location.pathname === '/customer/profile'} />
                </nav>

                <div className="p-4 border-t border-gray-100">
                    <button
                        onClick={logout}
                        className="w-full flex items-center px-4 py-3 text-red-600 hover:bg-red-50 hover:text-red-700 rounded-xl transition-all font-medium"
                    >
                        <LogOut className="w-5 h-5 mr-3" />
                        Logout
                    </button>
                </div>
            </div>

            <div className="flex-1 p-4 sm:p-8 overflow-y-auto">
                <div className="max-w-5xl mx-auto">
                    <Routes>
                        <Route index element={<CustomerHome />} />
                        <Route path="bookings" element={<CustomerBookings />} />
                        <Route path="history" element={<CustomerHistory />} />
                        <Route path="profile" element={<CustomerProfile />} />
                    </Routes>
                </div>
            </div>
        </div>
    );
};

export default CustomerDashboard;
