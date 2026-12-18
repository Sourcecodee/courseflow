const express = require("express");
const router = express.Router();
const { createUser, getAllUsers, getUser, loginUser, logoutUser, updateUser } = require("../controllers/auth.controller");
const { authenticateUser } = require("../middleware/authenticate");

router.post("/", createUser);

router.post("/login", loginUser);

router.use(authenticateUser);
router.get("/", getAllUsers);

router.get("/:id", getUser);

router.put("/:id", updateUser);

router.post("/logout", logoutUser);

module.exports = router;