const { Router } = require("express");
const rateLimit = require("express-rate-limit");
const {
  register,
  login,
  logout,
  protect,
  changePassword,
} = require("../controllers/auth");

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { message: "Trop de tentatives. Réessayez dans quelques minutes." },
});

const router = Router();

router.post("/register", authLimiter, register);
router.post("/login", authLimiter, login);
router.get("/logout", logout);
router.patch("/password", authLimiter, protect, changePassword);

module.exports = router;
