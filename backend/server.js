require("dotenv").config();
const express = require("express");
const http = require("http");
const cors = require("cors");
const { Server } = require("socket.io");

const authRoutes = require("./routes/auth");
const menuRoutes = require("./routes/menu");
const orderRoutes = require("./routes/orders");
const tableRoutes = require("./routes/tables");
const kotRoutes = require("./routes/kot");
const inventoryRoutes = require("./routes/inventory");
const reportRoutes = require("./routes/reports");
const customerRoutes = require("./routes/customers");
const settingsRoutes = require("./routes/settings");

const { authMiddleware } = require("./middleware/auth");
const errorHandler = require("./middleware/errorHandler");

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: "*", methods: ["GET", "POST"] },
});

app.use(cors());
app.use(express.json());

// Make io accessible in routes
app.set("io", io);

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/menu", authMiddleware, menuRoutes);
app.use("/api/orders", authMiddleware, orderRoutes);
app.use("/api/tables", authMiddleware, tableRoutes);
app.use("/api/kot", authMiddleware, kotRoutes);
app.use("/api/inventory", authMiddleware, inventoryRoutes);
app.use("/api/reports", authMiddleware, reportRoutes);
app.use("/api/customers", authMiddleware, customerRoutes);
app.use("/api/settings", authMiddleware, settingsRoutes);

app.get("/api/health", (req, res) => res.json({ status: "ok", ts: new Date() }));

app.use(errorHandler);

// Socket.IO for KOT real-time
io.on("connection", (socket) => {
  console.log("Client connected:", socket.id);
  socket.join("kitchen");

  socket.on("kot:status_update", (data) => {
    io.to("kitchen").emit("kot:updated", data);
  });

  socket.on("disconnect", () => {
    console.log("Client disconnected:", socket.id);
  });
});

const PORT = process.env.PORT || 4000;
server.listen(PORT, () => {
  console.log(`\n🚀 RestoPOS API running on port ${PORT}`);
  console.log(`📡 Socket.IO ready`);
});
