import React, { useState } from 'react';
import {
  Box,
  TextField,
  Button,
  Typography,
  Alert,
  CircularProgress,
} from '@mui/material';
import PaymentForm from './PaymentForm';

interface BookingFormProps {
  ticket: {
    id: number;
    event_name: string;
    date: string;
    price: number;
    available_seats: number;
  };
  onSuccess: () => void;
  onCancel: () => void;
}

const BookingForm: React.FC<BookingFormProps> = ({ ticket, onSuccess, onCancel }) => {
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showPayment, setShowPayment] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    if (!customerName || !customerEmail) {
      setError('Please fill in all fields');
      return;
    }

    if (quantity < 1 || quantity > ticket.available_seats) {
      setError(`Please select between 1 and ${ticket.available_seats} tickets`);
      return;
    }

    setShowPayment(true);
  };

  const handlePaymentSuccess = async (paymentIntentId: string) => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch('http://localhost:5000/api/bookings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ticket_id: ticket.id,
          customer_name: customerName,
          customer_email: customerEmail,
          quantity,
          payment_intent_id: paymentIntentId,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to create booking');
      }

      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create booking');
      setShowPayment(false);
    } finally {
      setLoading(false);
    }
  };

  if (showPayment) {
    return (
      <Box sx={{ mt: 2 }}>
        <Typography variant="h6" gutterBottom>
          Complete Your Payment
        </Typography>
        <PaymentForm
          amount={ticket.price * quantity}
          onSuccess={handlePaymentSuccess}
          onCancel={() => setShowPayment(false)}
        />
      </Box>
    );
  }

  return (
    <Box component="form" onSubmit={handleSubmit} sx={{ mt: 2 }}>
      <Typography variant="h6" gutterBottom>
        Book Tickets
      </Typography>
      <Typography variant="body1" gutterBottom>
        {ticket.event_name} - {new Date(ticket.date).toLocaleDateString()}
      </Typography>
      <Typography variant="body2" gutterBottom>
        Price per ticket: ₹{ticket.price}
      </Typography>
      <TextField
        fullWidth
        label="Name"
        value={customerName}
        onChange={(e) => setCustomerName(e.target.value)}
        margin="normal"
        required
      />
      <TextField
        fullWidth
        label="Email"
        type="email"
        value={customerEmail}
        onChange={(e) => setCustomerEmail(e.target.value)}
        margin="normal"
        required
      />
      <TextField
        fullWidth
        label="Number of Tickets"
        type="number"
        value={quantity}
        onChange={(e) => setQuantity(parseInt(e.target.value) || 1)}
        margin="normal"
        required
        inputProps={{ min: 1, max: ticket.available_seats }}
      />
      {error && (
        <Alert severity="error" sx={{ mt: 2 }}>
          {error}
        </Alert>
      )}
      <Box sx={{ display: 'flex', gap: 2, mt: 2 }}>
        <Button
          type="button"
          variant="outlined"
          color="secondary"
          onClick={onCancel}
          disabled={loading}
          fullWidth
        >
          Cancel
        </Button>
        <Button
          type="submit"
          variant="contained"
          color="primary"
          disabled={loading}
          fullWidth
        >
          {loading ? <CircularProgress size={24} /> : 'Proceed to Payment'}
        </Button>
      </Box>
    </Box>
  );
};

export default BookingForm; 