const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/user");
const { AppError, catchAsync } = require("../middleware/errorHandler");

const SALT_ROUNDS = 12;
const MIN_PASSWORD_LENGTH = 8;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const isNonEmptyString = (value) =>
  typeof value === "string" && value.trim() !== "";

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN,
  });

const createSendToken = (user, res) => {
  const token = signToken(user.id);
  const cookieExpiresInDays = Number(process.env.JWT_COOKIE_EXPIRES_IN);

  res.cookie("jwt", token, {
    expires: new Date(Date.now() + cookieExpiresInDays * 24 * 60 * 60 * 1000),
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });

  res.status(200).json({ token });
};

exports.register = catchAsync(async (req, res) => {
  const { name, email, password } = req.body;

  if (!isNonEmptyString(email) || !isNonEmptyString(password)) {
    throw new AppError("Email et mot de passe requis.", 400);
  }
  if (!EMAIL_REGEX.test(email)) {
    throw new AppError("Adresse email invalide.", 400);
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new AppError(
      `Le mot de passe doit contenir au moins ${MIN_PASSWORD_LENGTH} caractères.`,
      400,
    );
  }

  const existing = await User.findOne({ where: { email }, attributes: ["id"] });
  if (existing) {
    throw new AppError(`User with email '${email}' already exist`, 400);
  }

  const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
  const newUser = await User.create({ name, email, password: hashedPassword });

  const safeUser = newUser.toJSON();
  delete safeUser.password;

  res.status(201).json(safeUser);
});

exports.login = catchAsync(async (req, res) => {
  const { email, password } = req.body;

  if (!isNonEmptyString(email) || !isNonEmptyString(password)) {
    throw new AppError("Veuillez saisir un email et un mot de passe.", 400);
  }

  const user = await User.findOne({ where: { email } });
  const isValid =
    Boolean(user?.password) && (await bcrypt.compare(password, user.password));

  if (!isValid) {
    throw new AppError("Email ou mot de passe incorrect.", 401);
  }

  createSendToken(user, res);
});

exports.logout = (req, res) => {
  res.clearCookie("jwt", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });
  res.status(200).json({ message: "success logout" });
};

exports.protect = catchAsync(async (req, res, next) => {
  const token = req.cookies.jwt;
  if (!token) {
    throw new AppError(
      "Vous n'êtes pas connecté. Veuillez vous connecter.",
      401,
    );
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    throw new AppError("Session invalide ou expirée.", 401);
  }

  const currentUser = await User.findByPk(decoded.id, {
    attributes: { exclude: ["password"] },
  });
  if (!currentUser) {
    throw new AppError("L'utilisateur de ce token n'existe plus.", 401);
  }

  req.user = currentUser;
  res.locals.user = currentUser;
  next();
});

// À utiliser après `protect`. Non appliqué pour l'instant.
// Exemple : router.delete("/:id", protect, restrictTo("admin"), deleteUser);
exports.restrictTo =
  (...roles) =>
  (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return next(new AppError("Action non autorisée.", 403));
    }
    next();
  };

exports.changePassword = catchAsync(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  if (!isNonEmptyString(currentPassword) || !isNonEmptyString(newPassword)) {
    throw new AppError(
      "Mot de passe actuel et nouveau mot de passe requis.",
      400,
    );
  }
  if (newPassword.length < MIN_PASSWORD_LENGTH) {
    throw new AppError(
      `Le nouveau mot de passe doit contenir au moins ${MIN_PASSWORD_LENGTH} caractères.`,
      400,
    );
  }
  if (newPassword === currentPassword) {
    throw new AppError(
      "Le nouveau mot de passe doit être différent de l'actuel.",
      400,
    );
  }

  // `req.user` vient de `protect`, qui exclut le hash : on le recharge ici
  const user = await User.findByPk(req.user.id);
  const isCurrentValid = await bcrypt.compare(currentPassword, user.password);
  if (!isCurrentValid) {
    throw new AppError("Mot de passe actuel incorrect.", 400);
  }

  user.password = await bcrypt.hash(newPassword, SALT_ROUNDS);
  await user.save();

  res.status(200).json({ message: "Mot de passe modifié avec succès." });
});
