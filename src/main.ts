import { createApplication } from '@angular/platform-browser';
import { provideHttpClient } from '@angular/common/http';
import { createCustomElement } from '@angular/elements';
import { ChatWidget } from './app/components/chat-widget/chat-widget';
import { provideZonelessChangeDetection } from '@angular/core';

(async () => {
  const app = await createApplication({
    providers: [
      provideHttpClient(),
      provideZonelessChangeDetection()
    ]
  });

  const chatElement = createCustomElement(ChatWidget, { injector: app.injector });
  customElements.define('chat-widget', chatElement);

})();



