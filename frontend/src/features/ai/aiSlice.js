import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../api/axiosInstance';

const extractError = (error) => error.response?.data?.message || error.message || 'Something went wrong';

export const generateListingDescription = createAsyncThunk(
  'ai/generateListingDescription',
  async (facts, { rejectWithValue }) => {
    try {
      const { data } = await api.post('/ai/listing-description', facts);
      return data.data.draft;
    } catch (error) {
      return rejectWithValue(extractError(error));
    }
  }
);

export const sendAssistantMessage = createAsyncThunk(
  'ai/sendAssistantMessage',
  async (messages, { rejectWithValue }) => {
    try {
      const { data } = await api.post('/ai/assistant', { messages });
      return data.data;
    } catch (error) {
      return rejectWithValue(extractError(error));
    }
  }
);

const aiSlice = createSlice({
  name: 'ai',
  initialState: {
    draft: null,
    status: 'idle',
    error: null,
    assistantStatus: 'idle',
    assistantError: null,
    assistantItems: [],
    assistantPrefill: '',
  },
  reducers: {
    clearDraft(state) {
      state.draft = null;
      state.status = 'idle';
      state.error = null;
    },
    clearAssistant(state) {
      state.assistantStatus = 'idle';
      state.assistantError = null;
      state.assistantItems = [];
    },
    setAssistantPrefill(state, action) {
      state.assistantPrefill = action.payload;
    },
    clearAssistantPrefill(state) {
      state.assistantPrefill = '';
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(generateListingDescription.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(generateListingDescription.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.draft = action.payload;
      })
      .addCase(generateListingDescription.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload;
      })
      .addCase(sendAssistantMessage.pending, (state) => {
        state.assistantStatus = 'loading';
        state.assistantError = null;
      })
      .addCase(sendAssistantMessage.fulfilled, (state, action) => {
        state.assistantStatus = 'succeeded';
        state.assistantItems = action.payload.items || [];
      })
      .addCase(sendAssistantMessage.rejected, (state, action) => {
        state.assistantStatus = 'failed';
        state.assistantError = action.payload;
        state.assistantItems = [];
      });
  },
});

export const { clearDraft, clearAssistant, setAssistantPrefill, clearAssistantPrefill } = aiSlice.actions;
export default aiSlice.reducer;
