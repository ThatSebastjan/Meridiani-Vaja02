import "dotenv/config";
import cors from "cors";
import express, { type ErrorRequestHandler } from "express";
import { achievementsRouter, dailyRouter } from "./routes/achievements.js";
import { authRouter } from "./routes/auth.js";
import { countryGuessRouter } from "./routes/countryGuess.js";
import { geoRouter } from "./routes/geo.js";
import { questionsRouter } from "./routes/questions.js";
import { reviewRouter } from "./routes/review.js";
import { meRouter, sessionsRouter } from "./routes/sessions.js";
import { topicsRouter } from "./routes/topics.js";

const port = Number(process.env.PORT ?? 8080);

const app = express();

app.use(cors({ origin: process.env.CORS_ORIGIN ?? "http://localhost:3000" }));
app.use(express.json());

app.use("/api/auth", authRouter);
app.use("/api/questions", questionsRouter);
app.use("/api/topics", topicsRouter);
app.use("/api/sessions", sessionsRouter);
app.use("/api/me", meRouter);
app.use("/api/review", reviewRouter);
app.use("/api/daily", dailyRouter);
app.use("/api/me/achievements", achievementsRouter);
app.use("/api/country-guess", countryGuessRouter);
app.use("/api/geojson", geoRouter);

const handleError: ErrorRequestHandler = (error, _req, res, _next) => {
  // Napake odjemalca, npr. neveljaven JSON, imajo status že nastavljen
  const status = error.status ?? 500;
  if (status >= 500) {
    console.error(error);
  }
  res.status(status).json({ error: status >= 500 ? "Napaka na strežniku" : error.message });
};

app.use(handleError);

app.listen(port, () => {
  console.log(`API teče na http://localhost:${port}/api`);
});
