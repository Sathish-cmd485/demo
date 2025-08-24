const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const stripe = require('stripe')('sk_test_51OvXXXXXXXXXXXXX', {
  apiVersion: '2023-10-16', // Use the latest API version
});

const app = express();
const port = 5000;

// Enable CORS for all routes
app.use(cors({
  origin: 'http://localhost:3000',
  methods: ['GET', 'POST'],
  allowedHeaders: ['Content-Type']
}));

app.use(express.json());

// Initialize data storage
const dataFile = path.join(__dirname, 'data.json');

// Create data file if it doesn't exist
if (!fs.existsSync(dataFile)) {
  const initialData = {
    tickets: [
      {
        id: 1,
        event_name: "Summer Concert",
        date: "2024-07-15",
        price: 50,
        available_seats: 100,
        description: "A fantastic summer concert featuring top artists"
      },
      {
        id: 2,
        event_name: "Theater Play",
        date: "2024-08-20",
        price: 35,
        available_seats: 50,
        description: "An amazing theatrical performance"
      }
    ],
    bookings: []
  };
  fs.writeFileSync(dataFile, JSON.stringify(initialData, null, 2));
}

// Helper function to read data
const readData = () => {
  try {
    const data = fs.readFileSync(dataFile, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    console.error('Error reading data:', error);
    throw new Error('Failed to read data');
  }
};

// Helper function to write data
const writeData = (data) => {
  try {
    fs.writeFileSync(dataFile, JSON.stringify(data, null, 2));
  } catch (error) {
    console.error('Error writing data:', error);
    throw new Error('Failed to write data');
  }
};

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

// API Endpoints

// Get all tickets
app.get('/api/tickets', (req, res) => {
  try {
    const data = readData();
    res.json(data.tickets);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get a single ticket
app.get('/api/tickets/:id', (req, res) => {
  try {
    const data = readData();
    const ticket = data.tickets.find(t => t.id === parseInt(req.params.id));
    if (!ticket) {
      return res.status(404).json({ error: 'Ticket not found' });
    }
    res.json(ticket);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create a new ticket
app.post('/api/tickets', (req, res) => {
  const data = readData();
  const { event_name, date, price, available_seats, description } = req.body;
  const newTicket = {
    id: data.tickets.length + 1,
    event_name,
    date,
    price,
    available_seats,
    description
  };
  data.tickets.push(newTicket);
  writeData(data);
  res.json(newTicket);
});

// Create payment intent
app.post('/api/create-payment-intent', async (req, res) => {
  try {
    const { amount } = req.body;
    
    if (!amount || amount <= 0) {
      return res.status(400).json({ error: 'Invalid amount' });
    }

    console.log('Creating payment intent for amount:', amount);
    
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(amount * 100), // Convert to cents and ensure it's an integer
      currency: 'inr',
      payment_method_types: ['card'],
      metadata: {
        integration_check: 'accept_a_payment'
      }
    });

    console.log('Payment intent created:', paymentIntent.id);
    res.json({ 
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id 
    });
  } catch (error) {
    console.error('Error creating payment intent:', error);
    res.status(500).json({ 
      error: error.message,
      type: error.type,
      code: error.code
    });
  }
});

// Create a booking
app.post('/api/bookings', (req, res) => {
  try {
    const data = readData();
    const { ticket_id, customer_name, customer_email, quantity, payment_intent_id } = req.body;
    
    if (!ticket_id || !customer_name || !customer_email || !quantity || !payment_intent_id) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const ticket = data.tickets.find(t => t.id === parseInt(ticket_id));
    if (!ticket) {
      return res.status(404).json({ error: 'Ticket not found' });
    }

    if (ticket.available_seats < quantity) {
      return res.status(400).json({ error: 'Not enough seats available' });
    }

    const newBooking = {
      id: data.bookings.length + 1,
      ticket_id: parseInt(ticket_id),
      customer_name,
      customer_email,
      quantity,
      booking_date: new Date().toISOString(),
      event_name: ticket.event_name,
      event_date: ticket.date,
      payment_intent_id,
      status: 'confirmed'
    };

    ticket.available_seats -= quantity;
    data.bookings.push(newBooking);
    writeData(data);
    res.json(newBooking);
  } catch (error) {
    console.error('Error creating booking:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get all bookings
app.get('/api/bookings', (req, res) => {
  try {
    const data = readData();
    res.json(data.bookings);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.listen(port, () => {
  console.log(`Server running on port ${port}`);
}); 