import { Router } from "express";
import { CONTINENTS, countriesGeoJson, isContinent } from "../countryShapes.js";

export const geoRouter = Router();

// Obrisi držav za zemljevid, po želji samo za eno celino
geoRouter.get("/", (req, res) => {
  const { continent } = req.query;
  if (continent !== undefined && !isContinent(continent)) {
    res.status(400).json({ error: `Parameter continent mora biti eden od: ${CONTINENTS.join(", ")}` });
    return;
  }

  // Podatki se spremenijo samo z novo različico strežnika, zato jih brskalnik lahko hrani
  res.set("Cache-Control", "public, max-age=3600");
  res.json(countriesGeoJson(continent));
});
