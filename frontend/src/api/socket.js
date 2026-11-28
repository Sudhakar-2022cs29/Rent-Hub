import { io } from 'socket.io-client';

// A single shared socket for the whole app, connected once a user is
// authenticated (see chatSlice's connectSocket) and reused across whichever
// components need real-time chat events.
let socket = null;

export const connectSocket = (accessToken) => {
  if (socket?.connected) return socket;

  socket = io('/', {
    auth: { token: accessToken },
    autoConnect: true,
  });
  return socket;
};

export const getSocket = () => socket;

export const disconnectSocket = () => {
  socket?.disconnect();
  socket = null;
};
