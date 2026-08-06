import { createApplication } from '@angular/platform-browser';
import { createCustomElement } from '@angular/elements';
import { ChatWidget } from './app/components/chat-widget/chat-widget';

(async () => {
  const app = await createApplication({
    providers: [
      // mas adelante, aca van los servicios http y websocket
    ]
  });

  const chatElement = createCustomElement(ChatWidget, { injector: app.injector });
  customElements.define('chat-widget', chatElement);

})();



