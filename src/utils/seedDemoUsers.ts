const User = require("../models/User");
const bcrypt = require("bcrypt");

const demoUsers = [
  { email: "student@courseflow.io", fName: "Alex Johnson", role: "student" },
  { email: "instructor@courseflow.io", fName: "Sarah Mitchell", role: "instructor" },
  { email: "admin@courseflow.io", fName: "Jordan Blake", role: "admin" },
];

async function seedDemoUsers() {
  if (process.env.NODE_ENV === "production") return;

  const password = await bcrypt.hash("demo1234", 10);
  for (const demo of demoUsers) {
    const exists = await User.findOne({ email: demo.email });
    if (!exists) {
      await User.create({ ...demo, password });
    }
  }
}

export { seedDemoUsers };
