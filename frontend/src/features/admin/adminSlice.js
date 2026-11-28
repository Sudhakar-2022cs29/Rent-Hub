import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../api/axiosInstance';
import { markCashReceived } from '../bookings/bookingsSlice';

const extractError = (error) => error.response?.data?.message || error.message || 'Something went wrong';

export const fetchUsers = createAsyncThunk('admin/fetchUsers', async (params, { rejectWithValue }) => {
  try {
    const { data } = await api.get('/admin/users', { params });
    return data.data.users;
  } catch (error) {
    return rejectWithValue(extractError(error));
  }
});

export const updateUser = createAsyncThunk('admin/updateUser', async ({ id, updates }, { rejectWithValue }) => {
  try {
    const { data } = await api.patch(`/admin/users/${id}`, updates);
    return data.data.user;
  } catch (error) {
    return rejectWithValue(extractError(error));
  }
});

export const fetchModerationItems = createAsyncThunk(
  'admin/fetchModerationItems',
  async (params, { rejectWithValue }) => {
    try {
      const { data } = await api.get('/admin/items', { params });
      return data.data.items;
    } catch (error) {
      return rejectWithValue(extractError(error));
    }
  }
);

export const approveItem = createAsyncThunk('admin/approveItem', async (id, { rejectWithValue }) => {
  try {
    const { data } = await api.patch(`/admin/items/${id}/approve`);
    return data.data.item;
  } catch (error) {
    return rejectWithValue(extractError(error));
  }
});

export const rejectItem = createAsyncThunk('admin/rejectItem', async (id, { rejectWithValue }) => {
  try {
    const { data } = await api.patch(`/admin/items/${id}/reject`);
    return data.data.item;
  } catch (error) {
    return rejectWithValue(extractError(error));
  }
});

export const fetchAllBookings = createAsyncThunk('admin/fetchAllBookings', async (params, { rejectWithValue }) => {
  try {
    const { data } = await api.get('/admin/bookings', { params });
    return data.data.bookings;
  } catch (error) {
    return rejectWithValue(extractError(error));
  }
});

export const fetchAnalytics = createAsyncThunk('admin/fetchAnalytics', async (_, { rejectWithValue }) => {
  try {
    const { data } = await api.get('/admin/analytics');
    return data.data;
  } catch (error) {
    return rejectWithValue(extractError(error));
  }
});

const replaceItem = (list, updated) => list.map((i) => (i._id === updated._id ? updated : i));

const adminSlice = createSlice({
  name: 'admin',
  initialState: {
    users: [],
    usersStatus: 'idle',
    moderationItems: [],
    moderationStatus: 'idle',
    allBookings: [],
    allBookingsStatus: 'idle',
    analytics: null,
    analyticsStatus: 'idle',
    error: null,
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchUsers.pending, (state) => {
        state.usersStatus = 'loading';
      })
      .addCase(fetchUsers.fulfilled, (state, action) => {
        state.usersStatus = 'succeeded';
        state.users = action.payload;
      })
      .addCase(fetchUsers.rejected, (state, action) => {
        state.usersStatus = 'failed';
        state.error = action.payload;
      })
      .addCase(updateUser.fulfilled, (state, action) => {
        state.users = replaceItem(state.users, action.payload);
      })
      .addCase(fetchModerationItems.pending, (state) => {
        state.moderationStatus = 'loading';
      })
      .addCase(fetchModerationItems.fulfilled, (state, action) => {
        state.moderationStatus = 'succeeded';
        state.moderationItems = action.payload;
      })
      .addCase(fetchModerationItems.rejected, (state, action) => {
        state.moderationStatus = 'failed';
        state.error = action.payload;
      })
      .addCase(approveItem.fulfilled, (state, action) => {
        state.moderationItems = state.moderationItems.filter((i) => i._id !== action.payload._id);
      })
      .addCase(rejectItem.fulfilled, (state, action) => {
        state.moderationItems = state.moderationItems.filter((i) => i._id !== action.payload._id);
      })
      .addCase(fetchAllBookings.pending, (state) => {
        state.allBookingsStatus = 'loading';
      })
      .addCase(fetchAllBookings.fulfilled, (state, action) => {
        state.allBookingsStatus = 'succeeded';
        state.allBookings = action.payload;
      })
      .addCase(fetchAllBookings.rejected, (state, action) => {
        state.allBookingsStatus = 'failed';
        state.error = action.payload;
      })
      .addCase(markCashReceived.fulfilled, (state, action) => {
        state.allBookings = state.allBookings.map((b) =>
          b._id === action.payload._id
            ? { ...b, paymentStatus: action.payload.paymentStatus, cashReceivedAt: action.payload.cashReceivedAt }
            : b
        );
      })
      .addCase(fetchAnalytics.pending, (state) => {
        state.analyticsStatus = 'loading';
      })
      .addCase(fetchAnalytics.fulfilled, (state, action) => {
        state.analyticsStatus = 'succeeded';
        state.analytics = action.payload;
      })
      .addCase(fetchAnalytics.rejected, (state, action) => {
        state.analyticsStatus = 'failed';
        state.error = action.payload;
      });
  },
});

export default adminSlice.reducer;
