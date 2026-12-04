import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

// Integracijski testi celotnega API-ja z bazo. Tečejo samo, ko je nastavljen TEST_DATABASE_URL,
// npr. TEST_DATABASE_URL=postgres://meridiani:meridiani@localhost:5434/meridiani npm test
// Baza mora biti migrirana in napolnjena (npm run db:migrate && npm run db:seed).
const databaseUrl = process.env.TEST_DATABASE_URL;

describe.skipIf(!databaseUrl)("API z bazo", () => {
  let server: Server;
  let baseUrl: string;
  let token: string;

  const call = async (path: string, init: { method?: string; body?: unknown; auth?: boolean } = {}) => {
    const response = await fetch(`${baseUrl}${path}`, {
      method: init.method ?? (init.body ? "POST" : "GET"),
      headers: {
        "Content-Type": "application/json",
        ...(init.auth ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: init.body ? JSON.stringify(init.body) : undefined,
    });
    return { status: response.status, body: await response.json() };
  };

  beforeAll(async () => {
    process.env.DATABASE_URL = databaseUrl;
    process.env.JWT_SECRET ??= "testni-kljuc-za-integracijske-teste-1234";
    const { app } = await import("../app.js");
    server = app.listen(0);
    baseUrl = `http://localhost:${(server.address() as AddressInfo).port}/api`;

    // Vsak zagon testov ustvari svojega uporabnika, da testi ne vplivajo drug na drugega
    const username = `test${Date.now()}`;
    const registered = await call("/auth/register", {
      body: { email: `${username}@primer.si`, username, password: "testnogeslo" },
    });
    expect(registered.status).toBe(201);
    token = registered.body.token;
  });

  afterAll(async () => {
    server?.close();
    const { pool } = await import("../db/index.js");
    await pool.end();
  });

  it("vrne sklope učnega načrta z vprašanji", async () => {
    const { status, body } = await call("/topics");
    expect(status).toBe(200);
    const topicIds = body.flatMap((theme: { topics: { id: string }[] }) => theme.topics.map(({ id }) => id));
    expect(topicIds).toContain("evropa-okvir");
    expect(topicIds).toContain("slovenija-vodovje");
  });

  it("vprašanja ne izdajo pravilnega odgovora", async () => {
    const { body } = await call("/questions?topic=fizicna-podnebje");
    for (const question of body) {
      expect(question).not.toHaveProperty("lng");
      expect(question).not.toHaveProperty("answer");
      if (question.media?.type === "climateChart") expect(question.media.place).toBe("");
    }
  });

  it("pri preverjanju znanja ne pošlje namigov", async () => {
    const { body } = await call("/questions?topic=fizicna-podnebje&mode=exam");
    expect(body.every(({ hint }: { hint: string }) => hint === "")).toBe(true);
  });

  it("brez prijave zavrne osebne podatke", async () => {
    expect((await call("/me/progress")).status).toBe(401);
    expect((await call("/review")).status).toBe(401);
  });

  it("odigrana igra se pokaže v zgodovini, napredku, ponavljanju in značkah", async () => {
    const session = await call("/sessions", { body: { topicId: "evropa-okvir", category: "rivers" }, auth: true });
    expect(session.status).toBe(201);
    const sessionId = session.body.id;

    // Dunaj je ob Donavi, Lizbona pa ne
    const correct = await call("/questions/check", {
      body: { questionId: 8001, answer: { lng: 16.37, lat: 48.21 }, sessionId },
      auth: true,
    });
    expect(correct.body).toMatchObject({ answerKind: "line", correctness: "yes", recorded: true });
    const wrong = await call("/questions/check", {
      body: { questionId: 8003, answer: { lng: -9.14, lat: 38.72 }, sessionId },
      auth: true,
    });
    expect(wrong.body.correctness).toBe("no");

    // Ponovna oddaja istega vprašanja ne šteje dvakrat
    await call("/questions/check", { body: { questionId: 8001, answer: { lng: 16.37, lat: 48.21 }, sessionId }, auth: true });

    const finished = await call(`/sessions/${sessionId}/finish`, { method: "POST", auth: true });
    expect(finished.body).toMatchObject({ correctCount: 1, answerCount: 2 });
    // Napačen odgovor prinese nekaj točk glede na razdaljo, pravilen pa 1000
    expect(finished.body.points).toBeGreaterThanOrEqual(1000);
    expect(finished.body.points).toBeLessThan(1100);

    const history = await call("/me/history", { auth: true });
    expect(history.body[0]).toMatchObject({ id: sessionId, topicName: "Geografski okvir Evrope" });

    const progress = await call("/me/progress", { auth: true });
    expect(progress.body.answeredCount).toBe(2);
    expect(progress.body.correctCount).toBe(1);

    // Napačno odgovorjen Ren čaka na ponovitev
    const review = await call("/review", { auth: true });
    expect(review.body.map(({ id }: { id: number }) => id)).toEqual([8003]);

    const achievements = await call("/me/achievements", { auth: true });
    expect(achievements.body.streak).toMatchObject({ current: 1, playedToday: true });
    expect(achievements.body.badges.find(({ id }: { id: string }) => id === "prvi-korak").earned).toBe(true);
  });

  it("vprašanje z izbiro sprejme samo izbiro", async () => {
    const wrongShape = await call("/questions/check", { body: { questionId: 20001, answer: { lng: 1, lat: 1 } } });
    expect(wrongShape.status).toBe(400);
    const answer = await call("/questions/check", { body: { questionId: 20001, choice: "Zmerno celinsko podnebje" } });
    expect(answer.body).toMatchObject({ correctness: "yes", correctChoice: "Zmerno celinsko podnebje", place: "Ljubljana" });
  });

  it("dnevni izziv je ob dveh klicih enak", async () => {
    const first = await call("/daily");
    const second = await call("/daily");
    expect(first.body.questions).toHaveLength(5);
    expect(second.body.questions.map(({ id }: { id: number }) => id)).toEqual(
      first.body.questions.map(({ id }: { id: number }) => id),
    );
  });
});
