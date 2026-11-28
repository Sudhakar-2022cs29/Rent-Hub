import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../api/axiosInstance';

const extractError = (error) => error.response?.data?.message || error.message || 'Something went wrong';

export const fetchFavoriteIds = createAsyncThunk('favorites/fetchIds', async (_, { rejectWithValue }) => {
  try {
    const { data } = await api.get('/users/favorites/ids');
    return data.data.favoriteIds;
  } catch (error) {
    return rejectWithValue(extractError(error));
  }
});

export const fetchFavoriteItems = createAsyncThunk('favorites/fetchItems', async (_, { rejectWithValue }) => {
  try {
    const { data } = await api.get('/users/favorites');
    return data.data.items;
  } catch (error) {
    return rejectWithValue(extractError(error));
  }
});

export const toggleFavorite = createAsyncThunk('favorites/toggle', async (itemId, { rejectWithValue }) => {
  try {
    const { data } = await api.post(`/users/favorites/${itemId}`);
    return data.data;
  } catch (error) {
    return rejectWithValue(extractError(error));
  }
});

const favoritesSlice = createSlice({
  name: 'favorites',
  initialState: {
    ids: [],
    idsStatus: 'idle',
    items: [],
    itemsStatus: 'idle',
    error: null,
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchFavoriteIds.pending, (state) => {
        state.idsStatus = 'loading';
      })
      .addCase(fetchFavoriteIds.fulfilled, (state, action) => {
        state.idsStatus = 'succeeded';
        state.ids = action.payload;
      })
      .addCase(fetchFavoriteIds.rejected, (state) => {
        state.idsStatus = 'failed';
      })
      .addCase(fetchFavoriteItems.pending, (state) => {
        state.itemsStatus = 'loading';
      })
      .addCase(fetchFavoriteItems.fulfilled, (state, action) => {
        state.itemsStatus = 'succeeded';
        state.items = action.payload;
      })
      .addCase(fetchFavoriteItems.rejected, (state) => {
        state.itemsStatus = 'failed';
      })
      .addCase(toggleFavorite.fulfilled, (state, action) => {
        state.ids = action.payload.favoriteIds;
        if (!action.payload.favorited) {
          state.items = state.items.filter((item) => item._id !== action.meta.arg);
        }
      });
  },
});

export default favoritesSlice.reducer;
