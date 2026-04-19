import { Router, Request, Response } from "express";
import LobbyController from "../services/lobby_controller";
import EndpointError from "../enums/endpoint_error";
import EventType from "../enums/event_type";

const router = Router();

const clientIp = (req: Request): string =>
  (req.ip || req.socket.remoteAddress || "unknown").toString();

router.get("/lobby/ban-status", (req: Request, res: Response) => {
  const expiry = LobbyController.getBanExpiry(clientIp(req));
  res.status(200).json({ banned: expiry !== null, expiry });
});

router.get("/lobby/events/:userID", (req: Request, res: Response) => {
  const userID = String(req.params.userID);
  const ip = clientIp(req);

  res.set({
    "Cache-Control": "no-cache",
    "Content-Type": "text/event-stream",
    "Connection": "keep-alive",
  });
  res.flushHeaders();

  let result;
  try {
    result = LobbyController.registerConnection(userID, ip, res);
  } catch {
    res.write(`event: error\n`);
    res.write(`data: ${JSON.stringify({ message: "user not found" })}\n\n`);
    res.end();
    return;
  }

  if (result.banned) {
    res.write(`event: ${EventType.LOBBY_BANNED}\n`);
    res.write(`data: ${JSON.stringify({ expiry: result.expiry })}\n\n`);
    res.end();
    return;
  }

  req.on("close", () => LobbyController.dropConnectionIfCurrent(userID, res));
  req.on("error", () => LobbyController.dropConnectionIfCurrent(userID, res));
});

router.post("/lobby/vote", (req: Request, res: Response) => {
  const { voterId, targetId } = req.body ?? {};
  if (!voterId || !targetId) {
    return res.status(400).json({ message: EndpointError.INVALID_INPUT });
  }
  try {
    const result = LobbyController.voteToBan(voterId, targetId);
    return res.status(200).json(result);
  } catch (error) {
    return res.status(400).json({
      message:
        error instanceof Error ? error.message : EndpointError.LOBBY_INVALID_TARGET,
    });
  }
});

router.post("/lobby/leave", (req: Request, res: Response) => {
  const { userId } = req.body ?? {};
  if (!userId) {
    return res.status(400).json({ message: EndpointError.INVALID_INPUT });
  }
  LobbyController.dropConnection(userId);
  return res.status(200).json({ ok: true });
});

export default router;
