const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const connectDB = require('./db');
const User = require('./models/User');
const Event = require('./models/Event');
const Booking = require('./models/Booking');
const Comment = require('./models/Comment');
const { makeBookingCode } = require('./helpers/codes');
const { makeQrDataUrl } = require('./helpers/qr');

async function seed() {
  await connectDB();

  await User.deleteMany({});
  await Event.deleteMany({});
  await Booking.deleteMany({});
  await Comment.deleteMany({});

  const passwordHash = await bcrypt.hash('password123', 10);

  const alex = await User.create({
    name: 'Alex Morgan',
    email: 'alex@example.com',
    passwordHash: passwordHash,
    role: 'organizer'
  });

  const sam = await User.create({
    name: 'Sam Taylor',
    email: 'sam@example.com',
    passwordHash: passwordHash,
    role: 'attendee'
  });

  const priya = await User.create({
    name: 'Priya Shah',
    email: 'priya@example.com',
    passwordHash: passwordHash,
    role: 'attendee'
  });

  const eventData = [
    {
      title: 'Spring Music Festival',
      description: 'Live music and food stalls in the park.',
      category: 'Music',
      startsAt: '2027-06-12T18:00:00',
      venue: 'Central Park',
      imageUrl: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRVwv4jbX6YYvyh5nvDUdzzn0eNj7CCEWqZ2pnuKpsRmO6Rte56VBoM9qNc&s=10',
      status: 'Active',
      tickets: [
        { name: 'General', price: 25, quantity: 40, sold: 3 },
        { name: 'VIP', price: 75, quantity: 10, sold: 0 }
      ]
    },
    {
      title: 'Intro to React Workshop',
      description: 'A friendly beginner workshop. Bring a laptop.',
      category: 'Tech',
      startsAt: '2027-07-03T10:00:00',
      venue: 'Community Hall',
      imageUrl: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSCPNgkBYoDAoDGN8g4-Yq3Uo7ky2X2z4Faamez65SmXnPnpVdLhOEHiTw&s=10',
      status: 'Active',
      tickets: [
        { name: 'Early Bird', price: 15, quantity: 20, sold: 0 },
        { name: 'Standard', price: 25, quantity: 10, sold: 0 }
      ]
    },
    {
      title: 'Charity Fun Run',
      description: 'Five kilometres for a good cause. This event is sold out.',
      category: 'Sports',
      startsAt: '2027-08-21T09:00:00',
      venue: 'Riverside',
      imageUrl: 'https://d368g9lw5ileu7.cloudfront.net/races/races-43xxx/43695/raceBanner-WBPV9fxm-bE18Bz.jpg',
      status: 'Active',
      tickets: [
        { name: 'Entry', price: 10, quantity: 30, sold: 30 }
      ]
    },
    {
      title: 'Old Summer Party',
      description: 'This event was cancelled.',
      category: 'Other',
      startsAt: '2026-08-15T17:00:00',
      venue: 'Town Square',
      imageUrl: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTT5MpbRs8K3tFuIR4FWByKGkZ3ITfoOjhHAmZV0-2hNpCiAjkw3RA0XfE&s=10',
      status: 'Cancelled',
      tickets: [
        { name: 'Entry', price: 12, quantity: 50, sold: 50 }
      ]
    }
  ];

  const events = [];
  for (let i = 0; i < eventData.length; i++) {
    const item = eventData[i];
    const event = await Event.create({
      organizerId: alex._id,
      organizerName: alex.name,
      organizerEmail: alex.email,
      title: item.title,
      description: item.description,
      category: item.category,
      startsAt: new Date(item.startsAt),
      venue: item.venue,
      imageUrl: item.imageUrl,
      status: item.status,
      tickets: item.tickets
    });
    events.push(event);
  }

  const first = events[0];
  const second = events[1];

  const bookingData = [
    { event: first, ticket: first.tickets[0], attendee: sam, quantity: 2, status: 'Confirmed' },
    { event: first, ticket: first.tickets[0], attendee: priya, quantity: 1, status: 'Confirmed' },
    { event: second, ticket: second.tickets[0], attendee: sam, quantity: 1, status: 'Cancelled' }
  ];

  for (let i = 0; i < bookingData.length; i++) {
    const item = bookingData[i];
    const code = makeBookingCode();
    const qrDataUrl = await makeQrDataUrl(code);

    await Booking.create({
      eventId: item.event._id,
      ticketId: item.ticket._id,
      ticketName: item.ticket.name,
      eventTitle: item.event.title,
      attendeeId: item.attendee._id,
      attendeeEmail: item.attendee.email,
      attendeeName: item.attendee.name,
      quantity: item.quantity,
      total: item.ticket.price * item.quantity,
      code: code,
      qrDataUrl: qrDataUrl,
      status: item.status,
      checkedIn: false
    });
  }

  const commentData = [
    { event: first, attendee: sam, stars: 5, text: 'Great lineup!' },
    { event: first, attendee: priya, stars: 4, text: 'Good value and friendly crowd.' },
    { event: second, attendee: sam, stars: 5, text: 'Learned a lot.' }
  ];

  for (let i = 0; i < commentData.length; i++) {
    const item = commentData[i];
    await Comment.create({
      eventId: item.event._id,
      attendeeId: item.attendee._id,
      attendeeName: item.attendee.name,
      stars: item.stars,
      text: item.text
    });
  }

  console.log('Seed done. Demo accounts:');
  console.log('Organizer: alex@example.com / password123');
  console.log('Attendee: sam@example.com / password123');
  console.log('Attendee: priya@example.com / password123');
  await mongoose.disconnect();
}

seed().catch(function (error) {
  console.error('Seed failed:', error.message);
  process.exit(1);
});
