import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../api/axiosInstance';

const extractError = (error) => error.response?.data?.message || error.message || 'Something went wrong';

export const createBooking = createAsyncThunk('bookings/create', async (payload, { rejectWithValue }) => {
  try {
    const { data } = await api.post('/bookings', payload);
    return data.data.booking;
  } catch (error) {
    return rejectWithValue(extractError(error));
  }
});

export const fetchMyBookings = createAsyncThunk('bookings/fetchMine', async (_, { rejectWithValue }) => {
  try {
    const { data } = await api.get('/bookings/mine');
    return data.data.bookings;
  } catch (error) {
    return rejectWithValue(extractError(error));
  }
});

export const fetchIncomingBookings = createAsyncThunk('bookings/fetchIncoming', async (_, { rejectWithValue }) => {
  try {
    const { data } = await api.get('/bookings/incoming');
    return data.data.bookings;
  } catch (error) {
    return rejectWithValue(extractError(error));
  }
});

export const acceptBooking = createAsyncThunk('bookings/accept', async (id, { rejectWithValue }) => {
  try {
    const { data } = await api.patch(`/bookings/${id}/accept`);
    return data.data.booking;
  } catch (error) {
    return rejectWithValue(extractError(error));
  }
});

export const rejectBooking = createAsyncThunk('bookings/reject', async ({ id, reason }, { rejectWithValue }) => {
  try {
    const { data } = await api.patch(`/bookings/${id}/reject`, { reason });
    return data.data.booking;
  } catch (error) {
    return rejectWithValue(extractError(error));
  }
});

export const cancelBooking = createAsyncThunk('bookings/cancel', async ({ id, reason }, { rejectWithValue }) => {
  try {
    const { data } = await api.patch(`/bookings/${id}/cancel`, { reason });
    return data.data.booking;
  } catch (error) {
    return rejectWithValue(extractError(error));
  }
});

// Owner/admin records that the Cash on Delivery payment was collected.
export const markCashReceived = createAsyncThunk('bookings/markCashReceived', async (id, { rejectWithValue }) => {
  try {
    const { data } = await api.patch(`/bookings/${id}/cash-received`);
    return data.data.booking;
  } catch (error) {
    return rejectWithValue(extractError(error));
  }
});

export const fetchEarnings = createAsyncThunk('bookings/fetchEarnings', async (_, { rejectWithValue }) => {
  try {
    const { data } = await api.get('/bookings/earnings');
    return data.data;
  } catch (error) {
    return rejectWithValue(extractError(error));
  }
});

const replaceBooking = (list, updated) => list.map((b) => (b._id === updated._id ? updated : b));

const bookingsSlice = createSlice({
  name: 'bookings',
  initialState: {
    mine: [],
    mineStatus: 'idle',
    incoming: [],
    incomingStatus: 'idle',
    earnings: null,
    earningsStatus: 'idle',
    error: null,
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchMyBookings.pending, (state) => {
        state.mineStatus = 'loading';
      })
      .addCase(fetchMyBookings.fulfilled, (state, action) => {
        state.mineStatus = 'succeeded';
        state.mine = action.payload;
      })
      .addCase(fetchMyBookings.rejected, (state, action) => {
        state.mineStatus = 'failed';
        state.error = action.payload;
      })
      .addCase(fetchIncomingBookings.pending, (state) => {
        state.incomingStatus = 'loading';
      })
      .addCase(fetchIncomingBookings.fulfilled, (state, action) => {
        state.incomingStatus = 'succeeded';
        state.incoming = action.payload;
      })
      .addCase(fetchIncomingBookings.rejected, (state, action) => {
        state.incomingStatus = 'failed';
        state.error = action.payload;
      })
      .addCase(acceptBooking.fulfilled, (state, action) => {
        state.incoming = replaceBooking(state.incoming, action.payload);
      })
      .addCase(rejectBooking.fulfilled, (state, action) => {
        state.incoming = replaceBooking(state.incoming, action.payload);
      })
      .addCase(cancelBooking.fulfilled, (state, action) => {
        state.mine = replaceBooking(state.mine, action.payload);
      })
      .addCase(markCashReceived.fulfilled, (state, action) => {
        // The PATCH returns an unpopulated booking, so merge only the payment fields.
        const merge = (list) =>
          list.map((b) =>
            b._id === action.payload._id
              ? { ...b, paymentStatus: action.payload.paymentStatus, cashReceivedAt: action.payload.cashReceivedAt }
              : b
          );
        state.incoming = merge(state.incoming);
        state.mine = merge(state.mine);
      })
      .addCase(fetchEarnings.pending, (state) => {
        state.earningsStatus = 'loading';
      })
      .addCase(fetchEarnings.fulfilled, (state, action) => {
        state.earningsStatus = 'succeeded';
        state.earnings = action.payload;
      })
      .addCase(fetchEarnings.rejected, (state, action) => {
        state.earningsStatus = 'failed';
        state.error = action.payload;
      });
  },
});

export default bookingsSlice.reducer;
