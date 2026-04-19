import { Response } from "express";
import LobbyController, { LOBBY_BAN_DURATION_MS } from "./lobby_controller";
import UserService from "./user_service";
import EventType from "../enums/event_type";

interface FakeResponse {
  written: string[];
  ended: boolean;
  write: (chunk: string) => boolean;
  end: () => void;
}

const makeResponse = (): FakeResponse => ({
  written: [],
  ended: false,
  write(chunk: string) {
    this.written.push(chunk);
    return true;
  },
  end() {
    this.ended = true;
  },
});

const registerUser = async (username: string, intro = "a".repeat(60)) => {
  const req = { body: { username, intro } } as never;
  return UserService.addUserWithRequest(req);
};

const eventNames = (res: FakeResponse): string[] =>
  res.written
    .filter((s) => s.startsWith("event:"))
    .map((s) => s.slice("event: ".length).trim());

const lastPayloadFor = (res: FakeResponse, eventName: string): unknown => {
  for (let i = res.written.length - 1; i >= 0; i--) {
    if (res.written[i].startsWith(`event: ${eventName}`) && i + 1 < res.written.length) {
      const dataLine = res.written[i + 1];
      return JSON.parse(dataLine.replace("data: ", "").trim());
    }
  }
  return undefined;
};

describe("LobbyController", () => {
  beforeEach(() => {
    LobbyController._resetForTests();
    UserService.usersOnline.clear();
  });

  afterAll(() => {
    LobbyController._resetForTests();
  });

  it("bans a connection when the IP is banned and does not register the user", () => {
    const user = { id: "user-1", username: "alice", intro: "a".repeat(60) };
    UserService.usersOnline.set(user.id, user);
    LobbyController["bansByIp"].set("1.2.3.4", Date.now() + 60_000);

    const res = makeResponse();
    const result = LobbyController.registerConnection(user.id, "1.2.3.4", res as unknown as Response);
    expect(result.banned).toBe(true);
    expect(LobbyController.hasMember(user.id)).toBe(false);
  });

  it("sends an initial LOBBY_USERS snapshot on register", async () => {
    const alice = await registerUser("alice");
    const res = makeResponse();
    LobbyController.registerConnection(alice.id, "10.0.0.1", res as unknown as Response);
    const names = eventNames(res);
    expect(names).toContain(EventType.LOBBY_USERS);
    expect(names).toContain(EventType.LOBBY_MY_VOTES);
  });

  it("broadcasts LOBBY_USER_JOINED to everyone else on join", async () => {
    const alice = await registerUser("alice");
    const bob = await registerUser("bobby");
    const aliceRes = makeResponse();
    const bobRes = makeResponse();

    LobbyController.registerConnection(alice.id, "10.0.0.1", aliceRes as unknown as Response);
    LobbyController.registerConnection(bob.id, "10.0.0.2", bobRes as unknown as Response);

    expect(eventNames(aliceRes)).toContain(EventType.LOBBY_USER_JOINED);
    expect(eventNames(bobRes)).not.toContain(EventType.LOBBY_USER_JOINED);
  });

  it("kicks a user with 1 vote when there are only 2 users in the room (ceil(2/2)=1)", async () => {
    const alice = await registerUser("alice");
    const bob = await registerUser("bobby");
    const aliceRes = makeResponse();
    const bobRes = makeResponse();
    LobbyController.registerConnection(alice.id, "10.0.0.1", aliceRes as unknown as Response);
    LobbyController.registerConnection(bob.id, "10.0.0.2", bobRes as unknown as Response);

    const result = LobbyController.voteToBan(alice.id, bob.id);
    expect(result.voted).toBe(true);
    expect(result.kicked).toBe(true);
    expect(LobbyController.hasMember(bob.id)).toBe(false);
    expect(LobbyController.isBanned("10.0.0.2")).toBe(true);
    expect(eventNames(bobRes)).toContain(EventType.LOBBY_BANNED);
  });

  it("needs 2 votes to kick when there are 3 users (ceil(3/2)=2)", async () => {
    const a = await registerUser("aaron");
    const b = await registerUser("beatriz");
    const c = await registerUser("carlos");
    const ra = makeResponse();
    const rb = makeResponse();
    const rc = makeResponse();
    LobbyController.registerConnection(a.id, "10.0.0.1", ra as unknown as Response);
    LobbyController.registerConnection(b.id, "10.0.0.2", rb as unknown as Response);
    LobbyController.registerConnection(c.id, "10.0.0.3", rc as unknown as Response);

    const first = LobbyController.voteToBan(a.id, c.id);
    expect(first.kicked).toBe(false);
    expect(LobbyController.hasMember(c.id)).toBe(true);

    const second = LobbyController.voteToBan(b.id, c.id);
    expect(second.kicked).toBe(true);
    expect(LobbyController.hasMember(c.id)).toBe(false);
    expect(LobbyController.isBanned("10.0.0.3")).toBe(true);
  });

  it("needs 3 votes to kick when there are 5 users (ceil(5/2)=3)", async () => {
    const ids: string[] = [];
    for (let i = 0; i < 5; i++) {
      const u = await registerUser(`user${i}`);
      ids.push(u.id);
      const res = makeResponse();
      LobbyController.registerConnection(u.id, `10.0.0.${10 + i}`, res as unknown as Response);
    }
    const [voter1, voter2, voter3, , target] = ids;

    expect(LobbyController.voteToBan(voter1, target).kicked).toBe(false);
    expect(LobbyController.voteToBan(voter2, target).kicked).toBe(false);
    expect(LobbyController.voteToBan(voter3, target).kicked).toBe(true);
  });

  it("toggles off when the same voter votes twice", async () => {
    const a = await registerUser("aaron");
    const b = await registerUser("beatriz");
    const c = await registerUser("carlos");
    const ra = makeResponse();
    const rb = makeResponse();
    const rc = makeResponse();
    LobbyController.registerConnection(a.id, "10.0.0.1", ra as unknown as Response);
    LobbyController.registerConnection(b.id, "10.0.0.2", rb as unknown as Response);
    LobbyController.registerConnection(c.id, "10.0.0.3", rc as unknown as Response);

    expect(LobbyController.voteToBan(a.id, c.id).voted).toBe(true);
    expect(LobbyController.voteToBan(a.id, c.id).voted).toBe(false);
    expect(LobbyController.hasMember(c.id)).toBe(true);
  });

  it("rejects self-voting", async () => {
    const a = await registerUser("aaron");
    const res = makeResponse();
    LobbyController.registerConnection(a.id, "10.0.0.1", res as unknown as Response);
    expect(() => LobbyController.voteToBan(a.id, a.id)).toThrow();
  });

  it("rejects votes from non-members", async () => {
    const a = await registerUser("aaron");
    const b = await registerUser("beatriz");
    const ra = makeResponse();
    LobbyController.registerConnection(a.id, "10.0.0.1", ra as unknown as Response);
    expect(() => LobbyController.voteToBan(b.id, a.id)).toThrow();
  });

  it("clears votes involving a member who drops out", async () => {
    const a = await registerUser("aaron");
    const b = await registerUser("beatriz");
    const c = await registerUser("carlos");
    const ra = makeResponse();
    const rb = makeResponse();
    const rc = makeResponse();
    LobbyController.registerConnection(a.id, "10.0.0.1", ra as unknown as Response);
    LobbyController.registerConnection(b.id, "10.0.0.2", rb as unknown as Response);
    LobbyController.registerConnection(c.id, "10.0.0.3", rc as unknown as Response);

    LobbyController.voteToBan(a.id, c.id);
    LobbyController.dropConnection(a.id);

    const snapshotForB = lastPayloadFor(rb, EventType.LOBBY_USERS);
    expect(Array.isArray(snapshotForB)).toBe(true);
    const vote = LobbyController.voteToBan(b.id, c.id);
    expect(vote.kicked).toBe(true);
  });

  it("clears expired bans via sweepExpiredBans", async () => {
    const alice = await registerUser("alice");
    const bob = await registerUser("bobby");
    const aliceRes = makeResponse();
    const bobRes = makeResponse();
    LobbyController.registerConnection(alice.id, "10.0.0.1", aliceRes as unknown as Response);
    LobbyController.registerConnection(bob.id, "10.0.0.2", bobRes as unknown as Response);
    LobbyController.voteToBan(alice.id, bob.id);
    expect(LobbyController.isBanned("10.0.0.2")).toBe(true);

    const bans: Map<string, number> = LobbyController["bansByIp"];
    bans.set("10.0.0.2", Date.now() - 1);
    LobbyController.sweepExpiredBans();
    expect(LobbyController.isBanned("10.0.0.2")).toBe(false);
  });

  it("uses a 15 minute default ban duration", () => {
    expect(LOBBY_BAN_DURATION_MS).toBe(15 * 60 * 1000);
  });

  it("rotates the room name only after the lobby is empty past the grace period", async () => {
    const alice = await registerUser("alice1");
    const bob = await registerUser("bobby1");
    const ra = makeResponse();
    const rb = makeResponse();
    LobbyController.registerConnection(alice.id, "10.0.0.1", ra as unknown as Response);
    LobbyController.registerConnection(bob.id, "10.0.0.2", rb as unknown as Response);

    const before = LobbyController.getCurrentRoomName();
    LobbyController.dropConnection(alice.id);
    expect(LobbyController.getCurrentRoomName()).toBe(before);
    LobbyController.dropConnection(bob.id);
    expect(LobbyController.getCurrentRoomName()).toBe(before);
    LobbyController._forceRotateForTests();
    expect(LobbyController.getCurrentRoomName()).not.toBe(before);
  });

  it("keeps the room name stable across a reconnect blip (close after new register)", async () => {
    const alice = await registerUser("alice9");
    const first = makeResponse();
    LobbyController.registerConnection(alice.id, "10.0.0.1", first as unknown as Response);
    const before = LobbyController.getCurrentRoomName();

    const second = makeResponse();
    LobbyController.registerConnection(alice.id, "10.0.0.1", second as unknown as Response);
    LobbyController.dropConnectionIfCurrent(alice.id, first as unknown as Response);

    expect(LobbyController.hasMember(alice.id)).toBe(true);
    expect(LobbyController.getCurrentRoomName()).toBe(before);
  });

  it("delivers the current room name only via SSE on connect", async () => {
    const alice = await registerUser("alice2");
    const res = makeResponse();
    LobbyController.registerConnection(alice.id, "10.0.0.1", res as unknown as Response);
    const names = eventNames(res);
    expect(names).toContain(EventType.LOBBY_ROOM);
    const payload = lastPayloadFor(res, EventType.LOBBY_ROOM) as { roomName: string };
    expect(payload.roomName).toMatch(/^jitchat-lobby-/);
  });

  it("writes the ban to storage when a user is kicked", async () => {
    const alice = await registerUser("alice3");
    const bob = await registerUser("bobby3");
    const ra = makeResponse();
    const rb = makeResponse();
    LobbyController.registerConnection(alice.id, "10.99.0.1", ra as unknown as Response);
    LobbyController.registerConnection(bob.id, "10.99.0.2", rb as unknown as Response);
    LobbyController.voteToBan(alice.id, bob.id);

    const storage = (await import("../app")).storageManager;
    const stored = storage.getKey("__lobby_bans") as Record<string, number>;
    expect(stored).toBeDefined();
    expect(stored["10.99.0.2"]).toBeGreaterThan(Date.now());
  });

  it("loads previously persisted bans on startup", async () => {
    const storage = (await import("../app")).storageManager;
    const expiry = Date.now() + 5 * 60_000;
    await storage.setKey("__lobby_bans", { "10.77.0.5": expiry });

    LobbyController._resetMemoryOnly();
    expect(LobbyController.isBanned("10.77.0.5")).toBe(false);
    LobbyController.loadBansFromStorage();
    expect(LobbyController.isBanned("10.77.0.5")).toBe(true);
  });
});
