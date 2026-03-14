import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Calendar, MapPin, Clock, Users, Tag, Ticket as TicketIcon } from 'lucide-react';

import api from '../utils/api';

const EventDetails = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();
    const [event, setEvent] = useState(null);
    const [loading, setLoading] = useState(true);
    const mapQuery = encodeURIComponent(`${event?.venue || ''} ${event?.venueAddress || ''}`.trim());

    useEffect(() => {
        const fetchEvent = async () => {
            try {
                const res = await api.get(`/events/${id}`);
                setEvent(res.data.data);
            } catch (err) {
                console.error("Failed to load event details", err);
            } finally {
                setLoading(false);
            }
        };
        fetchEvent();
    }, [id]);

    const handleSelectSeats = () => {
        if (!user) {
            navigate('/login');
        } else {
            navigate(`/event/${id}/seats`);
        }
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center h-[calc(100vh-64px)]">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-600"></div>
            </div>
        );
    }

    if (!event) return <div className="text-center mt-20">Event not found.</div>;

    return (
        <div className="bg-gray-50 min-h-screen pb-16">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div className="flex flex-col lg:flex-row gap-8">

                    {/* Left Section */}
                    <div className="lg:w-2/3 space-y-6">
                        <div className="bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100">
                            <div className="relative h-80 sm:h-96 w-full">
                                <img src={event.bannerImage || 'https://images.unsplash.com/photo-1540039155732-6a71064cb634?ixlib=rb-1.2.1&auto=format&fit=crop&w=1200&q=80'} alt={event.title} className="w-full h-full object-cover" />
                                <div className="absolute top-4 left-4 bg-white/90 backdrop-blur-sm px-4 py-2 rounded-full text-sm font-bold text-indigo-600 shadow-lg flex items-center gap-2">
                                    <Tag className="w-4 h-4" /> {event.category}
                                </div>
                            </div>
                            <div className="p-8">
                                <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 mb-4">{event.title}</h1>
                                <div className="prose max-w-none text-gray-600">
                                    <h3 className="text-xl font-semibold text-gray-800 mb-2">About this event</h3>
                                    <p className="leading-relaxed">{event.description}</p>
                                </div>
                            </div>
                        </div>

                        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                            <h3 className="text-xl font-semibold text-gray-800 mb-4 flex items-center gap-2">
                                <MapPin className="text-red-500" /> Location
                            </h3>
                            <p className="text-gray-600 mb-1">{event.venue}</p>
                            {event.venueAddress && <p className="text-sm text-gray-500 mb-4">{event.venueAddress}</p>}
                            <iframe
                                title="Event location map"
                                className="h-64 w-full rounded-xl border border-gray-200"
                                loading="lazy"
                                referrerPolicy="no-referrer-when-downgrade"
                                src={`https://www.google.com/maps?q=${mapQuery}&output=embed`}
                            />
                        </div>
                    </div>

                    {/* Right Section */}
                    <div className="lg:w-1/3">
                        <div className="bg-white rounded-2xl p-6 shadow-xl border border-gray-100 sticky top-24">
                            <h3 className="text-2xl font-bold text-gray-900 mb-6 border-b pb-4">Event Details</h3>

                            <div className="space-y-5">
                                <div className="flex items-start">
                                    <div className="bg-indigo-50 p-3 rounded-full mr-4 text-indigo-600">
                                        <Calendar className="w-6 h-6" />
                                    </div>
                                    <div>
                                        <h4 className="text-sm font-medium text-gray-500">Date</h4>
                                        <p className="text-lg font-semibold text-gray-900">{new Date(event.date).toLocaleDateString()}</p>
                                    </div>
                                </div>

                                <div className="flex items-start">
                                    <div className="bg-indigo-50 p-3 rounded-full mr-4 text-indigo-600">
                                        <Clock className="w-6 h-6" />
                                    </div>
                                    <div>
                                        <h4 className="text-sm font-medium text-gray-500">Time</h4>
                                        <p className="text-lg font-semibold text-gray-900">{event.time}</p>
                                    </div>
                                </div>

                                <div className="flex items-start">
                                    <div className="bg-green-50 p-3 rounded-full mr-4 text-green-600">
                                        <Users className="w-6 h-6" />
                                    </div>
                                    <div>
                                        <h4 className="text-sm font-medium text-gray-500">Availability</h4>
                                        <p className="text-lg font-semibold text-gray-900">{event.availableSeats} <span className="text-sm font-normal text-gray-500">/ {event.totalSeats} seats</span></p>
                                    </div>
                                </div>
                            </div>

                            <div className="mt-8 pt-6 border-t border-gray-100">
                                <div className="flex justify-between items-center mb-6">
                                    <span className="text-gray-500 font-medium">Ticket Price</span>
                                    <span className="text-3xl font-black text-indigo-700">${event.ticketPrice}</span>
                                </div>

                                <button
                                    onClick={handleSelectSeats}
                                    disabled={event.availableSeats === 0}
                                    className={`w-full py-4 rounded-xl flex items-center justify-center text-lg font-bold shadow-md transition-all ${event.availableSeats > 0
                                        ? 'bg-indigo-600 hover:bg-indigo-700 text-white hover:shadow-lg transform hover:-translate-y-1'
                                        : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                                        }`}
                                >
                                    <TicketIcon className="w-6 h-6 mr-2" />
                                    {event.availableSeats > 0 ? 'Select Seats' : 'Sold Out'}
                                </button>
                            </div>
                        </div>
                    </div>

                </div>
            </div>
        </div>
    );
};

export default EventDetails;
