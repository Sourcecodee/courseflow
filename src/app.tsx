const express = require("express");
const cors = require("cors");
const session = require("express-session");
const authRoutes = require("./routes/auth");
const { requestId } = require("./middleware/requestId");

const app = express();
app.set("trust proxy", false);
app.use(requestId);

const sessionSecret = process.env.SESSION_SECRET;

if (!sessionSecret) {
  throw new Error("SESSION_SECRET must be configured");
}

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(
  cors({
    origin: "http://localhost:5173",
    credentials: true,
    exposedHeaders: ["X-Request-Id"],
  })
);

app.use(
  session({
    name: "courseflow.sid",
    secret: sessionSecret,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 24 * 60 * 60 * 1000,
    },
  })
);

app.use("/api/auth", authRoutes);

app.use("/api/audit", require("./routes/audit"));

app.use("/api/courses", require("./routes/courseRoute"));

app.use("/api", require("./routes/learning"));

app.get("/api/health", (req: any, res: any) => {
  res.status(200).json({
    success: true,
    message: "CourseFlow API is running",
  });
});

module.exports = app;