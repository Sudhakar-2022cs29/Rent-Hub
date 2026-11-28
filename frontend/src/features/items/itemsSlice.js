import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../api/axiosInstance';

const extractError = (error) => error.response?.data?.message || error.message || 'Something went wrong';

export const fetchItems = createAsyncThunk('items/fetchAll', async (params, { rejectWithValue }) => {
  try {
    const { data } = await api.get('/items', { params });
    return data.data;
  } catch (error) {
    return rejectWithValue(extractError(error));
  }
});

export const fetchItemById = createAsyncThunk('items/fetchById', async (id, { rejectWithValue }) => {
  try {
    const { data } = await api.get(`/items/${id}`);
    return data.data.item;
  } catch (error) {
    return rejectWithValue(extractError(error));
  }
});

export const fetchItemAvailability = createAsyncThunk(
  'items/fetchAvailability',
  async (id, { rejectWithValue }) => {
    try {
      const { data } = await api.get(`/items/${id}/availability`);
      return data.data.blockedRanges;
    } catch (error) {
      return rejectWithValue(extractError(error));
    }
  }
);

export const fetchMyItems = createAsyncThunk('items/fetchMine', async (_, { rejectWithValue }) => {
  try {
    const { data } = await api.get('/items/mine');
    return data.data.items;
  } catch (error) {
    return rejectWithValue(extractError(error));
  }
});

export const createItem = createAsyncThunk('items/create', async (formData, { rejectWithValue }) => {
  try {
    const { data } = await api.post('/items', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data.data.item;
  } catch (error) {
    return rejectWithValue(extractError(error));
  }
});

export const updateItem = createAsyncThunk('items/update', async ({ id, formData }, { rejectWithValue }) => {
  try {
    const { data } = await api.patch(`/items/${id}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data.data.item;
  } catch (error) {
    return rejectWithValue(extractError(error));
  }
});

export const removeItemImage = createAsyncThunk(
  'items/removeImage',
  async ({ id, publicId }, { rejectWithValue }) => {
    try {
      const { data } = await api.delete(`/items/${id}/images/${encodeURIComponent(publicId)}`);
      return data.data.item;
    } catch (error) {
      return rejectWithValue(extractError(error));
    }
  }
);

export const deleteItem = createAsyncThunk('items/delete', async (id, { rejectWithValue }) => {
  try {
    await api.delete(`/items/${id}`);
    return id;
  } catch (error) {
    return rejectWithValue(extractError(error));
  }
});

const itemsSlice = createSlice({
  name: 'items',
  initialState: {
    list: [],
    pagination: { page: 1, limit: 12, total: 0, totalPages: 0 },
    listStatus: 'idle',
    current: null,
    currentStatus: 'idle',
    availability: [],
    availabilityStatus: 'idle',
    mine: [],
    mineStatus: 'idle',
    error: null,
  },
  reducers: {
    clearCurrentItem(state) {
      state.current = null;
      state.currentStatus = 'idle';
      state.availability = [];
      state.availabilityStatus = 'idle';
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchItems.pending, (state) => {
        state.listStatus = 'loading';
      })
      .addCase(fetchItems.fulfilled, (state, action) => {
        state.listStatus = 'succeeded';
        state.list = action.payload.items;
        state.pagination = action.payload.pagination;
      })
      .addCase(fetchItems.rejected, (state, action) => {
        state.listStatus = 'failed';
        state.error = action.payload;
      })
      .addCase(fetchItemById.pending, (state) => {
        state.currentStatus = 'loading';
      })
      .addCase(fetchItemById.fulfilled, (state, action) => {
        state.currentStatus = 'succeeded';
        state.current = action.payload;
      })
      .addCase(fetchItemById.rejected, (state, action) => {
        state.currentStatus = 'failed';
        state.error = action.payload;
      })
      .addCase(fetchItemAvailability.pending, (state) => {
        state.availabilityStatus = 'loading';
      })
      .addCase(fetchItemAvailability.fulfilled, (state, action) => {
        state.availabilityStatus = 'succeeded';
        state.availability = action.payload;
      })
      .addCase(fetchItemAvailability.rejected, (state) => {
        state.availabilityStatus = 'failed';
      })
      .addCase(fetchMyItems.pending, (state) => {
        state.mineStatus = 'loading';
      })
      .addCase(fetchMyItems.fulfilled, (state, action) => {
        state.mineStatus = 'succeeded';
        state.mine = action.payload;
      })
      .addCase(fetchMyItems.rejected, (state, action) => {
        state.mineStatus = 'failed';
        state.error = action.payload;
      })
      .addCase(createItem.fulfilled, (state, action) => {
        state.mine.unshift(action.payload);
      })
      .addCase(updateItem.fulfilled, (state, action) => {
        state.mine = state.mine.map((item) => (item._id === action.payload._id ? action.payload : item));
        if (state.current?._id === action.payload._id) state.current = action.payload;
      })
      .addCase(removeItemImage.fulfilled, (state, action) => {
        state.mine = state.mine.map((item) => (item._id === action.payload._id ? action.payload : item));
        if (state.current?._id === action.payload._id) state.current = action.payload;
      })
      .addCase(deleteItem.fulfilled, (state, action) => {
        state.mine = state.mine.filter((item) => item._id !== action.payload);
      });
  },
});

export const { clearCurrentItem } = itemsSlice.actions;
export default itemsSlice.reducer;
