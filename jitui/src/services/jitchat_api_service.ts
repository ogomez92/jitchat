const ENDPOINT = import.meta.env.VITE_API_ENDPOINT;

export default class JitchatAPIService {
  public static postRequestWithJson = async (
    route: string,
    params: object,
  ): Promise<Response> => {
    const response = await fetch(`${ENDPOINT}/${route}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    return response;
  };

  public static getRequestWithParams = async (
    route: string,
    params: URLSearchParams,
  ): Promise<Response> => {
    const url = `${ENDPOINT}/${route}?${params.toString()}`;
    return fetch(url, { method: 'GET' });
  };

  public static getEventSource = (forUserID: string): EventSource =>
    new EventSource(`${ENDPOINT}/events/${forUserID}`);

  public static getLobbyEventSource = (forUserID: string): EventSource =>
    new EventSource(`${ENDPOINT}/lobby/events/${forUserID}`);

  public static declineInvitation = (invitationID: string, userID: string) => {
    const params = new URLSearchParams();
    params.append('invitation', invitationID);
    params.append('user', userID);
    return JitchatAPIService.getRequestWithParams('decline', params);
  };

  public static acceptInvitation = (invitationID: string, userID: string) => {
    const params = new URLSearchParams();
    params.append('invitation', invitationID);
    params.append('user', userID);
    return JitchatAPIService.getRequestWithParams('accept', params);
  };

  public static getLobbyBanStatus = async (): Promise<{
    banned: boolean;
    expiry: number | null;
  }> => {
    const response = await fetch(`${ENDPOINT}/lobby/ban-status`);
    return response.json();
  };

  public static voteInLobby = async (voterId: string, targetId: string) => {
    const response = await JitchatAPIService.postRequestWithJson('lobby/vote', {
      voterId,
      targetId,
    });
    return response.json();
  };

  public static leaveLobby = async (userId: string) => {
    await JitchatAPIService.postRequestWithJson('lobby/leave', { userId });
  };
}
