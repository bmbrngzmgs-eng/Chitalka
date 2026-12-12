# Читалка — полка

Читалка с книжной полкой для iPad и iPhone: EPUB, FB2, TXT, PDF, бесплатная классика,
темы, свеча и звуки, цитаты и заметки на полях. Веб-приложение в оболочке Capacitor.

- `www/` — само приложение (HTML/CSS/JS, шрифты, классика).
- `ios/` — проект Xcode; `ios/App/App/public` — копия `www`.
- `.github/workflows/build.yml` — сборка неподписанного `Chitalka.ipa` на GitHub.

## Получить IPA

Вкладка **Actions** → последняя зелёная сборка → **Artifacts** → `Chitalka-ipa`.
Распакуйте и установите `Chitalka.ipa` через Sideloadly со своим Apple ID.

Подробно про установку через Xcode — в файле «КАК УСТАНОВИТЬ.md».
