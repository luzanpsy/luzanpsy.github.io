# Защита формы заявок

Cloudflare Worker проверяет Turnstile, ограничивает частоту отправок, отсекает дубли и только затем передаёт заявку в закрытый обработчик Google Таблицы.

## Настройка

1. Создать Turnstile widget для `luzanpsy.github.io`.
2. Создать Cloudflare KV namespace для ограничения частоты и дублей.
3. Открыть таблицу заявок, создать привязанный Apps Script и вставить код из `google-apps-script/Code.gs`.
4. В свойствах Apps Script задать `WEBHOOK_SECRET`, развернуть скрипт как Web App и скопировать URL.
5. Скопировать `wrangler.toml.example` в `wrangler.toml`, указать URL Web App и ID KV namespace.
6. Установить секреты Worker: `npx wrangler secret put TURNSTILE_SECRET_KEY` и `npx wrangler secret put SHEETS_WEBHOOK_SECRET`. Значение второго секрета должно совпадать с `WEBHOOK_SECRET` в Apps Script.
7. Выполнить `npm install` и `npm run deploy`.
8. В корневом `form-config.js` указать URL Worker и публичный site key Turnstile.

Секреты нельзя помещать в репозиторий или `form-config.js`. После активации защищённого маршрута прямой адрес старой Google Form нужно удалить из `index.html`.
