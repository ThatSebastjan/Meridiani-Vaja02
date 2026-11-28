import type { AnswerGeometry } from "./geometry.js";

// Gradivo ob vprašanju z izbiro odgovora: klimogram, starostna piramida, profil prsti ali označeno območje
export type QuestionMedia =
  | {
      type: "climateChart";
      // Kraj se pokaže šele po odgovoru, ker bi sicer izdal podnebni tip
      place: string;
      // Povprečna mesečna temperatura (°C) in padavine (mm) od januarja do decembra
      temperature: number[];
      precipitation: number[];
    }
  | {
      type: "populationPyramid";
      // Deleži prebivalstva v odstotkih po starostnih skupinah, od najmlajše do najstarejše
      groups: { age: string; male: number; female: number }[];
    }
  | {
      type: "soilProfile";
      horizons: { code: string; depthCm: number; color: string }[];
      // Horizont, ki ga vprašanje označi (npr. »Kateri horizont je označen?«)
      highlighted?: string;
    }
  | {
      type: "mapHighlight";
      // Območje, ki je na zemljevidu označeno med vprašanjem
      geometry: AnswerGeometry;
    };

const isNumberList = (value: unknown, length: number) =>
  Array.isArray(value) && value.length === length && value.every((item) => typeof item === "number" && Number.isFinite(item));

const isHexColor = (value: unknown) => typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);

// Preverjanje gradiva v seedu, da napačni podatki ne pridejo do aplikacije
export const mediaError = (media: QuestionMedia): string | null => {
  switch (media.type) {
    case "climateChart":
      if (!media.place) return "klimogram nima kraja";
      if (!isNumberList(media.temperature, 12) || !isNumberList(media.precipitation, 12)) {
        return "klimogram potrebuje 12 temperatur in 12 vrednosti padavin";
      }
      if (media.precipitation.some((value) => value < 0)) return "padavine ne morejo biti negativne";
      return null;
    case "populationPyramid": {
      if (media.groups.length < 5) return "piramida potrebuje vsaj 5 starostnih skupin";
      const total = media.groups.reduce((sum, { male, female }) => sum + male + female, 0);
      // Zaokroženi deleži se seštejejo približno v 100 %
      if (Math.abs(total - 100) > 2) return `deleži piramide se seštejejo v ${total.toFixed(1)} %, ne 100 %`;
      return null;
    }
    case "soilProfile":
      if (media.horizons.length < 2) return "profil prsti potrebuje vsaj 2 horizonta";
      if (!media.horizons.every(({ color }) => isHexColor(color))) return "barva horizonta mora biti #rrggbb";
      if (media.highlighted && !media.horizons.some(({ code }) => code === media.highlighted)) {
        return `označeni horizont ${media.highlighted} ni v profilu`;
      }
      return null;
    case "mapHighlight":
      return media.geometry.coordinates.length > 0 ? null : "označeno območje nima koordinat";
  }
};
