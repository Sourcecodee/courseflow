const express = require("express");
const router = express.Router();
const { createUser, getAllUsers, getUser, loginUser, logoutUser, updateUser } = require("../controllers/auth.controller");
const { authenticateUser } = require("../middleware/authenticate");

router.post("/", createUser);

router.post("/login", authenticateUser, loginUser);

router.get("/", getAllUsers);

router.get("/:id", authenticateUser, getUser);

router.put("/:id", authenticateUser, updateUser);

router.post("/logout", authenticateUser, logoutUser);

module.exports = router;