import { Writable } from "stream";
import supertest from "supertest";
import winston from "winston";
import { prismaClient } from "../src/application/database";
import { logger } from "../src/application/logging";
import { web } from "../src/application/web";

describe("Query log", () => {
  const username = "test-logging";
  let output = "";
  const transport = new winston.transports.Stream({
    stream: new Writable({
      write(chunk, _encoding, callback) {
        output += chunk.toString();
        callback();
      },
    }),
  });

  // Prisma emits query events asynchronously
  const waitForLog = async (text: string) => {
    for (let i = 0; i < 100 && !output.includes(text); i++) {
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
    expect(output).toContain(text);
  };

  beforeEach(async () => {
    await prismaClient.user.deleteMany({ where: { username } });
    output = "";
    logger.add(transport);
  });

  afterEach(async () => {
    logger.remove(transport);
    await prismaClient.user.deleteMany({ where: { username } });
  });

  it("should not contain password hash or token", async () => {
    await supertest(web)
      .post("/api/users")
      .send({ username, password: "secret", name: "test", role: "test" })
      .expect(200);
    const login = await supertest(web)
      .post("/api/users/login")
      .send({ username, password: "secret" })
      .expect(200);
    const token = login.body.data.token;
    await supertest(web)
      .get("/api/users/current")
      .set("X-API-TOKEN", token)
      .expect(200);

    const user = await prismaClient.user.findUniqueOrThrow({
      where: { username },
    });

    await waitForLog("INSERT INTO");
    await waitForLog("UPDATE");
    await waitForLog('"token\\" = $1');
    expect(output).not.toContain(user.password);
    expect(output).not.toContain(token);
  });
});
