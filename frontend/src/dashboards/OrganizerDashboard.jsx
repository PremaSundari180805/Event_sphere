import React, { useState } from 'react';
import { Routes, Route, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../utils/api';
import { LayoutDashboard, CalendarPlus, CalendarDays, Users, DollarSign, LogOut, Receipt } from 'lucide-react';

const eventTitlePattern = /^.{3,100}$/;
const descriptionPattern = /^.{20,2000}$/s;
const venuePattern = /^.{3,150}$/;
const isValidUrl = (value) => /^https?:\/\/.+/i.test((value || '').trim());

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

const OrganizerHome = () => {
    const [stats, setStats] = useState({ totalEvents: 0, ticketsSold: 0, totalRevenue: 0, confirmedTransactions: 0 });
    const [loading, setLoading] = useState(true);

    React.useEffect(() => {
        const fetchStats = async () => {
            try {
                const res = await api.get('/dashboard/organizer');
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
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Organizer Dashboard</h2>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="bg-gradient-to-br from-indigo-500 to-indigo-700 rounded-2xl p-6 text-white shadow-lg">
                    <h3 className="text-indigo-100 font-medium mb-2">Total Events</h3>
                    <p className="text-4xl font-black">{stats.totalEvents}</p>
                </div>
                <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                    <h3 className="text-gray-500 font-medium mb-2">Tickets Sold</h3>
                    <p className="text-4xl font-black text-gray-900">{stats.ticketsSold}</p>
                </div>
                <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                    <h3 className="text-gray-500 font-medium mb-2">Total Revenue</h3>
                    <p className="text-4xl font-black text-green-600">${stats.totalRevenue}</p>
                </div>
                <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                    <h3 className="text-gray-500 font-medium mb-2">Transactions</h3>
                    <p className="text-4xl font-black text-indigo-600">{stats.confirmedTransactions}</p>
                </div>
            </div>
        </div>
    );
};

const CreateEvent = () => {
    const { notifyError, notifySuccess } = useToast();
    const [loading, setLoading] = useState(false);
    const [fieldErrors, setFieldErrors] = useState({});

    const [formData, setFormData] = useState({
        title: '',
        description: '',
        date: '',
        category: 'music',
        venue: '',
        ticketPrice: '',
        totalSeats: '',
        bannerImage: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80'
    });

    const [files, setFiles] = useState({
        organizerIdProof: null,
        organizationProof: null,
        venueProof: null,
        eventPermit: null,
        bankKycProof: null
    });

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData({ ...formData, [name]: value });
        // Clear field error when user starts typing
        if (fieldErrors[name]) {
            setFieldErrors({ ...fieldErrors, [name]: '' });
        }
    };

    const handleFileChange = (e) => {
        const { name, files: fileList } = e.target;
        setFiles({ ...files, [name]: fileList[0] });
        // Clear field error when user selects a file
        if (fieldErrors[name]) {
            setFieldErrors({ ...fieldErrors, [name]: '' });
        }
    };

    const validateField = (name, value) => {
        switch (name) {
            case 'title':
                if (!value.trim()) return 'Event title is required';
                if (!eventTitlePattern.test(value.trim())) return 'Title must be between 3 and 100 characters';
                return '';
            case 'description':
                if (!value.trim()) return 'Description is required';
                if (!descriptionPattern.test(value.trim())) return 'Description must be between 20 and 2000 characters';
                return '';
            case 'venue':
                if (!value.trim()) return 'Venue is required';
                if (!venuePattern.test(value.trim())) return 'Venue must be between 3 and 150 characters';
                return '';
            case 'date':
                if (!value) return 'Date & time is required';
                if (new Date(value).getTime() <= Date.now()) return 'Event date & time must be in the future';
                return '';
            case 'ticketPrice':
                if (value === '') return 'Ticket price is required';
                if (Number(value) < 0) return 'Ticket price must be a positive number';
                return '';
            case 'totalSeats':
                if (value === '') return 'Total seats is required';
                if (!Number.isInteger(Number(value)) || Number(value) < 1) return 'Total seats must be at least 1';
                return '';
            case 'bannerImage':
                if (value && !isValidUrl(value)) return 'Banner image must be a valid URL';
                return '';
            default:
                return '';
        }
    };

    const validateForm = () => {
        const errors = {};
        let isValid = true;

        // Validate form fields
        Object.keys(formData).forEach(key => {
            const error = validateField(key, formData[key]);
            if (error) {
                errors[key] = error;
                isValid = false;
            }
        });

        // Validate required files
        const requiredDocs = ['organizerIdProof', 'organizationProof', 'venueProof', 'eventPermit', 'bankKycProof'];
        requiredDocs.forEach(doc => {
            if (!files[doc]) {
                errors[doc] = `${doc.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())} is required`;
                isValid = false;
            }
        });

        setFieldErrors(errors);
        return isValid;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!validateForm()) {
            return;
        }

        setLoading(true);
        try {
            const submitData = new FormData();
            submitData.append('title', formData.title.trim());
            submitData.append('description', formData.description.trim());
            submitData.append('date', formData.date);
            submitData.append('category', formData.category);
            submitData.append('venue', formData.venue.trim());
            submitData.append('ticketPrice', formData.ticketPrice);
            submitData.append('totalSeats', formData.totalSeats);
            submitData.append('bannerImage', formData.bannerImage.trim());

            // Append files
            submitData.append('organizerIdProof', files.organizerIdProof);
            submitData.append('organizationProof', files.organizationProof);
            submitData.append('venueProof', files.venueProof);
            submitData.append('eventPermit', files.eventPermit);
            submitData.append('bankKycProof', files.bankKycProof);

            await api.post('/events', submitData, {
                headers: {
                    'Content-Type': 'multipart/form-data'
                }
            });
            notifySuccess('Event created and sent for admin approval.');
            setFormData({
                title: '',
                description: '',
                date: '',
                category: 'music',
                venue: '',
                ticketPrice: '',
                totalSeats: '',
                bannerImage: ''
            });
            setFiles({
                organizerIdProof: null,
                organizationProof: null,
                venueProof: null,
                eventPermit: null,
                bankKycProof: null
            });
            setFieldErrors({});
        } catch (error) {
            console.error(error);
            notifyError(error.response?.data?.error || 'Failed to create event');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-6 border-b pb-4">Create New Event</h2>

            <form onSubmit={handleSubmit} className="space-y-8">
                {/* Basic Event Information */}
                <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Event Details</h3>
                    <div className="grid md:grid-cols-2 gap-6">
                        <div className="col-span-2">
                            <label className="block text-sm font-medium text-gray-700 mb-2">Event Title *</label>
                            <input type="text" name="title" value={formData.title} onChange={handleChange} minLength={3} maxLength={100} className={`w-full rounded-lg shadow-sm py-2.5 px-4 border ${fieldErrors.title ? 'border-red-500 bg-red-50 focus:ring-red-500 focus:border-red-500' : 'border-gray-300 bg-gray-50 focus:ring-indigo-500 focus:border-indigo-500'}`} />
                            {fieldErrors.title && <p className="text-sm text-red-600 mt-1">{fieldErrors.title}</p>}
                        </div>
                        <div className="col-span-2">
                            <label className="block text-sm font-medium text-gray-700 mb-2">Description *</label>
                            <textarea name="description" value={formData.description} onChange={handleChange} rows={4} minLength={20} maxLength={2000} className={`w-full rounded-lg shadow-sm py-2.5 px-4 border ${fieldErrors.description ? 'border-red-500 bg-red-50 focus:ring-red-500 focus:border-red-500' : 'border-gray-300 bg-gray-50 focus:ring-indigo-500 focus:border-indigo-500'}`}></textarea>
                            {fieldErrors.description && <p className="text-sm text-red-600 mt-1">{fieldErrors.description}</p>}
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Date & Time *</label>
                            <input type="datetime-local" name="date" value={formData.date} onChange={handleChange} className={`w-full rounded-lg shadow-sm py-2.5 px-4 border ${fieldErrors.date ? 'border-red-500 bg-red-50 focus:ring-red-500 focus:border-red-500' : 'border-gray-300 bg-gray-50 focus:ring-indigo-500 focus:border-indigo-500'}`} />
                            {fieldErrors.date && <p className="text-sm text-red-600 mt-1">{fieldErrors.date}</p>}
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Category *</label>
                            <select name="category" value={formData.category} onChange={handleChange} className="w-full rounded-lg shadow-sm py-2.5 px-4 border border-gray-300 bg-gray-50 focus:ring-indigo-500 focus:border-indigo-500">
                                <option value="music">Music</option>
                                <option value="tech">Tech</option>
                                <option value="sports">Sports</option>
                                <option value="workshop">Workshop</option>
                            </select>
                        </div>
                        <div className="col-span-2">
                            <label className="block text-sm font-medium text-gray-700 mb-2">Venue Location *</label>
                            <input type="text" name="venue" value={formData.venue} onChange={handleChange} minLength={3} maxLength={150} className={`w-full rounded-lg shadow-sm py-2.5 px-4 border ${fieldErrors.venue ? 'border-red-500 bg-red-50 focus:ring-red-500 focus:border-red-500' : 'border-gray-300 bg-gray-50 focus:ring-indigo-500 focus:border-indigo-500'}`} />
                            {fieldErrors.venue && <p className="text-sm text-red-600 mt-1">{fieldErrors.venue}</p>}
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Ticket Price ($) *</label>
                            <input type="number" name="ticketPrice" value={formData.ticketPrice} onChange={handleChange} min="0" step="0.01" className={`w-full rounded-lg shadow-sm py-2.5 px-4 border ${fieldErrors.ticketPrice ? 'border-red-500 bg-red-50 focus:ring-red-500 focus:border-red-500' : 'border-gray-300 bg-gray-50 focus:ring-indigo-500 focus:border-indigo-500'}`} />
                            {fieldErrors.ticketPrice && <p className="text-sm text-red-600 mt-1">{fieldErrors.ticketPrice}</p>}
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Total Seats *</label>
                            <input type="number" name="totalSeats" value={formData.totalSeats} onChange={handleChange} min="1" className={`w-full rounded-lg shadow-sm py-2.5 px-4 border ${fieldErrors.totalSeats ? 'border-red-500 bg-red-50 focus:ring-red-500 focus:border-red-500' : 'border-gray-300 bg-gray-50 focus:ring-indigo-500 focus:border-indigo-500'}`} />
                            {fieldErrors.totalSeats && <p className="text-sm text-red-600 mt-1">{fieldErrors.totalSeats}</p>}
                        </div>
                        <div className="col-span-2">
                            <label className="block text-sm font-medium text-gray-700 mb-2">Banner Image URL</label>
                            <input type="url" name="bannerImage" value={formData.bannerImage} onChange={handleChange} className={`w-full rounded-lg shadow-sm py-2.5 px-4 border ${fieldErrors.bannerImage ? 'border-red-500 bg-red-50 focus:ring-red-500 focus:border-red-500' : 'border-gray-300 bg-gray-50 focus:ring-indigo-500 focus:border-indigo-500'}`} />
                            {fieldErrors.bannerImage && <p className="text-sm text-red-600 mt-1">{fieldErrors.bannerImage}</p>}
                        </div>
                    </div>
                </div>

                {/* Required Documents Section */}
                <div className="border-t pt-8">
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">Verification Documents</h3>
                    <p className="text-sm text-gray-600 mb-4">All documents must be in PDF, JPG, or PNG format (Max 5MB each)</p>
                    <div className="grid md:grid-cols-2 gap-6">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Organizer ID Proof *</label>
                            <input type="file" name="organizerIdProof" onChange={handleFileChange} accept=".pdf,.jpg,.jpeg,.png" className={`w-full rounded-lg shadow-sm py-2.5 px-4 border ${fieldErrors.organizerIdProof ? 'border-red-500 bg-red-50' : 'border-gray-300 bg-gray-50'}`} />
                            {fieldErrors.organizerIdProof && <p className="text-sm text-red-600 mt-1">{fieldErrors.organizerIdProof}</p>}
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Organization Proof *</label>
                            <input type="file" name="organizationProof" onChange={handleFileChange} accept=".pdf,.jpg,.jpeg,.png" className={`w-full rounded-lg shadow-sm py-2.5 px-4 border ${fieldErrors.organizationProof ? 'border-red-500 bg-red-50' : 'border-gray-300 bg-gray-50'}`} />
                            {fieldErrors.organizationProof && <p className="text-sm text-red-600 mt-1">{fieldErrors.organizationProof}</p>}
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Venue Proof *</label>
                            <input type="file" name="venueProof" onChange={handleFileChange} accept=".pdf,.jpg,.jpeg,.png" className={`w-full rounded-lg shadow-sm py-2.5 px-4 border ${fieldErrors.venueProof ? 'border-red-500 bg-red-50' : 'border-gray-300 bg-gray-50'}`} />
                            {fieldErrors.venueProof && <p className="text-sm text-red-600 mt-1">{fieldErrors.venueProof}</p>}
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Event Permit *</label>
                            <input type="file" name="eventPermit" onChange={handleFileChange} accept=".pdf,.jpg,.jpeg,.png" className={`w-full rounded-lg shadow-sm py-2.5 px-4 border ${fieldErrors.eventPermit ? 'border-red-500 bg-red-50' : 'border-gray-300 bg-gray-50'}`} />
                            {fieldErrors.eventPermit && <p className="text-sm text-red-600 mt-1">{fieldErrors.eventPermit}</p>}
                        </div>
                        <div className="col-span-2">
                            <label className="block text-sm font-medium text-gray-700 mb-2">Bank KYC Proof *</label>
                            <input type="file" name="bankKycProof" onChange={handleFileChange} accept=".pdf,.jpg,.jpeg,.png" className={`w-full rounded-lg shadow-sm py-2.5 px-4 border ${fieldErrors.bankKycProof ? 'border-red-500 bg-red-50' : 'border-gray-300 bg-gray-50'}`} />
                            {fieldErrors.bankKycProof && <p className="text-sm text-red-600 mt-1">{fieldErrors.bankKycProof}</p>}
                        </div>
                    </div>
                </div>

                <div className="pt-4 flex justify-end">
                    <button type="submit" disabled={loading} className="inline-flex justify-center items-center py-3 px-8 border border-transparent shadow-lg text-sm font-bold rounded-xl text-white bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-400">
                        {loading ? 'Creating...' : 'Publish Event'}
                    </button>
                </div>
            </form>
        </div>
    );
};

const OrganizerEvents = () => {
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);

    React.useEffect(() => {
        const fetchEvents = async () => {
            try {
                const res = await api.get('/events/my');
                setEvents(res.data.data || []);
            } catch (error) {
                console.error('My events fetch error', error);
            } finally {
                setLoading(false);
            }
        };
        fetchEvents();
    }, []);

    if (loading) return <div>Loading events...</div>;

    return (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <h2 className="text-2xl font-bold text-gray-900 mb-6 border-b pb-4">My Events</h2>
            <div className="grid md:grid-cols-2 gap-4">
                {events.length === 0 && <p className="text-gray-500">No events created yet.</p>}
                {events.map((event) => (
                    <div key={event._id} className="border rounded-xl p-4 bg-gray-50">
                        <h3 className="font-bold text-gray-900">{event.title}</h3>
                        <p className="text-sm text-gray-500">{new Date(event.date).toLocaleString()}</p>
                        <p className="text-sm text-gray-600 mt-1">{event.venue}</p>
                        <div className="mt-3 flex items-center justify-between">
                            <span className="text-sm font-semibold text-indigo-700">${event.ticketPrice}</span>
                            <span className={`text-xs px-2 py-1 rounded-full font-semibold ${event.status === 'approved' ? 'bg-green-100 text-green-700' : event.status === 'rejected' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'}`}>
                                {event.status}
                            </span>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

const OrganizerBookings = () => {
    const [events, setEvents] = useState([]);
    const [selectedEventId, setSelectedEventId] = useState('');
    const [bookings, setBookings] = useState([]);
    const [loadingEvents, setLoadingEvents] = useState(true);
    const [loadingBookings, setLoadingBookings] = useState(false);

    React.useEffect(() => {
        const fetchEvents = async () => {
            try {
                const res = await api.get('/events/my');
                const list = res.data.data || [];
                setEvents(list);
                if (list.length > 0) setSelectedEventId(list[0]._id);
            } catch (error) {
                console.error('Organizer events fetch error', error);
            } finally {
                setLoadingEvents(false);
            }
        };
        fetchEvents();
    }, []);

    React.useEffect(() => {
        const fetchBookings = async () => {
            if (!selectedEventId) return;
            setLoadingBookings(true);
            try {
                const res = await api.get(`/events/bookings/${selectedEventId}`);
                setBookings(res.data.data || []);
            } catch (error) {
                console.error('Bookings fetch error', error);
            } finally {
                setLoadingBookings(false);
            }
        };
        fetchBookings();
    }, [selectedEventId]);

    if (loadingEvents) return <div>Loading bookings...</div>;

    return (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6 border-b pb-4">
                <h2 className="text-2xl font-bold text-gray-900">Bookings Management</h2>
                <select
                    className="border rounded-lg px-3 py-2"
                    value={selectedEventId}
                    onChange={(e) => setSelectedEventId(e.target.value)}
                >
                    {events.map((event) => (
                        <option key={event._id} value={event._id}>{event.title}</option>
                    ))}
                </select>
            </div>

            {loadingBookings ? (
                <div>Loading event bookings...</div>
            ) : (
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Customer</th>
                                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Email</th>
                                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Seats</th>
                                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Status</th>
                                <th className="px-6 py-3 text-right text-xs font-semibold text-gray-500 uppercase">Amount</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {bookings.length === 0 && (
                                <tr><td colSpan="5" className="px-6 py-4 text-center text-gray-500">No bookings found.</td></tr>
                            )}
                            {bookings.map((booking) => (
                                <tr key={booking._id}>
                                    <td className="px-6 py-4 text-sm font-semibold">{booking.userId?.name || '-'}</td>
                                    <td className="px-6 py-4 text-sm">{booking.userId?.email || '-'}</td>
                                    <td className="px-6 py-4 text-sm">{booking.seatNumbers.join(', ')}</td>
                                    <td className="px-6 py-4 text-sm capitalize">{booking.bookingStatus}</td>
                                    <td className="px-6 py-4 text-right text-sm font-bold">${booking.totalAmount}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
};

const OrganizerRevenue = () => (
    <OrganizerTransactions />
);

const OrganizerTransactions = () => {
    const [rows, setRows] = useState([]);
    const [loading, setLoading] = useState(true);

    React.useEffect(() => {
        const loadTransactions = async () => {
            try {
                const res = await api.get('/dashboard/organizer/transactions');
                setRows(res.data.data || []);
            } catch (error) {
                console.error('Organizer transactions fetch error', error);
            } finally {
                setLoading(false);
            }
        };
        loadTransactions();
    }, []);

    const totalRevenue = rows.reduce((sum, row) => sum + Number(row.amount || 0), 0);

    if (loading) return <div>Loading transactions...</div>;

    return (
        <div className="space-y-6">
            <h2 className="text-2xl font-bold text-gray-900">Organizer Transactions</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                    <h3 className="text-gray-500 font-medium mb-2">Total Revenue</h3>
                    <p className="text-4xl font-black text-green-600">${totalRevenue.toFixed(2)}</p>
                </div>
                <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                    <h3 className="text-gray-500 font-medium mb-2">Successful Transactions</h3>
                    <p className="text-4xl font-black text-indigo-600">{rows.length}</p>
                </div>
                <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                    <h3 className="text-gray-500 font-medium mb-2">Latest Payment</h3>
                    <p className="text-sm font-semibold text-gray-900">
                        {rows[0] ? new Date(rows[0].createdAt).toLocaleString() : 'No payments yet'}
                    </p>
                </div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                    <Receipt className="w-5 h-5 text-indigo-600" />
                    Transactions List
                </h3>
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Date</th>
                                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Customer</th>
                                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Event</th>
                                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Seats</th>
                                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Order</th>
                                <th className="px-6 py-3 text-right text-xs font-semibold text-gray-500 uppercase">Amount</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {rows.length === 0 && (
                                <tr><td colSpan="6" className="px-6 py-4 text-center text-gray-500">No transactions found.</td></tr>
                            )}
                            {rows.map((tx) => (
                                <tr key={tx._id} className="hover:bg-gray-50">
                                    <td className="px-6 py-4 text-sm">{new Date(tx.createdAt).toLocaleString()}</td>
                                    <td className="px-6 py-4 text-sm">
                                        <p className="font-semibold text-gray-900">{tx.userId?.name || '-'}</p>
                                        <p className="text-xs text-gray-500">{tx.userId?.email || ''}</p>
                                    </td>
                                    <td className="px-6 py-4 text-sm font-semibold">{tx.eventId?.title || 'Event'}</td>
                                    <td className="px-6 py-4 text-sm">{tx.bookingId?.seatNumbers?.join(', ') || '-'}</td>
                                    <td className="px-6 py-4 text-xs font-mono">{tx.orderId}</td>
                                    <td className="px-6 py-4 text-right text-sm font-bold">${Number(tx.amount || 0).toFixed(2)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

const OrganizerDashboard = () => {
    const { user, logout } = useAuth();
    const location = useLocation();

    return (
        <div className="bg-gray-50 min-h-[calc(100vh-64px)] flex">
            <div className="w-64 bg-white border-r border-gray-200 flex-shrink-0 hidden md:flex flex-col h-full sticky top-16" style={{ height: 'calc(100vh - 64px)' }}>
                <div className="p-6 pb-4 border-b border-gray-100">
                    <div className="w-16 h-16 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-2xl font-black shadow-inner border-2 border-indigo-200 mb-4">
                        {user?.name?.charAt(0).toUpperCase()}
                    </div>
                    <h2 className="text-xl font-bold text-gray-900">{user?.name}</h2>
                    <p className="text-xs font-semibold text-indigo-600 uppercase tracking-wider mt-1">{user?.role} Panel</p>
                </div>

                <nav className="flex-1 px-4 space-y-2 py-6 overflow-y-auto">
                    <SidebarItem to="/organizer" icon={<LayoutDashboard className="w-5 h-5 mr-3" />} label="Dashboard" active={location.pathname === '/organizer'} />
                    <SidebarItem to="/organizer/create" icon={<CalendarPlus className="w-5 h-5 mr-3" />} label="Create Event" active={location.pathname === '/organizer/create'} />
                    <SidebarItem to="/organizer/events" icon={<CalendarDays className="w-5 h-5 mr-3" />} label="My Events" active={location.pathname === '/organizer/events'} />
                    <SidebarItem to="/organizer/bookings" icon={<Users className="w-5 h-5 mr-3" />} label="Bookings" active={location.pathname === '/organizer/bookings'} />
                    <SidebarItem to="/organizer/revenue" icon={<DollarSign className="w-5 h-5 mr-3" />} label="Revenue" active={location.pathname === '/organizer/revenue'} />
                </nav>

                <div className="p-4 border-t border-gray-100">
                    <button onClick={logout} className="w-full flex items-center px-4 py-3 text-red-600 hover:bg-red-50 hover:text-red-700 rounded-xl transition-all font-medium">
                        <LogOut className="w-5 h-5 mr-3" />
                        Logout
                    </button>
                </div>
            </div>

            <div className="flex-1 p-4 sm:p-8 overflow-y-auto w-full">
                <div className="max-w-6xl mx-auto w-full">
                    <Routes>
                        <Route index element={<OrganizerHome />} />
                        <Route path="create" element={<CreateEvent />} />
                        <Route path="events" element={<OrganizerEvents />} />
                        <Route path="bookings" element={<OrganizerBookings />} />
                        <Route path="revenue" element={<OrganizerRevenue />} />
                    </Routes>
                </div>
            </div>
        </div>
    );
};

export default OrganizerDashboard;
