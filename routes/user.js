const { Router } = require("express");
const { getAllUsers, getUser } = require("../controllers/user");
const { protect } = require("../controllers/auth");

const router = Router();

router.use(protect);

router.get("/", getAllUsers);
router.get("/:id", getUser);

module.exports = router;
