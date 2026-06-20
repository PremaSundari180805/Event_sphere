
# EventSphere

EventSphere is a full-stack event booking platform built for secure, role-based event management and ticket booking. It supports `Customer`, `Organizer`, and `Admin` roles, includes seat-level booking, Stripe-based payments, and an approval workflow for publishing events.

## Features

- Role-based authentication and authorization using JWT
- Organizer event creation with required verification document upload
- Admin approval and rejection workflow for event publishing
- Public listing of approved events only
- Seat-wise booking system with temporary seat locking
- Concurrent booking protection to prevent double booking
- Stripe payment integration with booking confirmation after successful payment
- Customer dashboard for bookings, payment history, and profile management
- Organizer dashboard for events, bookings, and revenue tracking
- Admin dashboard for approvals, users, transactions, and analytics

## Tech Stack

- Frontend: React.js, Tailwind CSS, React Router
- Backend: Node.js, Express.js
- Database: MySQL
- ORM: Sequelize
- Authentication: JWT
- Payments: Stripe

## User Roles

### Customer
- Browse approved events
- Select and lock seats
- Make payments
- View bookings and payment history
- Download tickets

### Organizer
- Create events
- Upload verification documents
- Track event bookings
- View revenue and organizer-specific transactions

### Admin
- Approve or reject organizer event requests
- Manage users
- View platform transactions
- Monitor analytics and pending approvals

## Booking Workflow

1. Organizer creates an event with required documents.
2. Event is stored with `pending` status.
3. Admin reviews and approves or rejects the event.
4. Approved events become visible to customers.
5. Customer selects seats.
6. Selected seats are temporarily locked for a limited time.
7. Customer completes payment through Stripe.
8. On successful payment:
   - booking becomes confirmed
   - seats become permanently booked
   - transaction is stored
9. If payment fails or is cancelled:
   - booking is cancelled
   - locked seats are released

## Seat Locking Logic

To prevent double booking, each seat is stored individually and managed with:
- `isBooked`
- `isLocked`
- `lockedBy`
- `lockExpiration`

When a customer selects seats, the system locks them temporarily. If another user tries to book the same seats during that time, the request is rejected.

## Database Design

Main tables:
- `users`
- `events`
- `seats`
- `bookings`
- `transactions`
- `categories`

Key relationships:
- One organizer can create many events
- One event has many seats
- One event has many bookings
- One user can make many bookings
- One booking maps to one transaction

## Setup

### Backend
1. Go to the backend folder
2. Install dependencies: npm install
3. Configure .env using .env.example
4. Create the MySQL database
Start the backend:
npm run dev

Frontend
Go to the frontend folder
Install dependencies:
npm install
Configure frontend environment variables
Start the frontend:
npm run dev
Environment Variables
Backend requires values such as:
DB_HOST
DB_PORT
DB_NAME
DB_USER
DB_PASSWORD
JWT_SECRET
STRIPE_PUBLISHABLE_KEY
STRIPE_SECRET_KEY
