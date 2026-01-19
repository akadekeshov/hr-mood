import { createServer } from "http";
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { Server } from "socket.io";
import authRoutes from "./routes/auth";
import moodRoutes from "./routes/mood";
import hrRoutes from "./routes/hr";
import jwt from "jsonwebtoken";

dotenv.config();

const app = express();
const httpServer = createServer(app);

const origin = process.env.WEB_ORIGIN || "http://localhost:3000";
const allowedOrigins = (process.env.WEB_ORIGINS || origin)
  .split(",")
  .map((value) => value.trim())
  .filter(Boolean);

const corsOptions = {
  origin: (requestOrigin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
    if (!requestOrigin || allowedOrigins.includes(requestOrigin)) {
      return callback(null, true);
    }
    return callback(new Error("Not allowed by CORS"));
  },
  credentials: true
};

app.use(cors(corsOptions));
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/auth", authRoutes);
app.use("/mood", moodRoutes);
app.use("/hr", hrRoutes);

const io = new Server(httpServer, {
  cors: { origin: allowedOrigins, credentials: true }
});

io.use((socket, next) => {
  const token = socket.handshake.auth?.token;
  if (!token) return next(new Error("Unauthorized"));
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET || "dev_jwt_secret") as {
      id: string;
      role: string;
      email: string;
    };
    if (payload.role === "HR") {
      socket.join("hr");
    }
    socket.data.user = payload;
    next();
  } catch {
    next(new Error("Unauthorized"));
  }
});

io.on("connection", (socket) => {
  socket.emit("connected", { ok: true });
});

app.set("io", io);

const port = Number(process.env.PORT || 4000);
httpServer.listen(port, () => {
  console.log(`API listening on ${port}`);
});
