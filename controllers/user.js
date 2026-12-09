const User = require("../models/user");
const { AppError, catchAsync } = require("../middleware/errorHandler");

const publicAttributes = { exclude: ["password"] };

exports.getAllUsers = catchAsync(async (req, res) => {
  const users = await User.findAll({ attributes: publicAttributes });
  res.status(200).json(users);
});

exports.getUser = catchAsync(async (req, res) => {
  const { id } = req.params;

  if (!/^\d+$/.test(id)) {
    throw new AppError("Identifiant utilisateur invalide.", 400);
  }

  const user = await User.findByPk(id, { attributes: publicAttributes });
  if (!user) {
    throw new AppError("Utilisateur introuvable.", 404);
  }

  res.status(200).json(user);
});
