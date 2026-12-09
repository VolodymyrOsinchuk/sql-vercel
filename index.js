require("dotenv").config();
const path = require("path");
const express = require("express");
const morgan = require("morgan");
const cookieParser = require("cookie-parser");
const helmet = require("helmet");

const sequelize = require("./db");
const authRoutes = require("./routes/auth");
const userRoutes = require("./routes/user");
const { notFound, errorHandler } = require("./middleware/errorHandler");

const REQUIRED_ENV = [
  "POSTGRES_URL",
  "JWT_SECRET",
  "JWT_EXPIRES_IN",
  "JWT_COOKIE_EXPIRES_IN",
];
const missingEnv = REQUIRED_ENV.filter((key) => !process.env[key]);
if (missingEnv.length > 0) {
  console.error(
    `Variables d'environnement manquantes : ${missingEnv.join(", ")}`,
  );
  process.exit(1);
}

const app = express();

app.use(helmet());
if (process.env.NODE_ENV !== "production") {
  app.use(morgan("dev"));
}
app.use(express.urlencoded({ extended: true, limit: "10kb" }));
app.use(express.json({ limit: "10kb" }));
app.use(cookieParser());
app.use(express.static(path.resolve(__dirname, "public")));

app.get("/", (req, res) => {
  res.json({ message: "API en ligne" });
});

app.get("/favicon.ico", (req, res) => {
  res.status(204).end();
});

app.get("/api/v1", (req, res) => {
  res.json({ message: "API en ligne" });
});

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/users", userRoutes);

app.use(notFound);
app.use(errorHandler);

const port = process.env.PORT || 5000;

const start = async () => {
  await sequelize.authenticate();
  console.log("DB is connected");

  app.listen(port, () => {
    console.log("Server listening on port " + port);
  });
};

start().catch((err) => {
  console.error("Impossible de démarrer le serveur :", err);
  process.exit(1);
});
