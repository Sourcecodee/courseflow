require("dotenv").config();
const mongoose = require("mongoose");

const db = mongoose.connect(process.env.MONGODB_URI || "mongodb://localhost/courseflow");

const app = require("./app");

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  db
    .then(() => {
      console.log("Connected to MongoDB");
    })
    .catch((error: any) => {
      console.error("Error connecting to MongoDB:", error);
    });
  console.log(`CourseFlow API running on port ${PORT}`);
});
