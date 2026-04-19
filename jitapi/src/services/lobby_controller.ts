import { Response } from "express";
import uuid from "short-uuid";
import User from "../interfaces/user";
import UserService from "./user_service";
import EventType from "../enums/event_type";
import { storageManager } from "../app";

export const LOBBY_BAN_DURATION_MS = 15 * 60 * 1000;
export const LOBBY_BAN_SWEEP_INTERVAL_MS = 60 * 1000;
export const LOBBY_EMPTY_GRACE_MS = 30 * 1000;
const LOBBY_BANS_STORAGE_KEY = "__lobby_bans";
const LOBBY_ROOM_PREFIX = "jitchat-lobby-";

interface LobbyUserRecord {
  user: User;
  ip: string;
  joinedAt: number;
}

const generateRoomName = () => `${LOBBY_ROOM_PREFIX}${uuid.generate()}`;

export default class LobbyController {
  private static members: Map<string, LobbyUserRecord> = new Map();
  private static sseResponses: Map<string, Response> = new Map();
  private static votesByTarget: Map<string, Set<string>> = new Map();
  private static bansByIp: Map<string, number> = new Map();
  private static sweepHandle: NodeJS.Timeout | null = null;
  private static emptyRotationTimer: NodeJS.Timeout | null = null;
  private static bansLoaded = false;
  private static currentRoomName: string = generateRoomName();

  public static loadBansFromStorage = () => {
    if (this.bansLoaded) return;
    this.bansLoaded = true;
    try {
      const stored = storageManager.getKey(LOBBY_BANS_STORAGE_KEY);
      if (!stored || typeof stored !== "object") return;
      const now = Date.now();
      for (const [ip, expiry] of Object.entries(stored)) {
        const expiryNum = Number(expiry);
        if (Number.isFinite(expiryNum) && expiryNum > now) {
          this.bansByIp.set(ip, expiryNum);
        }
      }
    } catch {
      // ignore corrupt state; start clean
    }
  };

  private static persistBans = () => {
    const obj: Record<string, number> = {};
    for (const [ip, expiry] of this.bansByIp) obj[ip] = expiry;
    storageManager.setKey(LOBBY_BANS_STORAGE_KEY, obj).catch(() => undefined);
  };

  public static startBanSweep = () => {
    this.loadBansFromStorage();
    if (this.sweepHandle) return;
    this.sweepHandle = setInterval(
      () => this.sweepExpiredBans(),
      LOBBY_BAN_SWEEP_INTERVAL_MS,
    );
  };

  public static stopBanSweep = () => {
    if (this.sweepHandle) {
      clearInterval(this.sweepHandle);
      this.sweepHandle = null;
    }
  };

  public static sweepExpiredBans = () => {
    const now = Date.now();
    let changed = false;
    for (const [ip, expiry] of this.bansByIp) {
      if (expiry <= now) {
        this.bansByIp.delete(ip);
        changed = true;
      }
    }
    if (changed) this.persistBans();
  };

  public static getBanExpiry = (ip: string): number | null => {
    const expiry = this.bansByIp.get(ip);
    if (!expiry) return null;
    if (expiry <= Date.now()) {
      this.bansByIp.delete(ip);
      this.persistBans();
      return null;
    }
    return expiry;
  };

  public static isBanned = (ip: string): boolean =>
    this.getBanExpiry(ip) !== null;

  public static getPublicUsers = (): User[] =>
    Array.from(this.members.values()).map((m) => ({
      id: m.user.id,
      username: m.user.username,
      intro: m.user.intro,
    }));

  public static getMemberCount = (): number => this.members.size;

  public static hasMember = (userId: string): boolean =>
    this.members.has(userId);

  public static getVotesCastBy = (voterId: string): string[] => {
    const out: string[] = [];
    for (const [target, voters] of this.votesByTarget) {
      if (voters.has(voterId)) out.push(target);
    }
    return out;
  };

  public static getCurrentRoomName = (): string => this.currentRoomName;

  private static rotateRoomName = () => {
    this.currentRoomName = generateRoomName();
  };

  private static cancelPendingRotation = () => {
    if (this.emptyRotationTimer) {
      clearTimeout(this.emptyRotationTimer);
      this.emptyRotationTimer = null;
    }
  };

  private static scheduleRotationIfEmpty = () => {
    if (this.members.size !== 0) return;
    this.cancelPendingRotation();
    this.emptyRotationTimer = setTimeout(() => {
      this.emptyRotationTimer = null;
      if (this.members.size === 0) {
        this.rotateRoomName();
      }
    }, LOBBY_EMPTY_GRACE_MS);
  };

  public static registerConnection = (
    userId: string,
    ip: string,
    res: Response,
  ): { banned: true; expiry: number } | { banned: false; user: User } => {
    this.loadBansFromStorage();

    const banExpiry = this.getBanExpiry(ip);
    if (banExpiry !== null) {
      return { banned: true, expiry: banExpiry };
    }

    const user = UserService.getUserWithUUID(userId);
    if (!user) {
      throw new Error("user not found");
    }

    this.dropConnection(userId);
    this.cancelPendingRotation();

    const record: LobbyUserRecord = {
      user: { id: user.id, username: user.username, intro: user.intro },
      ip,
      joinedAt: Date.now(),
    };
    this.members.set(userId, record);
    this.sseResponses.set(userId, res);

    this.sendTo(userId, EventType.LOBBY_ROOM, {
      roomName: this.currentRoomName,
    });
    this.sendTo(userId, EventType.LOBBY_USERS, this.getPublicUsers());
    this.sendTo(userId, EventType.LOBBY_MY_VOTES, this.getVotesCastBy(userId));
    this.broadcastExcept(userId, EventType.LOBBY_USER_JOINED, record.user);

    return { banned: false, user: record.user };
  };

  public static dropConnection = (userId: string) => {
    const existed = this.members.has(userId);
    this.clearVotesInvolving(userId);
    this.members.delete(userId);
    this.closeSse(userId);
    if (existed) {
      this.broadcast(EventType.LOBBY_USER_LEFT, { id: userId });
    }
    this.scheduleRotationIfEmpty();
  };

  public static dropConnectionIfCurrent = (userId: string, res: Response) => {
    if (this.sseResponses.get(userId) === res) {
      this.dropConnection(userId);
    }
  };

  public static voteToBan = (
    voterId: string,
    targetId: string,
  ): { voted: boolean; kicked: boolean } => {
    if (voterId === targetId) {
      throw new Error("cannot vote for yourself");
    }
    const voter = this.members.get(voterId);
    const target = this.members.get(targetId);
    if (!voter || !target) {
      throw new Error("voter or target not in lobby");
    }

    let voters = this.votesByTarget.get(targetId);
    if (!voters) {
      voters = new Set();
      this.votesByTarget.set(targetId, voters);
    }

    let voted: boolean;
    let eventType: EventType;
    if (voters.has(voterId)) {
      voters.delete(voterId);
      voted = false;
      eventType = EventType.LOBBY_USER_UNVOTED;
    } else {
      voters.add(voterId);
      voted = true;
      eventType = EventType.LOBBY_USER_VOTED;
    }

    this.broadcast(eventType, {
      voterId,
      targetId,
      voterName: voter.user.username,
      targetName: target.user.username,
    });

    const threshold = Math.ceil(this.members.size / 2);
    if (voters.size >= threshold) {
      this.kickUser(targetId);
      return { voted, kicked: true };
    }

    return { voted, kicked: false };
  };

  private static kickUser = (userId: string) => {
    const record = this.members.get(userId);
    if (!record) return;

    const expiry = Date.now() + LOBBY_BAN_DURATION_MS;
    this.bansByIp.set(record.ip, expiry);
    this.persistBans();

    this.sendTo(userId, EventType.LOBBY_BANNED, { expiry });
    this.broadcastExcept(userId, EventType.LOBBY_USER_KICKED, {
      id: userId,
      username: record.user.username,
    });

    this.clearVotesInvolving(userId);
    this.members.delete(userId);
    this.closeSse(userId);

    this.scheduleRotationIfEmpty();
  };

  private static clearVotesInvolving = (userId: string) => {
    this.votesByTarget.delete(userId);
    for (const voters of this.votesByTarget.values()) {
      voters.delete(userId);
    }
  };

  private static closeSse = (userId: string) => {
    const res = this.sseResponses.get(userId);
    if (res) {
      try {
        res.end();
      } catch {
        // ignore
      }
      this.sseResponses.delete(userId);
    }
  };

  private static sendTo = (userId: string, event: EventType, data: unknown) => {
    const res = this.sseResponses.get(userId);
    if (!res) return;
    this.writeEvent(res, event, data);
  };

  private static broadcast = (event: EventType, data: unknown) => {
    for (const [, res] of this.sseResponses) {
      this.writeEvent(res, event, data);
    }
  };

  private static broadcastExcept = (
    exceptUserId: string,
    event: EventType,
    data: unknown,
  ) => {
    for (const [id, res] of this.sseResponses) {
      if (id === exceptUserId) continue;
      this.writeEvent(res, event, data);
    }
  };

  private static writeEvent = (
    res: Response,
    event: EventType,
    data: unknown,
  ) => {
    try {
      res.write(`event: ${event}\n`);
      res.write(`data: ${JSON.stringify(data)}\n\n`);
    } catch {
      // ignore dead connections
    }
  };

  public static _resetForTests = () => {
    this.stopBanSweep();
    this.cancelPendingRotation();
    this.members.clear();
    this.sseResponses.clear();
    this.votesByTarget.clear();
    this.bansByIp.clear();
    this.bansLoaded = false;
    this.currentRoomName = generateRoomName();
    storageManager.setKey(LOBBY_BANS_STORAGE_KEY, {}).catch(() => undefined);
  };

  public static _resetMemoryOnly = () => {
    this.cancelPendingRotation();
    this.members.clear();
    this.sseResponses.clear();
    this.votesByTarget.clear();
    this.bansByIp.clear();
    this.bansLoaded = false;
  };

  public static _forceRotateForTests = () => {
    this.cancelPendingRotation();
    if (this.members.size === 0) this.rotateRoomName();
  };
}
