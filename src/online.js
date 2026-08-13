import { createHost, createMatchmaking, decodeMessage } from './network.js';

export async function startOnlineSession({ relayUrl, clientId, onState, onSeat = () => {}, onClose = () => {}, onEnd = () => {}, onError = () => {}, socketFactory }) {
  const connection = await createMatchmaking({ url: relayUrl, socketFactory });
  let firstClientId = null;
  let host = null;

  const sendFromHost = (message) => {
    connection.send(message);
    const decoded = decodeMessage(message);
    if (decoded.type === 'state') onState(decoded.state);
  };

  connection.onMessage((message) => {
    if (message.type === 'error') {
      onError(message.message);
      return;
    }
    if (message.type === 'queue') {
      firstClientId ??= message.clientId;
      if (!host && firstClientId === clientId) host = createHost(clientId, sendFromHost);
      host?.receive(message);
      return;
    }
    if (message.type === 'join' && message.clientId === clientId) {
      onSeat(message.playerId);
      return;
    }
    if (message.type === 'end') {
      onEnd(message.winners);
      return;
    }
    if (message.type === 'state') onState(message.state);
  });
  connection.onClose(onClose);
  connection.join(clientId);
  return { ...connection, tick: (now) => host?.tick(now) ?? false };
}