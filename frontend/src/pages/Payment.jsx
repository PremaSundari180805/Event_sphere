import React, { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useToast } from '../context/ToastContext';
import api from '../utils/api';
import { ShieldCheck, Loader2 } from 'lucide-react';

const Payment = () => {
    const location = useLocation();
    const { notifyError } = useToast();
    const [loading, setLoading] = useState(false);

    const {
        selectedSeats = [],
        price = 0,
        eventId,
        eventName = 'this event',
        bookingId: existingBookingId,
        totalAmount: stateTotalAmount
    } = location.state || {};
    const totalAmount = typeof stateTotalAmount === 'number'
        ? stateTotalAmount
        : selectedSeats.length * price;

    const handlePayment = async () => {
        if (!eventId || selectedSeats.length === 0) {
            notifyError('No selected seats found. Please go back and select seats again.');
            return;
        }

        setLoading(true);
        try {
            let bookingId = existingBookingId;
            if (!bookingId) {
                const bookingRes = await api.post('/bookings', {
                    eventId,
                    seatNumbers: selectedSeats
                });
                bookingId = bookingRes.data.data._id;
            }

            const orderRes = await api.post('/payment/create-order', {
                amount: totalAmount,
                bookingId
            });

            const orderData = orderRes.data.data;
            if (!orderData?.checkoutUrl) {
                throw new Error('Invalid payment response from server');
            }

            window.location.assign(orderData.checkoutUrl);
        } catch (error) {
            setLoading(false);
            console.error('Payment Error:', error.response?.data?.error || error.message);
            notifyError(error.response?.data?.error || error.message || 'Payment failed, please try again.');
        }
    };

    return (
        <div className="min-h-[calc(100vh-64px)] bg-gray-50 py-12 px-4 sm:px-6 lg:px-8 flex justify-center">
            <div className="max-w-3xl w-full">
                <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-6 md:p-8">
                    <h3 className="text-2xl font-bold text-gray-900 mb-6 border-b pb-4">Order Summary</h3>

                    <div className="space-y-4 mb-8">
                        <div>
                            <h4 className="font-bold text-gray-800 text-lg">{eventName}</h4>
                            <p className="text-sm text-gray-500 mt-1">Complete payment securely with Stripe</p>
                        </div>

                        <div className="bg-indigo-50 rounded-xl p-4 mt-4 border border-indigo-100">
                            <div className="flex justify-between mb-2">
                                <span className="text-gray-600 font-medium">Selected Seats</span>
                                <span className="text-indigo-700 font-bold">{selectedSeats.join(', ')}</span>
                            </div>
                            <div className="flex justify-between border-t border-indigo-200 pt-2 mt-2">
                                <span className="text-gray-600 font-medium">Price per ticket</span>
                                <span className="text-gray-800 font-bold">INR {price}</span>
                            </div>
                            <div className="flex justify-between border-t border-indigo-200 pt-2 mt-2">
                                <span className="text-gray-600 font-medium">Quantity</span>
                                <span className="text-gray-800 font-bold">x {selectedSeats.length}</span>
                            </div>
                            <div className="flex justify-between border-t border-indigo-200 pt-2 mt-2">
                                <span className="text-gray-600 font-medium">Tax & Fees</span>
                                <span className="text-gray-800 font-bold">INR 0.00</span>
                            </div>
                        </div>

                        <div className="flex justify-between items-center py-4 border-t border-gray-200 mt-4">
                            <span className="text-gray-900 font-bold text-lg">Total Amount</span>
                            <span className="text-4xl font-black text-indigo-700">INR {totalAmount}</span>
                        </div>
                    </div>

                    <button
                        onClick={handlePayment}
                        disabled={loading}
                        className={`w-full py-4 rounded-xl text-lg font-bold shadow-lg transition-all flex items-center justify-center ${loading
                            ? 'bg-indigo-400 cursor-not-allowed text-white'
                            : 'bg-indigo-600 hover:bg-indigo-700 hover:shadow-xl text-white'
                            }`}
                    >
                        {loading ? (
                            <>
                                <Loader2 className="w-6 h-6 mr-2 animate-spin" />
                                Processing Payment...
                            </>
                        ) : (
                            <>
                                <ShieldCheck className="w-6 h-6 mr-2" />
                                Pay with Stripe
                            </>
                        )}
                    </button>
                    <p className="text-center text-xs text-gray-400 mt-4 flex items-center justify-center gap-1">
                        <ShieldCheck className="w-4 h-4" /> Secure payment powered by Stripe
                    </p>
                    <p className="text-center text-xs text-gray-400 mt-1">
                        You will be redirected to Stripe hosted checkout.
                    </p>
                </div>
            </div>
        </div>
    );
};

export default Payment;
