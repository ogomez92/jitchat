enum EndpointError {
  USER_RETRIEVAL = "error retrieving user",
  INVALID_INPUT = "invalid input",
  USER_NOT_SPECIFIED = 'user not specified',
  USER_NOT_FOUND = 'user not found',
  EVENT_SERVER_ERROR = 'connection dropped',
  LOBBY_BANNED = 'lobby banned',
  LOBBY_NOT_IN_LOBBY = 'not in lobby',
  LOBBY_INVALID_TARGET = 'invalid vote target',
}

export default EndpointError;
