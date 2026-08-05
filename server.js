const mongoose = require('mongoose');
const dotenv = require('dotenv');
const http = require('http'); // ⬅️ add this
const { Server } = require('socket.io'); // ⬅️ add this
const app = require('./app.js');

dotenv.config({ path: './config.env' });

// ================================
// Handle uncaught exceptions
// ================================
process.on('uncaughtException', (err) => {
  console.log('UNCAUGHT EXCEPTION! Shutting down...');
  console.log(err.name, err.message);
  process.exit(1);
});

// ================================
// MongoDB Connection
// ================================
const DB = process.env.DB_HOST.replace('<PASSWORD>', process.env.DB_PASSWORD);
mongoose.connect(DB).then(() => {
  console.log('MongoDb Is Successfully Connected');
});

// ================================
// Create HTTP Server (REQUIRED for Socket.IO)
// ================================
const server = http.createServer(app);

// Create Socket.IO and attach to server
const io = new Server(server, {
  cors: {
    origin: '*',
  },
});

// Make io available globally for controllers
global._io = io;

// Socket Logic
io.on('connection', (socket) => {
  console.log('Socket connected:', socket.id);

  socket.on('join', (userId) => {
    socket.join(userId);
    console.log(`User joined room: ${userId}`);
  });

  socket.on('disconnect', () => {
    console.log('Socket disconnected:', socket.id);
  });
});

// ================================
// Start Server
// ================================
const port = process.env.PORT || 5000;
server.listen(port, '127.0.0.1', () => {
  console.log(`Server running on port ${port}`);
});

// ================================
// Handle unhandled promise rejections
// ================================
process.on('unhandledRejection', (err) => {
  console.log('UNHANDLED REJECTION! Shutting down...');
  console.log(err.name, err.message);

  server.close(() => {
    process.exit(1);
  });
});
