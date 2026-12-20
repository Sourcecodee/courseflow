require("dotenv").config();
const mongoose = require("mongoose");

const db = mongoose.connect(process.env.MONGODB_URI || "mongodb://localhost/courseflow");

const app = require("./app");
const { seedDemoUsers } = require("./utils/seedDemoUsers");

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  db
    .then(async () => {
      console.log("Connected to MongoDB");
      await seedDemoUsers();
      console.log("Demo accounts ready (student / instructor / admin @courseflow.io — password: demo1234)");
    })
    .catch((error: any) => {
      console.error("Error connecting to MongoDB:", error);
    });
  console.log(`CourseFlow API running on port ${PORT}`);
});