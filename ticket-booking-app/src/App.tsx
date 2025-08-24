import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, useParams, useNavigate } from 'react-router-dom';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { Container, Typography, CircularProgress } from '@mui/material';
import Navbar from './components/Navbar';
import TicketList from './components/TicketList';
import BookingForm from './components/BookingForm';
import BookingsList from './components/BookingsList';

const theme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#1976d2',
    },
    secondary: {
      main: '#dc004e',
    },
  },
});

// Wrapper component for BookingForm to handle ticket data fetching
const BookingFormWrapper = () => {
  const { ticketId } = useParams<{ ticketId: string }>();
  const navigate = useNavigate();
  const [ticket, setTicket] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchTicket = async () => {
      try {
        const response = await fetch(`http://localhost:5000/api/tickets/${ticketId}`);
        if (!response.ok) {
          throw new Error('Ticket not found');
        }
        const data = await response.json();
        setTicket(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load ticket');
      } finally {
        setLoading(false);
      }
    };

    fetchTicket();
  }, [ticketId]);

  const handleSuccess = () => {
    navigate('/bookings');
  };

  const handleCancel = () => {
    navigate('/');
  };

  if (loading) {
    return (
      <Container sx={{ mt: 4, textAlign: 'center' }}>
        <CircularProgress />
      </Container>
    );
  }

  if (error || !ticket) {
    return (
      <Container sx={{ mt: 4 }}>
        <Typography color="error">{error || 'Ticket not found'}</Typography>
      </Container>
    );
  }

  return (
    <Container maxWidth="sm" sx={{ mt: 4 }}>
      <BookingForm
        ticket={ticket}
        onSuccess={handleSuccess}
        onCancel={handleCancel}
      />
    </Container>
  );
};

function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Router>
        <Navbar />
        <Routes>
          <Route path="/" element={<TicketList />} />
          <Route path="/book/:ticketId" element={<BookingFormWrapper />} />
          <Route path="/bookings" element={<BookingsList />} />
        </Routes>
      </Router>
    </ThemeProvider>
  );
}

export default App;
