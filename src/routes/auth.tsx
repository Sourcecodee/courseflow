const express = require("express");
const router = express.Router();
const { createUser, getAllUsers, getUser, loginUser, logoutUser, updateUser } = require("../controllers/auth.controller");
const { authenticateUser } = require("../middleware/authenticate");
const { allowedTo } = require("../middleware/allowedTo");

router.post("/", createUser);

router.post("/login", loginUser);

router.use(authenticateUser);
router.get("/", allowedTo("admin"), getAllUsers);

router.get("/:id", getUser);

router.put("/:id", allowedTo("admin"), updateUser);

router.post("/logout", logoutUser);

module.exports = router;