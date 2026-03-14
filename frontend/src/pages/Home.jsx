import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { MapPin, Calendar, Music, Monitor, Briefcase, Trophy } from 'lucide-react';

import api from '../utils/api';

const categories = [
    { label: 'All', value: 'all', icon: null },
    { label: 'Music', value: 'music', icon: <Music className="w-5 h-5 mr-2" /> },
    { label: 'Tech', value: 'tech', icon: <Monitor className="w-5 h-5 mr-2" /> },
    { label: 'Workshop', value: 'workshop', icon: <Briefcase className="w-5 h-5 mr-2" /> },
    { label: 'Sports', value: 'sports', icon: <Trophy className="w-5 h-5 mr-2" /> },
];

const Home = () => {
    const [searchParams] = useSearchParams();
    const [selectedCategory, setSelectedCategory] = useState('all');
    const [events, setEvents] = useState([]);
    const query = (searchParams.get('q') || '').trim().toLowerCase();
    const categoryQuery = (searchParams.get('category') || '').trim().toLowerCase();

    useEffect(() => {
        if (categories.some((category) => category.value === categoryQuery)) {
            setSelectedCategory(categoryQuery);
        }
    }, [categoryQuery]);

    useEffect(() => {
        const fetchEvents = async () => {
            try {
                // Determine API endpoint based on category
                const endpoint = selectedCategory === 'all'
                    ? '/events'
                    : `/events?category=${selectedCategory}`;

                const res = await api.get(endpoint);
                setEvents(res.data.data);
            } catch (err) {
                console.error("Error fetching events:", err);
            }
        };

        fetchEvents();
    }, [selectedCategory]);

    const filteredEvents = events.filter((event) => {
        if (!query) return true;
        const haystack = `${event.title} ${event.description} ${event.venue} ${event.category}`.toLowerCase();
        return haystack.includes(query);
    });

    return (
        <div className="bg-gray-50 min-h-screen pb-12">
            {/* Hero Section */}
            <div className="relative bg-indigo-900 overflow-hidden">
                <div className="absolute inset-0">
                    <img
                        src="https://images.unsplash.com/photo-1492684223066-81342ee5ff30?ixlib=rb-1.2.1&auto=format&fit=crop&w=1920&q=80"
                        alt="Hero Background"
                        className="w-full h-full object-cover opacity-30"
                    />
                </div>
                <div className="relative max-w-7xl mx-auto py-24 px-4 sm:py-32 sm:px-6 lg:px-8 text-center text-white">
                    <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl drop-shadow-lg">
                        Experience the <span className="text-indigo-400">Best Events</span> Around You
                    </h1>
                    <p className="mt-6 max-w-2xl mx-auto text-xl text-indigo-100">
                        Discover, book, and enjoy music festivals, tech summits, workshops, and sports matches with EventSphere.
                    </p>
                    <div className="mt-10 flex justify-center gap-4">
                        <a
                            href="#explore-events"
                            className="inline-flex bg-white text-indigo-600 hover:bg-gray-100 px-8 py-3 outline-none border-transparent rounded-full shadow-lg text-lg font-semibold transition-transform transform hover:-translate-y-1"
                        >
                            Explore Events
                        </a>
                    </div>
                </div>
            </div>

            {/* Categories Filter */}
            <div id="explore-events" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12">
                <div className="flex flex-wrap justify-center gap-4 mb-10">
                    {categories.map((cat) => (
                        <button
                            key={cat.value}
                            onClick={() => setSelectedCategory(cat.value)}
                            className={`flex items-center px-6 py-3 rounded-full font-medium transition-all shadow-sm ${selectedCategory === cat.value
                                ? 'bg-indigo-600 text-white shadow-indigo-200'
                                : 'bg-white text-gray-700 hover:bg-indigo-50 hover:text-indigo-600'
                                }`}
                        >
                            {cat.icon}
                            {cat.label}
                        </button>
                    ))}
                </div>

                {/* Event Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
                    {filteredEvents.map((event) => (
                        <div key={event._id} className="bg-white rounded-2xl shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden group transform hover:-translate-y-2 border border-gray-100 flex flex-col h-full">
                            <div className="relative overflow-hidden h-48">
                                <img
                                    src={event.bannerImage || 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80'}
                                    alt={event.title}
                                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                                />
                                <div className="absolute top-4 right-4 bg-white/90 backdrop-blur-sm px-3 py-1 rounded-full text-xs font-bold text-indigo-600 uppercase tracking-widest shadow-sm">
                                    {event.category}
                                </div>
                            </div>

                            <div className="p-6 flex flex-col flex-grow">
                                <h3 className="text-xl font-bold text-gray-900 mb-2 truncate group-hover:text-indigo-600 transition-colors">
                                    {event.title}
                                </h3>

                                <div className="mt-auto space-y-3 mb-6">
                                    <div className="flex items-center text-gray-600 text-sm">
                                        <Calendar className="w-4 h-4 mr-2 text-indigo-500" />
                                        {new Date(event.date).toLocaleDateString()}
                                    </div>
                                    <div className="flex items-center text-gray-600 text-sm">
                                        <MapPin className="w-4 h-4 mr-2 text-red-500" />
                                        <span className="truncate">{event.venue}</span>
                                    </div>
                                </div>

                                <div className="border-t border-gray-100 pt-4 mt-2 flex items-center justify-between">
                                    <div>
                                        <p className="text-xs text-gray-500 font-medium uppercase tracking-wider mb-1">Starting from</p>
                                        <div className="text-xl font-black text-indigo-700">${event.ticketPrice}</div>
                                    </div>
                                    <Link
                                        to={`/event/${event._id}`}
                                        className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-semibold rounded-lg text-white bg-indigo-600 hover:bg-indigo-700 shadow-sm hover:shadow transition-all focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                                    >
                                        Details
                                    </Link>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                {filteredEvents.length === 0 && (
                    <div className="text-center py-20 text-gray-500">
                        <h3 className="text-xl font-medium mb-2">No events found in this category</h3>
                        <p>Try selecting a different category or check back later.</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Home;
