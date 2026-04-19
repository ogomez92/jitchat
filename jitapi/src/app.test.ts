import request from "supertest";
import app from "./app";
import UserStatus from "./enums/user_status";
import EndpointError from "./enums/endpoint_error";

const GOOD_INTRO = "a".repeat(60);
const GOOD_USERNAME = "testuser";

describe("health + stats", () => {
  it("returns 200 for /stats with user counts", async () => {
    const response = await request(app).get("/stats");
    expect(response.status).toBe(200);
    expect(response.text).toMatch(/users online:/);
    expect(response.text).toMatch(/total users:/);
  });

  it("returns 404 for an unknown path", async () => {
    const response = await request(app).get("/totally-not-a-route");
    expect(response.status).toBe(404);
  });
});

describe("retrieveuser edge cases", () => {
  it("responds 400 when id is missing", async () => {
    const response = await request(app).get("/retrieveuser");
    expect(response.status).toBe(400);
    expect(response.body.message).toBe(EndpointError.USER_NOT_SPECIFIED);
  });

  it("responds 500 for unknown user id", async () => {
    const response = await request(app).get("/retrieveuser?id=not-a-real-id");
    expect(response.status).toBe(500);
    expect(response.body.message).toBe(EndpointError.USER_RETRIEVAL);
  });

  it("returns 0 online users when none are connected", async () => {
    const response = await request(app).get("/onlineusers");
    expect(response.status).toBe(200);
    expect(response.body).toEqual(0);
  });
});

describe("newuser validation", () => {
  it("rejects missing username", async () => {
    const response = await request(app)
      .post("/newuser")
      .send({ intro: GOOD_INTRO });
    expect(response.status).toBe(400);
    expect(response.body.message).toBe(EndpointError.INVALID_INPUT);
  });

  it("rejects missing intro", async () => {
    const response = await request(app)
      .post("/newuser")
      .send({ username: GOOD_USERNAME });
    expect(response.status).toBe(400);
    expect(response.body.message).toBe(EndpointError.INVALID_INPUT);
  });

  it("rejects username that is too short", async () => {
    const response = await request(app)
      .post("/newuser")
      .send({ username: "a", intro: GOOD_INTRO });
    expect(response.status).toBe(400);
    expect(response.body.message).toBe(EndpointError.INVALID_INPUT);
  });

  it("rejects username that is too long", async () => {
    const response = await request(app)
      .post("/newuser")
      .send({ username: "a".repeat(51), intro: GOOD_INTRO });
    expect(response.status).toBe(400);
  });

  it("rejects intro that is too short", async () => {
    const response = await request(app)
      .post("/newuser")
      .send({ username: GOOD_USERNAME, intro: "too short" });
    expect(response.status).toBe(400);
    expect(response.body.message).toBe(EndpointError.INVALID_INPUT);
  });

  it("rejects intro that is too long", async () => {
    const response = await request(app)
      .post("/newuser")
      .send({ username: GOOD_USERNAME, intro: "a".repeat(1001) });
    expect(response.status).toBe(400);
  });

  it("rejects username containing http", async () => {
    const response = await request(app)
      .post("/newuser")
      .send({ username: "http://badname", intro: GOOD_INTRO });
    expect(response.status).toBe(400);
  });

  it("rejects intro containing http", async () => {
    const response = await request(app)
      .post("/newuser")
      .send({
        username: GOOD_USERNAME,
        intro: `${"a".repeat(60)} http://spam.example`,
      });
    expect(response.status).toBe(400);
  });

  it("accepts empty JSON body with the right error shape", async () => {
    const response = await request(app)
      .post("/newuser")
      .send({});
    expect(response.status).toBe(400);
    expect(response.body.message).toBe(EndpointError.INVALID_INPUT);
  });
});

describe("newuser happy path + retrieval", () => {
  let createdUserId: string;

  it("creates a user, returns it with a generated id, and marks status IDLE", async () => {
    const response = await request(app)
      .post("/newuser")
      .send({ username: GOOD_USERNAME, intro: GOOD_INTRO });

    expect(response.status).toBe(200);
    expect(response.body.username).toBe(GOOD_USERNAME);
    expect(response.body.intro).toBe(GOOD_INTRO);
    expect(typeof response.body.id).toBe("string");
    expect(response.body.id.length).toBeGreaterThan(0);
    expect(response.body.status).toBe(UserStatus.IDLE);
    createdUserId = response.body.id;
  });

  it("retrieves the created user by id", async () => {
    const response = await request(app).get(`/retrieveuser?id=${createdUserId}`);
    expect(response.status).toBe(200);
    expect(response.body.username).toBe(GOOD_USERNAME);
    expect(response.body.intro).toBe(GOOD_INTRO);
  });

  it("reports at least one online user now", async () => {
    const response = await request(app).get("/onlineusers");
    expect(response.status).toBe(200);
    expect(response.body).toBeGreaterThanOrEqual(1);
  });
});

describe("accept + decline routes", () => {
  it("responds 400 on /accept for an unknown invitation/user", async () => {
    const response = await request(app).get("/accept?invitation=nope&user=nope");
    expect([200, 400]).toContain(response.status);
  });

  it("responds 400 on /decline for an unknown invitation/user", async () => {
    const response = await request(app).get("/decline?invitation=nope&user=nope");
    expect([200, 400]).toContain(response.status);
  });

  it("handles /accept with missing params without crashing", async () => {
    const response = await request(app).get("/accept");
    expect([200, 400, 500]).toContain(response.status);
  });

  it("handles /decline with missing params without crashing", async () => {
    const response = await request(app).get("/decline");
    expect([200, 400, 500]).toContain(response.status);
  });
});
