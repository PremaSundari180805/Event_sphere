import React, { useMemo, useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../utils/api';
import { useToast } from '../context/ToastContext';
import { Ticket, ArrowRight } from 'lucide-react';

const parseSeat = (seatNumber) => {
    const match = /^([A-Z]+)(\d+)$/.exec(seatNumber);
    if (!match) {
        return { row: '#', col: Number.MAX_SAFE_INTEGER };
    }
    return { row: match[1], col: Number(match[2]) };
};

const SeatSelection = () => {
    const { id: eventId } = useParams();
    const navigate = useNavigate();
    const { notifyError } = useToast();
    const [seats, setSeats] = useState([]);
    const [selectedSeats, setSelectedSeats] = useState([]);
    const [eventDetails, setEventDetails] = useState(null);
    const [price, setPrice] = useState(0);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [eventRes, seatsRes] = await Promise.all([
                    api.get(`/events/${eventId}`),
                    api.get(`/events/${eventId}/seats`)
                ]);
                setEventDetails(eventRes.data.data);
                setPrice(eventRes.data.data.ticketPrice || 0);
                setSeats(seatsRes.data.data || []);
            } catch (error) {
                console.error('Error loading seat map:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [eventId]);

    const seatsByRow = useMemo(() => {
        const grouped = {};
        seats.forEach((seat) => {
            const parsed = parseSeat(seat.seatNumber);
            if (!grouped[parsed.row]) grouped[parsed.row] = [];
            grouped[parsed.row].push({ ...seat, col: parsed.col });
        });
        return Object.fromEntries(
            Object.entries(grouped)
                .sort(([a], [b]) => a.localeCompare(b))
                .map(([row, rowSeats]) => [row, rowSeats.sort((s1, s2) => s1.col - s2.col)])
        );
    }, [seats]);

    if (loading) return <div className="p-8 text-center">Loading seats...</div>;

    const toggleSeat = (seatNumber) => {
        const seat = seats.find((s) => s.seatNumber === seatNumber);
        if (!seat || seat.status !== 'available') return;

        if (selectedSeats.includes(seatNumber)) {
            setSelectedSeats(selectedSeats.filter((id) => id !== seatNumber));
        } else {
            setSelectedSeats([...selectedSeats, seatNumber]);
        }
    };

    const handleProceed = async () => {
        if (selectedSeats.length === 0) return;

        setSubmitting(true);
        try {
            await api.post('/bookings/lock-seats', {
                eventId,
                seatNumbers: selectedSeats
            });

            navigate(`/event/${eventId}/payment`, {
                state: {
                    selectedSeats,
                    price,
                    eventId,
                    eventName: eventDetails?.title || 'this event'
                }
            });
        } catch (error) {
            notifyError(error.response?.data?.error || 'Unable to lock seats. Please reselect.');
            try {
                const seatsRes = await api.get(`/events/${eventId}/seats`);
                setSeats(seatsRes.data.data || []);
                setSelectedSeats([]);
            } catch {
                // Ignore refresh failure
            }
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="bg-gray-50 min-h-[calc(100vh-64px)] py-10">
            <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
                <h1 className="text-3xl font-extrabold text-gray-900 mb-8 text-center">Select Your Seats</h1>

                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 flex flex-col items-center">
                    <div className="w-full max-w-3xl mb-12 relative">
                        <div className="h-20 bg-indigo-100 border-2 border-indigo-200 rounded-b-[100px] flex items-center justify-center shadow-inner">
                            <span className="text-2xl font-black text-indigo-800 tracking-widest uppercase opacity-80">Stage</span>
                        </div>
                        <div className="text-center mt-6 text-sm text-gray-400 font-medium">Screen / Stage Direction</div>
                    </div>

                    <div className="mb-12 overflow-x-auto w-full max-w-3xl pb-4">
                        <div className="min-w-max flex flex-col gap-4">
                            {Object.keys(seatsByRow).map((row) => (
                                <div key={row} className="flex items-center gap-4 justify-center">
                                    <span className="w-8 text-center font-bold text-gray-400">{row}</span>
                                    <div className="flex gap-3 flex-wrap max-w-[780px]">
                                        {seatsByRow[row].map((seat) => {
                                            const isSelected = selectedSeats.includes(seat.seatNumber);

                                            let bgColor = 'bg-green-100 border-green-300 text-green-700 hover:bg-green-200';
                                            if (seat.status === 'booked') bgColor = 'bg-red-100 border-red-300 text-red-500 cursor-not-allowed opacity-60';
                                            if (seat.status === 'locked') bgColor = 'bg-gray-200 border-gray-300 text-gray-500 cursor-not-allowed opacity-60';
                                            if (isSelected) bgColor = 'bg-yellow-400 border-yellow-500 text-yellow-900 shadow-md transform -translate-y-1';

                                            return (
                                                <button
                                                    key={seat.seatNumber}
                                                    onClick={() => toggleSeat(seat.seatNumber)}
                                                    disabled={seat.status !== 'available' || submitting}
                                                    className={`w-10 h-10 rounded-t-xl rounded-b-md border-b-4 flex items-center justify-center font-medium text-xs transition-all duration-200 ${bgColor}`}
                                                    title={`Seat ${seat.seatNumber}`}
                                                >
                                                    {seat.seatNumber}
                                                </button>
                                            );
                                        })}
                                    </div>
                                    <span className="w-8 text-center font-bold text-gray-400">{row}</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="flex flex-wrap justify-center gap-6 mb-12 border-t border-b border-gray-100 py-6 w-full">
                        <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded border bg-green-100 border-green-300"></div>
                            <span className="text-sm font-medium text-gray-600">Available</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded border bg-red-100 border-red-300 opacity-60"></div>
                            <span className="text-sm font-medium text-gray-600">Booked</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded border bg-yellow-400 border-yellow-500 shadow-sm"></div>
                            <span className="text-sm font-medium text-gray-600">Selected</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded border bg-gray-200 border-gray-300 opacity-60"></div>
                            <span className="text-sm font-medium text-gray-600">Locked</span>
                        </div>
                    </div>

                    <div className="w-full bg-gray-50 rounded-xl p-6 border border-gray-200 flex flex-col md:flex-row justify-between items-center gap-6">
                        <div className="flex-1">
                            <h3 className="text-lg font-bold text-gray-800 mb-2 flex items-center gap-2">
                                <Ticket className="text-indigo-600" /> Selected Seats
                            </h3>
                            {selectedSeats.length > 0 ? (
                                <div className="flex flex-wrap gap-2">
                                    {selectedSeats.map((id) => (
                                        <span key={id} className="bg-indigo-100 text-indigo-800 text-xs px-3 py-1 rounded-full font-bold shadow-sm">
                                            {id}
                                        </span>
                                    ))}
                                </div>
                            ) : (
                                <p className="text-sm text-gray-500 italic">No seats selected yet.</p>
                            )}
                        </div>

                        <div className="text-center md:text-right border-l md:border-l-2 border-gray-200 md:pl-8 flex-1 w-full flex flex-col items-center md:items-end">
                            <div className="mb-4 w-full flex justify-between md:justify-end md:gap-8 items-end">
                                <span className="text-gray-500 font-medium">Total Amount:</span>
                                <span className="text-3xl font-black text-indigo-700">${selectedSeats.length * price}</span>
                            </div>

                            <button
                                onClick={handleProceed}
                                disabled={selectedSeats.length === 0 || submitting}
                                className={`w-full md:w-auto px-8 py-4 rounded-xl font-bold flex items-center justify-center transition-all ${selectedSeats.length > 0 && !submitting
                                    ? 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg transform hover:-translate-y-1'
                                    : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                                    }`}
                            >
                                {submitting ? 'Locking seats...' : <>Proceed to Payment <ArrowRight className="w-5 h-5 ml-2" /></>}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default SeatSelection;
