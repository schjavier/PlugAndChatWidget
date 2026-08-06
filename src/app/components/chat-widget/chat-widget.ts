import {
  Component,
  input,
  signal,
  ViewEncapsulation,
} from '@angular/core';
import { ChatPosition } from '../../config/chat-position';
import { NgClass} from '@angular/common';


@Component({
  selector: 'app-chat-widget',
  imports: [NgClass],
  templateUrl: './chat-widget.html',
  styleUrl: './chat-widget.scss',
  host: {
    '[style.--primary-color]': 'primaryColor()',
  },
  encapsulation: ViewEncapsulation.ShadowDom,
})
export class ChatWidget {

  tenantId = input<string>('');
  primaryColor = input<string>('#1e1d1d');
  windowTitle = input<string>('Chat');
  placeholderMessage = input<string>('Hola! En que podemos ayudarte?');
  position = input<ChatPosition>('bottom-right');

  isOpen = signal<boolean>(false);

  toggleChat() {
    this.isOpen.update((value) => !value);
  }
}
