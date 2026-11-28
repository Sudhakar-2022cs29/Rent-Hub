import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../api/axiosInstance';

const extractError = (error) => error.response?.data?.message || error.message || 'Something went wrong';

export const fetchConversations = createAsyncThunk('chat/fetchConversations', async (_, { rejectWithValue }) => {
  try {
    const { data } = await api.get('/conversations');
    return data.data.conversations;
  } catch (error) {
    return rejectWithValue(extractError(error));
  }
});

export const startConversation = createAsyncThunk('chat/startConversation', async (payload, { rejectWithValue }) => {
  try {
    const { data } = await api.post('/conversations', payload);
    return data.data.conversation;
  } catch (error) {
    return rejectWithValue(extractError(error));
  }
});

export const fetchMessages = createAsyncThunk('chat/fetchMessages', async (conversationId, { rejectWithValue }) => {
  try {
    const { data } = await api.get(`/conversations/${conversationId}/messages`);
    return { conversationId, messages: data.data.messages };
  } catch (error) {
    return rejectWithValue(extractError(error));
  }
});

export const markConversationRead = createAsyncThunk(
  'chat/markRead',
  async (conversationId, { rejectWithValue }) => {
    try {
      await api.patch(`/conversations/${conversationId}/read`);
      return conversationId;
    } catch (error) {
      return rejectWithValue(extractError(error));
    }
  }
);

// REST fallback for sending a message when the socket isn't connected.
export const sendMessageRest = createAsyncThunk(
  'chat/sendMessageRest',
  async ({ conversationId, text }, { rejectWithValue }) => {
    try {
      const { data } = await api.post(`/conversations/${conversationId}/messages`, { text });
      return data.data.message;
    } catch (error) {
      return rejectWithValue(extractError(error));
    }
  }
);

const chatSlice = createSlice({
  name: 'chat',
  initialState: {
    conversations: [],
    conversationsStatus: 'idle',
    activeConversationId: null,
    messagesByConversation: {},
    messagesStatus: 'idle',
    error: null,
  },
  reducers: {
    setActiveConversation(state, action) {
      state.activeConversationId = action.payload;
    },
    // Called for every message a socket delivers, whether sent by me (via
    // the ack-less path) or received from the other participant.
    messageReceived(state, action) {
      const message = action.payload;
      const list = state.messagesByConversation[message.conversation] || [];
      if (!list.some((m) => m._id === message._id)) {
        state.messagesByConversation[message.conversation] = [...list, message];
      }

      const conversation = state.conversations.find((c) => c._id === message.conversation);
      if (conversation) {
        conversation.lastMessage = message.text;
        conversation.lastMessageAt = message.createdAt;
        if (message.conversation !== state.activeConversationId) conversation.unreadCount += 1;
      }
    },
    conversationPreviewUpdated(state, action) {
      const { conversationId, lastMessage, lastMessageAt } = action.payload;
      const conversation = state.conversations.find((c) => c._id === conversationId);
      if (conversation) {
        conversation.lastMessage = lastMessage;
        conversation.lastMessageAt = lastMessageAt;
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchConversations.pending, (state) => {
        state.conversationsStatus = 'loading';
      })
      .addCase(fetchConversations.fulfilled, (state, action) => {
        state.conversationsStatus = 'succeeded';
        state.conversations = action.payload;
      })
      .addCase(fetchConversations.rejected, (state, action) => {
        state.conversationsStatus = 'failed';
        state.error = action.payload;
      })
      .addCase(startConversation.fulfilled, (state, action) => {
        const exists = state.conversations.some((c) => c._id === action.payload._id);
        if (!exists) state.conversations.unshift({ ...action.payload, unreadCount: 0 });
        state.activeConversationId = action.payload._id;
      })
      .addCase(fetchMessages.pending, (state) => {
        state.messagesStatus = 'loading';
      })
      .addCase(fetchMessages.fulfilled, (state, action) => {
        state.messagesStatus = 'succeeded';
        state.messagesByConversation[action.payload.conversationId] = action.payload.messages;
      })
      .addCase(fetchMessages.rejected, (state, action) => {
        state.messagesStatus = 'failed';
        state.error = action.payload;
      })
      .addCase(markConversationRead.fulfilled, (state, action) => {
        const conversation = state.conversations.find((c) => c._id === action.payload);
        if (conversation) conversation.unreadCount = 0;
      })
      .addCase(sendMessageRest.fulfilled, (state, action) => {
        const message = action.payload;
        const list = state.messagesByConversation[message.conversation] || [];
        state.messagesByConversation[message.conversation] = [...list, message];
      });
  },
});

export const { setActiveConversation, messageReceived, conversationPreviewUpdated } = chatSlice.actions;
export default chatSlice.reducer;
