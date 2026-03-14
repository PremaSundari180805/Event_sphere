const formatDate = (value) => {
    if (!value) return 'N/A';
    const dt = new Date(value);
    if (Number.isNaN(dt.getTime())) return String(value);
    return dt.toLocaleString();
};

export const downloadTicket = ({
    bookingId,
    eventName,
    eventDate,
    eventVenue,
    seats,
    amount,
    qrCode
}) => {
    const lines = [
        'EventSphere Ticket',
        '-----------------',
        `Booking ID: ${bookingId || 'N/A'}`,
        `Event: ${eventName || 'N/A'}`,
        `Date: ${formatDate(eventDate)}`,
        `Venue: ${eventVenue || 'N/A'}`,
        `Seats: ${(seats || []).join(', ') || 'N/A'}`,
        `Amount Paid: INR ${amount ?? 'N/A'}`,
        `QR Code Ref: ${qrCode || 'N/A'}`,
        '',
        'Please carry a valid ID proof.'
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ticket-${bookingId || 'eventsphere'}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
};
