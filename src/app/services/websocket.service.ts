import { computed, Service, signal } from '@angular/core';
import { RxStomp } from '@stomp/rx-stomp';
import { Subscription } from 'rxjs';
import { MessageResponse } from '../interfaces/message-response';
import { MessageRequest } from '../interfaces/message-request';

@Service()
export class WebsocketService {

  private rxStomp: RxStomp = new RxStomp();
  private topicSubscription?: Subscription;
  private tenantId?: string;
  private roomId?: string;

  messages = signal<MessageResponse[]>([]);
  isConnected = signal<boolean>(false);
  webSockerError= signal<string | null>(null);

  connect(wsUrl: string, tenantId: string, roomId: string, token: string): void {
    if (this.isConnected()) return;

    this.tenantId = tenantId;
    this.roomId = roomId;

    this.rxStomp.configure({
      brokerURL: wsUrl,
      connectHeaders: {
        Authorization: `Bearer ${token}`
      },
      heartbeatIncoming: 0,
      heartbeatOutgoing: 20000,
      reconnectDelay: 5000,
    });

    this.rxStomp.activate();

    this.rxStomp.webSocketErrors$.subscribe((error) => {
      console.error('RxStomp error ', error);
      this.webSockerError.set('Network Error: Cannot connect to Websocket server');
      this.isConnected.set(false);
    })

    this.rxStomp.stompErrors$.subscribe((error) => {
      const errorMsg = error.headers['message'] || 'STOMP Broker Error';
      console.error('RxStomp error ', error);
      this.webSockerError.set(`Authentication Error: ${errorMsg}`)
      this.isConnected.set(false);
      this.disconnect();
    })

    this.rxStomp.connected$.subscribe(() => {
      this.subscribeToRoom(tenantId, roomId);
      this.isConnected.set(true);
      console.log('Connected successfully');
       });

  }

  private subscribeToRoom(tenantId: string, roomId: string): void {
    const topicPath = `/topic/tenants/${tenantId}/rooms/${roomId}`;
    this.topicSubscription = this.rxStomp.watch(topicPath).subscribe((msg) => {
      const incomingMessage: MessageResponse = JSON.parse(msg.body);
      this.messages.update((prevMessages) => [...prevMessages, incomingMessage]);
    });
  }

  sendMessage(payload: MessageRequest): void {
    if (!this.isConnected() || !this.tenantId || !this.roomId) {
      console.warn("Something went wrong, there's no connection or tenant/room config");
      return;
    }

    const destination = `/app/tenants/${this.tenantId}/rooms/${this.roomId}/send`;

    this.rxStomp.publish({
      destination: destination,
      body: JSON.stringify(payload),
    });

  }

  disconnect() {
    if (this.topicSubscription) {
      this.topicSubscription.unsubscribe();
    }
    this.rxStomp.deactivate();
    this.isConnected.set(false);
    this.tenantId = undefined;
    this.roomId = undefined;
  }

}
