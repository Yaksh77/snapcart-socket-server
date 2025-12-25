import express from "express";
import http from "http";
import dotenv from "dotenv";
dotenv.config();
import { Server } from "socket.io";
import axios from "axios";
const app = express();
app.use(express.json());

const server = http.createServer(app);
const PORT = process.env.PORT || 5000;

const io = new Server(server, {
  cors: {
    origin: process.env.NEXT_BASE_URL,
  },
});

io.on("connection", (socket) => {
  console.log("user connected: ", socket.id);

  socket.on("identity", async (userId) => {
    await axios.post(`${process.env.NEXT_BASE_URL}/api/socket/connect`, {
      userId,
      socketId: socket.id,
    });
  });

  socket.on("update-location", async ({ userId, latitude, longitude }) => {
    await axios.post(
      `${process.env.NEXT_BASE_URL}/api/socket/update-location`,
      {
        userId,
        location: {
          type: "Point",
          coordinates: [longitude, latitude],
        },
      }
    );

    io.emit("update-deliveryBoy-location", {
      userId,
      location: {
        type: "Point",
        coordinates: [longitude, latitude],
      },
    });
  });

  socket.on("send-message", async (message) => {
    await axios.post(`${process.env.NEXT_BASE_URL}/api/chat/save`, message);
    io.to(message.roomId).emit("receive-message", message);
  });

  socket.on("join-room", (roomId) => {
    console.log("joined room: ", roomId);
    socket.join(roomId);
  });

  socket.on("disconnect", () => {
    console.log("user disconnected: ", socket.id);
  });
});

app.post("/notify", (req, res) => {
  const { event, data, socketId } = req.body;

  if (socketId) {
    io.to(socketId).emit(event, data);
  } else {
    io.emit(event, data);
  }

  return res.status(200).json({ message: "success" });
});

server.listen(PORT, () => {
  console.log(`listening on port ${PORT}`);
});
