**Project Idea**
Your project is an **event booking platform** with 3 roles:

- `Customer` can browse events, select seats, pay, download tickets, and see booking/payment history.
- `Organizer` can create events, upload verification documents, track bookings, and see revenue only for their own events.
- `Admin` reviews organizer event requests, approves/rejects them, manages users, and sees platform analytics.

A good interview line:

> “This project solves the problem of secure event publishing and seat-based ticket booking by introducing role-based workflows, seat locking, payment confirmation, and admin approval before an event goes live.”

**Core Idea**
The main idea is not just “book an event.”  
The important part is **controlled event publishing + safe concurrent seat booking + role-based payment visibility**.

You can explain it like this:

- Organizers cannot directly publish events to the public.
- They must submit event details plus proof documents.
- Admin validates and approves the event.
- Only approved events become visible for booking.
- Customers select seats and the system temporarily locks them.
- Payment is done through Stripe.
- Only after successful payment, seats are permanently booked and revenue becomes visible in the correct dashboards.

**How The System Works**
The backend is an Express API with JWT auth and role-based authorization in [authMiddleware.js](/d:/3rd%20year/resumeproject/event_mysql/EventSphere-main/backend/middleware/authMiddleware.js).  
Main business logic is in:
[eventController.js](/d:/3rd%20year/resumeproject/event_mysql/EventSphere-main/backend/controllers/eventController.js)
[bookingController.js](/d:/3rd%20year/resumeproject/event_mysql/EventSphere-main/backend/controllers/bookingController.js)
[paymentController.js](/d:/3rd%20year/resumeproject/event_mysql/EventSphere-main/backend/controllers/paymentController.js)
[adminController.js](/d:/3rd%20year/resumeproject/event_mysql/EventSphere-main/backend/controllers/adminController.js)
[dashboardController.js](/d:/3rd%20year/resumeproject/event_mysql/EventSphere-main/backend/controllers/dashboardController.js)

**Role Flow**
`Organizer flow`
- Organizer creates event from the organizer dashboard.
- They upload required documents like organizer ID, organization proof, venue proof, permit, bank KYC.
- Event is stored with `status = pending`.
- Admin reviews it.
- Admin approves or rejects.
- Only approved events are shown publicly.

`Customer flow`
- Customer browses approved events.
- Customer selects seats.
- Seats are temporarily locked.
- Customer creates a pending booking.
- Payment session is created with Stripe.
- On success callback/webhook, booking becomes confirmed and seats become permanently booked.
- Customer can later download ticket and see payment history.

`Admin flow`
- Admin sees pending events.
- Admin checks documents.
- Admin approves/rejects.
- Admin can also see users, transactions, analytics.

**How Organizer Sends Request To Admin**
This is a very important interview point.

When organizer submits an event:
- request goes to `POST /api/events`
- backend saves event with `status: 'pending'`
- required documents are stored in the `documents` field
- admin later fetches all events using `/api/admin/events`
- admin approves using `/api/admin/events/:id/approve`
- or rejects using `/api/admin/events/:id/reject`

So the “request to admin” is not a separate notification table.  
It is handled by storing the event in `pending` state, and admin dashboard shows all pending records.

You can say:

> “I implemented organizer-to-admin approval as a workflow state. When an organizer creates an event, it is not public immediately. It stays in pending status until admin verifies the uploaded documents and changes its status to approved.”

**Seating Management**
This is one of the best parts of your project.

In [eventController.js](/d:/3rd%20year/resumeproject/event_mysql/EventSphere-main/backend/controllers/eventController.js), when an event is created:
- total seats are taken from organizer input
- seat labels are auto-generated like `A1, A2, A3...`
- these are inserted into the `seats` table

So each seat is stored as an individual row.

Seat data is managed in [Seat.js](/d:/3rd%20year/resumeproject/event_mysql/EventSphere-main/backend/models/Seat.js).

Each seat stores:
- `eventId`
- `seatNumber`
- `isBooked`
- `isLocked`
- `lockedBy`
- `lockExpiration`

This is better than only storing seat count because:
- you can visually show seat map
- you can lock exact seats
- you can prevent duplicate booking of same seat

**If Two People Book At The Same Time**
This is the concurrency answer you should definitely say in interview.

Your project handles simultaneous booking using a **seat lock mechanism**.

Flow:
- user selects seats
- request goes to `/api/bookings/lock-seats`
- backend checks if seats are already booked or locked by another user
- if free, those seats are marked:
  - `isLocked = true`
  - `lockedBy = currentUserId`
  - `lockExpiration = now + 10 minutes`

So if User A locks seat `A5`, User B cannot book `A5` during that lock period.

Also:
- expired locks are cleared automatically before checking seats
- booking creation only succeeds if the same user still owns the seat lock
- final payment confirmation updates booking to confirmed and marks seats as permanently booked

Good interview answer:

> “To handle concurrent seat booking, I used row-level seat records with temporary locking. When a customer selects seats, the system locks those specific seats for 10 minutes. Another customer trying to book the same seats receives a conflict response. Only after successful payment are those seats marked as booked.”

**How Payment Works**
Payment flow is in [paymentController.js](/d:/3rd%20year/resumeproject/event_mysql/EventSphere-main/backend/controllers/paymentController.js).

Flow:
- customer first creates a pending booking
- then frontend calls `/api/payment/create-order`
- backend creates Stripe Checkout Session
- booking gets an `orderId`
- transaction row is created with `paymentStatus = created`
- Stripe redirects/callback/webhook is processed
- if payment succeeds:
  - booking becomes `confirmed`
  - `paymentId` stored
  - QR code value generated
  - event `availableSeats` is reduced
  - seat rows are marked booked
  - transaction becomes `success`
- if payment fails/cancels:
  - booking becomes cancelled
  - seat locks are released
  - transaction becomes failed

You can say:

> “I separated booking creation from payment confirmation. First I create a pending booking and lock seats. Then payment is processed. Only after successful payment do I confirm the booking and permanently reduce seat availability.”

**Payment History For Correct Organizer**
This is in [dashboardController.js](/d:/3rd%20year/resumeproject/event_mysql/EventSphere-main/backend/controllers/dashboardController.js).

Logic:
- fetch all events where `organizerId = current logged-in organizer`
- collect those event IDs
- fetch only transactions where `eventId` is in that organizer’s event list
- also filter `paymentStatus = success`
- join with event, booking, and user info

So organizer sees only their own revenue, not all platform revenue.

Good interview line:

> “Organizer revenue is not calculated globally. I first fetch the organizer’s event IDs, then filter transactions only for those event IDs. That ensures payment history is role-safe and organizer-specific.”

**Dashboard Logic**
`Customer dashboard`
- total tickets from customer’s bookings
- recent activity from confirmed bookings
- personal payment history from their successful transactions

`Organizer dashboard`
- total events created by that organizer
- tickets sold from confirmed bookings of organizer’s events
- total revenue from those bookings
- organizer transactions list from successful payments related to organizer’s events

`Admin dashboard`
- total users
- total events
- total platform revenue
- pending approvals
- analytics like monthly revenue, event-status breakdown, user-role breakdown

Frontend dashboards are in:
[OrganizerDashboard.jsx](/d:/3rd%20year/resumeproject/event_mysql/EventSphere-main/frontend/src/dashboards/OrganizerDashboard.jsx)
[CustomerDashboard.jsx](/d:/3rd%20year/resumeproject/event_mysql/EventSphere-main/frontend/src/dashboards/CustomerDashboard.jsx)
[AdminDashboard.jsx](/d:/3rd%20year/resumeproject/event_mysql/EventSphere-main/frontend/src/dashboards/AdminDashboard.jsx)

**Map Feature**
From the code, I do **not** see a real Google Maps or map integration.

You store venue/location as text:
- `venue`
- `venueAddress`

So in interview, do not claim full map integration unless you actually added it elsewhere.

Safe answer:

> “Currently I store venue details as structured text. I did not integrate a live map API yet, but the schema supports adding map coordinates or Google Maps integration later.”

That is much better than guessing.

**Database Tables**
Main tables from your Sequelize models in [models/index.js](/d:/3rd%20year/resumeproject/event_mysql/EventSphere-main/backend/models/index.js):

`users`
- id
- name
- email
- password
- role
- phone
- profileImage
- isBlocked

`events`
- id
- title
- description
- category
- bannerImage
- venue
- venueAddress
- date
- time
- totalSeats
- availableSeats
- ticketPrice
- organizerId
- status
- documents

`seats`
- id
- eventId
- seatNumber
- isBooked
- isLocked
- lockedBy
- lockExpiration

`bookings`
- id
- userId
- eventId
- seatNumbers
- totalAmount
- paymentId
- orderId
- bookingStatus
- qrCode
- isUsed

`transactions`
- id
- userId
- eventId
- bookingId
- orderId
- paymentId
- signature
- amount
- paymentStatus
- paymentMethod

`categories`
- exists as a table, but in the current flow event category is mainly stored directly as a string in `events`

**Joins / Relationships**
Important joins:

- `events.organizerId -> users.id`
- `seats.eventId -> events.id`
- `seats.lockedBy -> users.id`
- `bookings.userId -> users.id`
- `bookings.eventId -> events.id`
- `transactions.userId -> users.id`
- `transactions.eventId -> events.id`
- `transactions.bookingId -> bookings.id`

So in SQL terms:

- one organizer can create many events
- one event has many seats
- one event has many bookings
- one user can make many bookings
- one booking has one transaction
- one organizer can see many transactions through their events

**How To Explain Table Join In Interview**
Say this:

> “I modeled the system relationally. Users, events, bookings, seats, and transactions are separate tables. Events are linked to organizers through organizerId. Bookings connect customers and events. Transactions connect payment records to booking and event. Seats are stored separately per event so I can lock and book individual seats safely.”

**Short Interview Pitch**
If they ask “Explain your project”, you can say:

> “My project is EventSphere, a multi-role event booking platform built with React, Node.js, Express, MySQL, and Sequelize. It has three roles: customer, organizer, and admin. Organizers create events and upload verification documents, but those events stay pending until admin approval. Customers can book approved events using a seat-based booking system. I implemented seat locking to handle simultaneous bookings, so if two users try to book the same seat, only the first lock succeeds. Payment is integrated with Stripe, and a booking becomes confirmed only after payment success. I also built dashboards for each role, including organizer-specific transaction history and admin analytics.”  

**Important Honest Notes**
If interviewer asks tough questions, answer honestly:

- Map: not fully integrated, only venue text is stored
- Category table exists, but current event flow mostly uses string category
- `seatNumbers` and `documents` are stored as JSON for simpler implementation after MySQL migration
- concurrency is handled mainly through seat locking and payment confirmation flow

If you want, I can next prepare:
1. a **2-minute interview answer**
2. a **deep technical answer**
3. a **HR-style simple answer**
4. likely **interview questions with answers** for this project