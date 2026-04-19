import EventType from '@src/enums/event_type';
import JitchatAPIService from '@src/services/jitchat_api_service';
import User from '@src/interfaces/user';

export interface VoteEventPayload {
  voterId: string;
  targetId: string;
  voterName: string;
  targetName: string;
}

export interface KickEventPayload {
  id: string;
  username: string;
}

export interface LobbyEventHandlers {
  onRoom?: (roomName: string) => void;
  onUsers?: (users: User[]) => void;
  onUserJoined?: (user: User) => void;
  onUserLeft?: (payload: { id: string }) => void;
  onUserKicked?: (payload: KickEventPayload) => void;
  onUserVoted?: (payload: VoteEventPayload) => void;
  onUserUnvoted?: (payload: VoteEventPayload) => void;
  onMyVotes?: (targetIds: string[]) => void;
  onBanned?: (payload: { expiry: number }) => void;
  onError?: () => void;
}

export default class LobbyEventManager {
  private eventSource: EventSource | undefined;
  private handlers: LobbyEventHandlers = {};
  private userID: string;

  constructor(userID: string) {
    this.userID = userID;
  }

  public setHandlers = (handlers: LobbyEventHandlers) => {
    this.handlers = handlers;
  };

  public open = () => {
    this.eventSource = JitchatAPIService.getLobbyEventSource(this.userID);

    const parse = <T>(event: MessageEvent): T | null => {
      try {
        return event.data ? (JSON.parse(event.data) as T) : null;
      } catch {
        return null;
      }
    };

    this.eventSource.addEventListener(EventType.LOBBY_ROOM, (event) => {
      const payload = parse<{ roomName: string }>(event);
      if (payload?.roomName) this.handlers.onRoom?.(payload.roomName);
    });

    this.eventSource.addEventListener(EventType.LOBBY_USERS, (event) => {
      const users = parse<User[]>(event);
      if (users) this.handlers.onUsers?.(users);
    });

    this.eventSource.addEventListener(EventType.LOBBY_USER_JOINED, (event) => {
      const user = parse<User>(event);
      if (user) this.handlers.onUserJoined?.(user);
    });

    this.eventSource.addEventListener(EventType.LOBBY_USER_LEFT, (event) => {
      const payload = parse<{ id: string }>(event);
      if (payload) this.handlers.onUserLeft?.(payload);
    });

    this.eventSource.addEventListener(EventType.LOBBY_USER_KICKED, (event) => {
      const payload = parse<KickEventPayload>(event);
      if (payload) this.handlers.onUserKicked?.(payload);
    });

    this.eventSource.addEventListener(EventType.LOBBY_USER_VOTED, (event) => {
      const payload = parse<VoteEventPayload>(event);
      if (payload) this.handlers.onUserVoted?.(payload);
    });

    this.eventSource.addEventListener(EventType.LOBBY_USER_UNVOTED, (event) => {
      const payload = parse<VoteEventPayload>(event);
      if (payload) this.handlers.onUserUnvoted?.(payload);
    });

    this.eventSource.addEventListener(EventType.LOBBY_MY_VOTES, (event) => {
      const payload = parse<string[]>(event);
      if (payload) this.handlers.onMyVotes?.(payload);
    });

    this.eventSource.addEventListener(EventType.LOBBY_BANNED, (event) => {
      const payload = parse<{ expiry: number }>(event);
      if (payload) this.handlers.onBanned?.(payload);
    });

    this.eventSource.onerror = () => {
      if (this.eventSource?.readyState === EventSource.CLOSED) {
        this.handlers.onError?.();
      }
    };
  };

  public close = () => {
    this.eventSource?.close();
    this.eventSource = undefined;
  };
}
