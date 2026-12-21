const mongoose = require('mongoose');
const config = require('../src/config');
const Event = require('../src/models/Event');
const User = require('../src/models/User');
const { bookTicket } = require('../src/services/bookingService');

async function main() {
  await mongoose.connect(config.mongoUri);

  const stamp = Date.now();

  const organizer = await User.create({
    name: 'Demo Organizer',
    email: 'demo-organizer-' + stamp + '@example.com',
    passwordHash: 'demo',
    role: 'organizer',
    balance: 0
  });

  const attendee = await User.create({
    name: 'Demo Attendee',
    email: 'demo-attendee-' + stamp + '@example.com',
    passwordHash: 'demo',
    role: 'attendee',
    balance: 1000
  });

  const event = await Event.create({
    organizerId: organizer._id,
    organizerName: organizer.name,
    organizerEmail: organizer.email,
    title: 'Concurrency demo ' + stamp,
    description: 'Created by scripts/concurrency-demo.js',
    category: 'Tech',
    startsAt: new Date(Date.now() + 86400000),
    venue: 'Demo hall',
    status: 'Active',
    tickets: [{ name: 'General', price: 10, quantity: 5, sold: 0 }]
  });

  const eventId = event._id.toString();
  const ticketId = event.tickets[0]._id.toString();

  const requests = [];
  for (let i = 0; i < 20; i++) {
    requests.push(bookTicket(eventId, ticketId, 1, attendee));
  }

  const results = await Promise.allSettled(requests);

  let successCount = 0;
  let failureCount = 0;
  for (let i = 0; i < results.length; i++) {
    if (results[i].status === 'fulfilled') {
      successCount = successCount + 1;
    } else {
      failureCount = failureCount + 1;
    }
  }

  const afterEvent = await Event.findById(event._id);
  const ticket = afterEvent.tickets[0];

  console.log('Requests sent: 20');
  console.log('Bookings that succeeded: ' + successCount);
  console.log('Bookings that failed: ' + failureCount);
  console.log('Seats sold: ' + ticket.sold + ' of ' + ticket.quantity);
  console.log('Demo event: ' + event.title);
}

async function run() {
  try {
    await main();
  } catch (error) {
    console.error('Demo failed: ' + error.message);
  } finally {
    await mongoose.disconnect();
  }
}

run();
