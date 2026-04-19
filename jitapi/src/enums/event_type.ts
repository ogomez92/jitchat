enum EventType {
  INVITATION = 'invitation',
  INVITATION_EXPIRED = 'invitation_expired',
  TALK_TIME = 'talk_time',
  LOBBY_ROOM = 'lobby_room',
  LOBBY_USERS = 'lobby_users',
  LOBBY_USER_JOINED = 'lobby_user_joined',
  LOBBY_USER_LEFT = 'lobby_user_left',
  LOBBY_USER_VOTED = 'lobby_user_voted',
  LOBBY_USER_UNVOTED = 'lobby_user_unvoted',
  LOBBY_USER_KICKED = 'lobby_user_kicked',
  LOBBY_MY_VOTES = 'lobby_my_votes',
  LOBBY_BANNED = 'lobby_banned',
}

export default EventType;
