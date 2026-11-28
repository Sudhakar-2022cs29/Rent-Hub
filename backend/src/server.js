require('dotenv').config();
const http = require('http');
const { Server } = require('socket.io');
const app = require('./app');
const connectDB = require('./config/db');
const setupMessageSocket = require('./sockets/messageSocket');
const { checkOllama } = require('./config/ollama');

const PORT = process.env.PORT || 5000;

const httpServer = http.createServer(app);
const io = new Server(httpServer, {
  cors: { origin: process.env.CLIENT_URL, credentials: true },
});
setupMessageSocket(io);
app.set('io', io);

connectDB().then(() => {
  checkOllama();
  httpServer.listen(PORT, () => {
    console.log(`RentIt API listening on port ${PORT} [${process.env.NODE_ENV}]`);
  });
});
