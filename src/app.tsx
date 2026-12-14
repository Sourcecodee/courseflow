const express = require("express");
const cors = require("cors");
const authRoutes = require("./routes/auth");

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(
  cors({
    origin: "http://localhost:5173",
    credentials: true,
  })
);

app.use("/api/auth", authRoutes);

app.get("/api/health", (req: any, res: any) => {
  res.status(200).json({
    success: true,
    message: "CourseFlow API is running",
  });
});

module.exports = app;