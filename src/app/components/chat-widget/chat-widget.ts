import {
  Component,
  computed,
  effect,
  inject,
  input,
  OnDestroy,
  OnInit,
  signal,
  ViewEncapsulation,
  ElementRef,
  ViewChild
} from '@angular/core';
import { ChatPosition } from '../../config/chat-position';
import { DatePipe, NgClass } from '@angular/common';
import { WebsocketService } from '../../services/websocket.service';
import { MessageRequest } from '../../interfaces/message-request';
import {
  createUnsupportedZoneUsagesMessage
} from '@angular/cli/src/commands/mcp/tools/onpush-zoneless-migration/prompts';
import { Guest } from '../../interfaces/guest';
import { Util } from '../../services/util';
import { RoomService } from '../../services/room.service';
import { MessageResponse } from '../../interfaces/message-response';


@Component({
  selector: 'app-chat-widget',
  imports: [NgClass, DatePipe],
  templateUrl: './chat-widget.html',
  styleUrl: './chat-widget.scss',
  host: {
    '[style.--primary-color]': 'primaryColor()',
  },
  encapsulation: ViewEncapsulation.ShadowDom,
})
export class ChatWidget implements OnInit, OnDestroy {
  wsUrl: string = 'ws://localhost:8080/chat';
  private webSocketService = inject(WebsocketService);
  private roomService = inject(RoomService);
  private utilService = inject(Util);

  messages = this.webSocketService.messages;
  isConnected = computed(() => this.webSocketService.isConnected());
  wsError = signal<string>('');

  // input con valores por defecto, se sobre escriben si le agregas valores a la etiqueta HTML
  tenantId = input<string>('7dba7e05-db2a-4bc9-860d-4e9cb873d74f');
  primaryColor = input<string>('#1e1d1d');
  windowTitle = input<string>('Chat');
  placeholderMessage = input<string>('Hola! En que podemos ayudarte?');
  position = input<ChatPosition>('bottom-right');

  guestName = input<string>('');
  guestEmail = input<string>('');
  roomId = signal<string>('');
  authToken = signal<string>('');

  isOpen = signal<boolean>(false);

  @ViewChild('chatBody') chatBody?: ElementRef<HTMLDivElement>;

  constructor() {
    effect(() => {
      this.messages();
      this.isOpen();
      this.scrollToBottom();
    });
  }

  private scrollToBottom() {
    setTimeout(() => {
      if (this.chatBody) {
        const element = this.chatBody.nativeElement;
        element.scrollTop = element.scrollHeight;
      }
    }, 0);
  }

  ngOnInit(): void {
    this.initSession();
  }

  private initSession() {
    const currentTenant = this.tenantId();
    let guest: Guest;

    if (!currentTenant || currentTenant === '') {
      console.error('No tenant id found.');
      return;
    }

    const savedTenant = localStorage.getItem('P&CTID');
    const savedRoomId = localStorage.getItem('P&CRID');
    const savedToken = localStorage.getItem('P&CToID');

    if (savedTenant === currentTenant && savedRoomId && savedToken) {
      this.webSocketService.connect(this.wsUrl, currentTenant, savedRoomId, savedToken);
      this.roomId.set(savedRoomId);
      this.authToken.set(savedToken);
      this.getPreviousMsg(savedRoomId, savedToken);
      return;
    }

    guest = this.createFirstTimeGuest();

    this.roomService
      .createRoom(currentTenant, { guestName: guest.name, guestEmail: guest.email })
      .subscribe({
        next: (response) => {
          localStorage.setItem('P&CTID', response.tenantId);
          localStorage.setItem('P&CRID', response.uuid);
          localStorage.setItem('P&CToID', response.token);

          this.webSocketService.connect(this.wsUrl, currentTenant, response.uuid, response.token);
          this.roomId.set(response.uuid);
          this.authToken.set(response.token);
          this.getPreviousMsg(response.uuid, response.token);
        },
        error: (err) => {
          console.error('Something went wrong: ' + err);
        },
        complete: () => {
          console.log('Connected!');
        },
      });
  }

  sendMessage(inputEl: HTMLInputElement): void {
    const text = inputEl.value.trim();
    if (!text) return;

    const msg: MessageRequest = {
      content: text,
    };

    this.webSocketService.sendMessage(msg);
    inputEl.value = '';
  }

  public getPreviousMsg(roomId: string, token: string) {
    this.roomService.getMsgByRoom(roomId, token).subscribe({
      next: (msg) => {
        this.webSocketService.messages.set(msg);
      },
      error: (err) => {
        console.log('Something went wrong: ' + err.message);
      },
    });
  }

  createFirstTimeGuest(): Guest {
    let name = this.guestName();
    let email = this.guestEmail();
    let anonId = localStorage.getItem('P&CGID');

    if (!email) {
      if (!anonId) {
        anonId = this.utilService.generateUUID();
        localStorage.setItem('P&CGID', anonId);
      }

      name = name || 'Guest';
      email = `${anonId}@anonymous.com`;
    }

    return { uuid: anonId!, name: name, email: email };
  }

  toggleChat() {
    this.isOpen.update((value) => !value);
  }

  ngOnDestroy(): void {
    this.webSocketService.disconnect();
    localStorage.removeItem('P&CToID');
  }

}
