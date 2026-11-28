import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../api/axiosInstance';

const extractError = (error) => error.response?.data?.message || error.message || 'Something went wrong';

export const fetchItemReviews = createAsyncThunk('reviews/fetchForItem', async (itemId, { rejectWithValue }) => {
  try {
    const { data } = await api.get(`/reviews/item/${itemId}`);
    return data.data.reviews;
  } catch (error) {
    return rejectWithValue(extractError(error));
  }
});

export const createReview = createAsyncThunk('reviews/create', async (payload, { rejectWithValue }) => {
  try {
    const { data } = await api.post('/reviews', payload);
    return data.data.review;
  } catch (error) {
    return rejectWithValue(extractError(error));
  }
});

const reviewsSlice = createSlice({
  name: 'reviews',
  initialState: {
    byItem: [],
    byItemStatus: 'idle',
    error: null,
  },
  reducers: {
    clearItemReviews(state) {
      state.byItem = [];
      state.byItemStatus = 'idle';
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchItemReviews.pending, (state) => {
        state.byItemStatus = 'loading';
      })
      .addCase(fetchItemReviews.fulfilled, (state, action) => {
        state.byItemStatus = 'succeeded';
        state.byItem = action.payload;
      })
      .addCase(fetchItemReviews.rejected, (state, action) => {
        state.byItemStatus = 'failed';
        state.error = action.payload;
      });
  },
});

export const { clearItemReviews } = reviewsSlice.actions;
export default reviewsSlice.reducer;
