---
version: alpha
name: Дневник
description: "Спокойный личный дневник для работы с психологом. Палитра «Сумеречный ирис» (Twilight Navy, Dusty Rose, Lavender Mist, Almond Blush) на светлой тёплой основе; светлая и тёмная темы; стеклянные поверхности с гарантированным контрастом."
---

## Overview

«Дневник» — личный инструмент одного человека, который записывает мысли и чувства для работы с психологом. Интерфейс должен успокаивать и не отвлекать: много воздуха, тёплые приглушённые тона палитры, мягкое матовое стекло, один глубокий сине-фиолетовый акцент для главного действия и выбранного дня. Плотность средняя: одна колонка, крупные цели для клика, длинные тексты читаются без напряжения.

Референсы формы: ex1 (тёмный акцент, светлые «таблетки», крупные скругления, воздух), ex2 (мягкие тени, приглушённые подписи, глубина через тон), ex3 (плитки дней, номер в углу плитки). Референс цвета (с 2026-11-22): картинка «Color Palette» с пятью цветами #4D516D Twilight Navy, #A8868C Dusty Rose, #B5A4B4 Lavender Mist, #D3BCB6 Almond Blush и светло-серым #DDDAD5 (прежние color1–color4 больше не используются).

Правило над всеми остальными: текст всегда читается (WCAG AA, не ниже 4,5:1; границы и значки не ниже 3:1), и статус записи никогда не передаётся одним цветом: рядом всегда подпись («пустой», «в процессе», «заполнен») и знак «+»/«−».

## Colors

Палитра «Сумеречный ирис»: глубокий сине-фиолетовый Twilight Navy (акцент и текст на светлом), приглушённые Dusty Rose, Lavender Mist и Almond Blush как цвет фона, пятен и тёплых статусов. Светлые цвета палитры (розовый, лавандовый) слишком бледны для текста, поэтому текст и значки берут только тёмные тона из того же семейства. Контраст рассчитан для худшего случая: стекло лежит на самой тёмной точке фона (центр пятна Dusty Rose).

- **Фон:** вертикальный градиент `bg-top` #DDDAD5 → `bg-bottom` #EFECEB с тремя мягкими пятнами, закреплёнными за окном: `bg-spot-1` #B5A4B4 (Lavender Mist), `bg-spot-2` #D3BCB6 (Almond Blush), `bg-spot-3` #A8868C (Dusty Rose). Пятна дают стеклу глубину и лёгкий тёплый оттенок; это единственное, что находится за стеклом. Самая тёмная точка фона — `bg-spot-3`: по ней считается контраст. Приглушённый текст прямо на фоне (без стекла) не ставить.
- **Текст (#272A3D, тёмный Twilight Navy):** на стекле 8,8–11,8:1, на белом 14,1:1.
- **Приглушённый (#4D516D, Twilight Navy):** подписи, дни недели, пустые состояния. На стекле 4,8–6,5:1.
- **Акцент (#4D516D; текст на нём #FBF8F6, 7,3:1):** основная кнопка, выбранный день, фокус.
- **Граница полей и кнопок (`border-strong` #6F6A82):** 5,2:1 на белом, 3,2–4,0:1 на стекле (нужно ≥3:1). Мягкая граница (`border-soft` #D3C7C9) только для разделителей и декора.
- **Стекло:** белая заливка с тремя степенями прозрачности: `glass-subtle` 0,55 (плитки дней, свёрнутые карточки), `glass` 0,62 (шапка, блоки), `glass-strong` 0,82 (раскрытая карточка, окно памятки). Прозрачность ниже 0,55 не использовать. Контраст на самой тёмной точке фона: текст 8,8–11,8:1, приглушённый 4,8–6,5:1, опасный текст 4,7–6,3:1.
- **Статусы записи:**
  - пустой: текст #4D516D на #E4E0DF (5,9:1);
  - в процессе: текст #5E3430 на светлом Almond Blush #ECD3CD (7,4:1);
  - заполнен: белый текст на Twilight Navy #4D516D (7,7:1).
- **Опасное действие (текст #8C3A40 на #F7E5E4, красно-винный):** 6,2:1; на стекле 4,7–6,3:1. Цвет вне палитры картинки, нужен, чтобы опасное не путалось с розовым «в процессе».

```yaml
colors:
  bg-top: "#DDDAD5"
  bg-bottom: "#EFECEB"
  bg-spot-1: "#B5A4B4"
  bg-spot-2: "#D3BCB6"
  bg-spot-3: "#A8868C"
  text: "#272A3D"
  muted: "#4D516D"
  accent: "#4D516D"
  on-accent: "#FBF8F6"
  surface-solid: "#FFFFFF"
  glass-subtle: "rgba(255, 255, 255, 0.55)"
  glass: "rgba(255, 255, 255, 0.62)"
  glass-strong: "rgba(255, 255, 255, 0.82)"
  glass-fallback: "#F4F1F0"
  border-strong: "#6F6A82"
  border-soft: "#D3C7C9"
  glass-edge: "rgba(255, 255, 255, 0.75)"
  empty-bg: "#E4E0DF"
  empty-text: "#4D516D"
  progress-bg: "#ECD3CD"
  progress-text: "#5E3430"
  done-bg: "#4D516D"
  done-text: "#FFFFFF"
  danger: "#8C3A40"
  danger-bg: "#F7E5E4"
  focus: "#4D516D"
  overlay: "rgba(39, 42, 61, 0.55)"
```

### Тёмная тема

Тема выбирается переключателем в шапке («Светлая», «Тёмная», «Авто»); «Авто» (по умолчанию) берёт настройку системы. Выбор запоминается (`psyDiary.theme`). Роли цветов те же, значения тёмные из той же палитры (глубокий сине-фиолетовый, без чистого чёрного); в YAML-токены они не вынесены, YAML описывает светлую тему. На `<html>` стоит `data-theme="light"` или `"dark"`. Контраст рассчитан для самой светлой точки фона (#4A3B46).

- **Фон:** градиент #1C1D2A → #252738, пятна #3A3D58, #4A3B46, #3F394D.
- **Текст #EFEAEC** (9,3–9,5:1), **приглушённый #B5A4B4 (Lavender Mist)** (4,7–4,8:1).
- **Акцент: Almond Blush #D3BCB6, текст на нём #272A3D** (7,8:1): основная кнопка, выбранный день, активный пункт переключателя, фокус.
- **Стекло:** `rgba(54,56,80, 0.55 / 0.62 / 0.82)`, светлая кромка `rgba(255,255,255,0.14)`; запасной сплошной цвет #363850.
- **Поля и кнопки:** сплошной #1F2030, граница #8F8AA3 (4,8:1 на поле, 3,3:1 на стекле).
- **Статусы:** «пустой» #D9D4DC на #3A3C52 (7,4:1); «в процессе» #F2D6CF на #5A4048 (6,8:1); «заполнен» #272A3D на Lavender Mist #B5A4B4 (6,0:1).
- **Опасное:** текст #F0A7A7 на #3F2327 (7,3:1). Затемнение под окном памятки `rgba(0,0,0,0.6)`.

### Реализация: shadcn/ui

Интерфейс собран на компонентах shadcn/ui (Tailwind 4, Radix), которые подогнаны под токены этого файла. Переменные темы shadcn связаны с токенами: `--background` ← `bg-bottom`, `--foreground` ← `text`, `--card` ← `glass`, `--popover` ← `glass-strong`, `--primary` ← `accent`, `--primary-foreground` ← `on-accent`, `--secondary` и `--muted` ← `empty-bg`, `--muted-foreground` ← `muted`, `--destructive` ← `danger`, `--border` ← `border-soft`, `--input` ← `border-strong`, `--ring` ← `focus`. Соответствие компонентов: `Button` (default = основная, outline = обычная, destructive = опасная, ghost = ссылочная), `Input` / `Textarea` / `Label`, `Badge` (варианты `empty`, `progress`, `done`), `Alert` (destructive = красная полоса), `Card` (блок), `Tabs` (плитки дней), `Collapsible` (карточка записи), `Dialog` (окно памятки), `ToggleGroup` (переключатель темы). Стекло задаёт утилита `glass` (размытие) и переменные `--glass-*`. Имена CSS-переменных в коде: `--c-*` (цвета), `--r-*` (радиусы).

## Typography

Один шрифт без загрузки из сети: системный стек (как сейчас в приложении). Веб-шрифт можно подключить только по отдельному решению. Две насыщенности: 400 и 600; жирность 700 не используется нигде (заголовки, знак «+»/«−», заголовок окна набраны 600). Крупные размеры идут тонко и спокойно, как в ex2, но без экстремальных кеглей: это рабочий дневник.

- **Заголовок дня** (`headline-lg`): «Понедельник, 9 ноября».
- **Заголовки блоков** (`headline-md`): «Благодарности», «Записи дня», «Дневник».
- **Основной текст** (`body-md`): поля ввода, список благодарностей, заголовок карточки.
- **Вспомогательный** (`body-sm`): состояние сохранения, пустые подсказки.
- **Подписи полей** (`label-md`): «Ситуация», «Мысли» и т. д.
- **Теги и дни недели** (`label-sm`).
- **Число на плитке дня** (`numeral-lg`) и **время записи** (`numeral-md`) с цифрами одинаковой ширины (`tnum`).

```yaml
typography:
  headline-lg:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 1.25
  headline-md:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 1.3
  body-md:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.45
  body-sm:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.4
  label-md:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 1.3
  label-sm:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.2
  numeral-lg:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 1.2
    fontFeature: "'tnum'"
  numeral-md:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 1.45
    fontFeature: "'tnum'"
```

## Layout

Одна колонка по центру, максимальная ширина 860 px (экран входа уже: `auth-width` 420 px, одна карточка по центру), боковые поля 16 px. Шаг отступов 4/8 px. Порядок сверху вниз: шапка, красная полоса сбоя (если есть), навигация по неделям, полоска дат Пн–Вс (7 равных плиток, зазор 8 px), заголовок дня, блок «Благодарности», блок «Записи дня» со списком карточек (зазор 12 px), подвал. Поля ввода занимают всю ширину карточки; высота ограничена 40% экрана, дальше прокрутка внутри поля. Только компьютер: мобильной вёрстки нет.

```yaml
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  content-width: 860px
  auth-width: 420px
  day-tile-min-height: 64px
```

## Elevation & Depth

Глубина складывается из трёх вещей: тон (светлее фон блока, выше он), матовое стекло и мягкая тень.

- **Стекло:** `backdrop-filter: blur(20px) saturate(130%)`, светлая «подсветка» сверху (внутренняя тень `inset 0 1px 0` белым) и заливка `glass-subtle` / `glass` / `glass-strong`; по краю тонкая светлая линия `glass-edge` (1 px). Если браузер не поддерживает `backdrop-filter`, заливка заменяется сплошным `glass-fallback`.
- **Тени (тень тёмная сине-фиолетовая):** блок `inset 0 1px 0 rgba(255,255,255,0.8), 0 1px 2px rgba(39,42,61,0.06), 0 8px 24px rgba(39,42,61,0.1)`; карточка записи `inset 0 1px 0 rgba(255,255,255,0.7), 0 1px 2px rgba(39,42,61,0.08)`; окно памятки `0 16px 48px rgba(39,42,61,0.24)`. В тёмной теме тени чёрные: блок `0 1px 2px rgba(0,0,0,0.3), 0 8px 24px rgba(0,0,0,0.35)`, окно `0 16px 48px rgba(0,0,0,0.6)`. Плитки дней без тени (только граница), выбранный день без тени.
- **Окно памятки:** под ним затемнение `overlay`; заливка окна `glass-strong`, на нём только заголовок, кнопка и картинка.
- **Что за стеклом:** только градиент фона. Размытое стекло нельзя класть поверх картинок и других блоков, иначе расчёт контраста перестаёт работать. Исключение: поверх стеклянного блока допустима только светлая заливка без размытия (карточка записи `glass-subtle` / `glass-strong` внутри блока): она лишь делает фон светлее, контраст не падает.
- **Фокус:** кольцо 2 px цветом `focus` с отступом 2 px, виден на любом фоне. Относится ко всем кнопкам, вкладкам дней, заголовку карточки записи и полям. Исключение: у пунктов переключателя темы кольцо идёт внутрь (отступ −3 px), иначе его обрезает скруглённая «таблетка».

## Shapes

Крупные мягкие формы из ex1, но кнопки остаются сдержанными. `sm` 8 px: кнопки, поля ввода, плитки дней. `md` 16 px: карточки записей, красная полоса. `lg` 24 px: блоки и окно памятки. `full`: теги статусов и круглый знак «+»/«−». Внутри одного элемента скругления не смешиваются.

```yaml
rounded:
  sm: 8px
  md: 16px
  lg: 24px
  full: 9999px
```

## Components

Токены ниже привязаны к реальным элементам приложения. Границы описаны в тексте: у кнопок и полей `border-strong` 1 px, у блоков и карточек `glass-edge` 1 px, у разделителей `border-soft`.

- **Шапка (`app-header`):** заголовок «Дневник» слева; справа переключатель темы, кнопка «Памятка эмоций», email пользователя (обычный текст, длинный обрезается) и обычная кнопка «Выйти». Заливка `glass`, радиус `lg`.
- **Экран входа (`auth-card`):** блок (`block`) шириной `auth-width` по центру: заголовок «Дневник», вкладки «Вход / Регистрация» (те же плитки `Tabs`, 2 колонки), поля с подписями, красная полоса ошибки (`Alert`) над основной кнопкой, мелкий текст `muted` «Это имитация входа…».
- **Выбор роли при регистрации (`role-toggle`):** «Я клиент / Я психолог», на `ToggleGroup` как переключатель темы (таблетки `full`, активный пункт `accent`), над полем «Имя»; снять выбор нельзя. Поля «Имя» и «Повторите пароль» только на вкладке «Регистрация».
- **Загрузка и сбой загрузки (`diary-status`):** внутри блока (`block`) одна строка `body-sm` `muted` «Загрузка дневника…»; при сбое красная полоса (`Alert`) и обычная кнопка «Повторить». Новых цветов нет.
- **Доступ психолога и режим чтения (срез 2).** Только токены и компоненты выше, новых цветов нет.
  - *Окно «Поделиться» (`share-dialog`):* `Dialog` (`wheel-dialog`: `glass-strong`, `lg`). Код показан крупно (`numeral-lg`) в поле как `field-input` с кнопкой «Копировать» (обычная); под ним срок («действует до …»). Ниже список доступов: строки на `glass-subtle` (радиус `md`, граница `border-soft`): имя психолога или «Код ждёт ввода» (тег `tag-empty`), «активен» (`tag-done`), ссылка «Отозвать доступ»; подтверждение как `confirm-delete` («Отозвать доступ?» + `button-danger` и «Отмена»).
  - *Экран психолога:* блок (`block`) «Код приглашения» (поле `field-input`, основная кнопка «Подключить») и блок «Клиенты» со строками как выше (имя, кнопка «Открыть»). Дневник клиента: тот же вид, что у клиента (плитки дней, блоки, `entry-card`), но поля только для чтения (те же сплошные белые, без кнопок «Удалить», «Отметить…», без «Сохранено»), время текстом, метка «Только чтение» (`label-sm`, `muted`).
  - *Сообщение об успешном подключении кода:* под полем кода `Alert` по умолчанию (не красный, `role="status"`): «Готово: клиент «Имя» подключён, дневник появился в списке ниже». Пропадает при следующем клике или нажатии клавиши (в том числе при вводе нового кода).
  - *Индикатор «онлайн-обновление» (`sync-indicator`):* `label-sm`: точка 8 px (`accent`) и подпись «онлайн-обновление»; при обрыве точка `danger` и подпись «нет связи, переподключаюсь». Состояние всегда передаётся подписью, цвет только усиливает.
  - *Сообщение об отзыве:* `Alert` по умолчанию (`glass`, граница `border-soft`, текст `text`), не красный: «Клиент «Имя» закрыл доступ». Цвет `danger` остаётся только для сбоя и удаления.

- **Заметки психолога (срез 3).** Только токены и компоненты выше, новых цветов нет.
  - *У психолога (`therapist-notes`):* в раскрытой записи под восемью полями (они остаются только для чтения) блок с разделителем `border-soft` сверху и заголовком «Заметки психолога» (`label-md`). Два многострочных поля `field-input` с подписями `field-label`: «Для клиента» с подсказкой «клиент видит текст сразу» и «Только мне» с подсказкой «клиент не видит». Различие передано подписями, а не цветом. У каждого поля подпись состояния (`body-sm`, `muted`: «Сохранено», «Сохранение…»; при сбое «Не сохранено», цвет `danger`). Это единственные редактируемые поля на экране психолога.
  - *У клиента (`therapist-note-view`):* под записью блок «Заметка психолога» (`field-label`) и текст в поле только для чтения (`field-input`); виден, только если текст не пустой. В заголовке записи, если заметка есть, текст «Есть заметка психолога» (`label-sm`, `muted`, без цвета и без нового тега).

- **Переключатель темы (`theme-toggle`):** группа из трёх кнопок-«таблеток» «Светлая / Тёмная / Авто» (`rounded.full`, сплошной фон `surface-solid`, граница `border-strong`); активный пункт залит `accent` с текстом `on-accent`.
- **Навигация по неделям (`week-nav`):** кнопки ← →, подпись недели по центру, «Сегодня» справа; кнопки обычные.
- **Плитка дня (`day-tile`):** название дня (`label-sm`, `muted`), число (`numeral-lg`), при необходимости пометка. Состояния: обычная (`glass-subtle`, граница `border-soft`), сегодня (граница `accent` 2 px), выбранная (`accent`, текст `on-accent`), наведение (заливка `glass`).
- **Блок (`block`):** «Благодарности» и «Записи дня», заливка `glass`, радиус `lg`, внутренний отступ 16–24 px.
- **Карточка записи (`entry-card`):** свёрнутая на `glass-subtle`, раскрытая на `glass-strong` (заливка без размытия, карточка лежит на стеклянном блоке), радиус `md`. В заголовке: стрелка, время (`numeral-md`), первая строка ситуации, тег статуса, знак «+»/«−», ссылка «Удалить».
- **Тег статуса (`tag-empty`, `tag-progress`, `tag-done`):** «пустой», «в процессе», «заполнен», радиус `full`. Знак «+»/«−» стоит рядом в цвете текста тега; «+» только у «заполнен».
- **Экспорт (срез 4, `app-footer`):** в подвале обычная кнопка (`button-default`) «Скачать копию (JSON)» слева от «Очистить всё» / «Загрузить демо-данные»; неактивна, пока дневник пуст. Под кнопками подсказка «Файл не зашифрован: храните его так же бережно, как сам дневник» (`label-sm`, цвет `text`, не `muted`: подвал лежит на голом фоне). Новых токенов и компонентов нет.
- **Кнопки:** основная (`button-primary`: «+ Новая запись»), обычная (`button-default`: «Памятка эмоций», «Сегодня», «Отметить заполненной», «Повторить», «Отмена», «Добавить»), ссылочная (`button-link`: «Удалить», «Очистить всё»; приглушённая, при наведении `danger`), опасная (`button-danger`: «Удалить» в подтверждении). У неактивной кнопки прозрачность 0,45 и курсор «нельзя» (контраст неактивных элементов WCAG не требует, но подпись остаётся).
- **Поля ввода (`field-input`):** одно- и многострочные, время. Сплошной белый фон (не стекло), текст `text`, граница `border-strong`, фокус: кольцо `focus`.
- **Красная полоса сбоя (`save-banner`):** над всем содержимым, закреплена сверху; `danger-bg`, текст `danger`, кнопка «Повторить» справа; радиус `md`, граница `danger`.
- **Подтверждение удаления (`confirm-delete`):** в заголовке карточки: «Удалить запись?» + кнопки «Удалить» (`button-danger`) и «Отмена».
- **Окно памятки (`wheel-dialog`):** `glass-strong`, радиус `lg`, затемнение `overlay`, картинка колеса по центру.

```yaml
components:
  app-header:
    backgroundColor: "{colors.glass}"
    textColor: "{colors.text}"
    typography: "{typography.headline-md}"
    rounded: "{rounded.lg}"
    padding: 16px
  theme-toggle:
    backgroundColor: "{colors.surface-solid}"
    textColor: "{colors.text}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.full}"
    padding: 4px
  theme-toggle-active:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
  day-tile:
    backgroundColor: "{colors.glass-subtle}"
    textColor: "{colors.text}"
    typography: "{typography.numeral-lg}"
    rounded: "{rounded.sm}"
    height: 64px
  day-tile-today:
    backgroundColor: "{colors.glass-subtle}"
    textColor: "{colors.text}"
  day-tile-selected:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
  day-tile-hover:
    backgroundColor: "{colors.glass}"
  block:
    backgroundColor: "{colors.glass}"
    textColor: "{colors.text}"
    typography: "{typography.body-md}"
    rounded: "{rounded.lg}"
    padding: 24px
  entry-card:
    backgroundColor: "{colors.glass-subtle}"
    textColor: "{colors.text}"
    typography: "{typography.body-md}"
    rounded: "{rounded.md}"
    padding: 12px
  entry-card-open:
    backgroundColor: "{colors.glass-strong}"
  tag-empty:
    backgroundColor: "{colors.empty-bg}"
    textColor: "{colors.empty-text}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.full}"
    padding: 4px
  tag-progress:
    backgroundColor: "{colors.progress-bg}"
    textColor: "{colors.progress-text}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.full}"
    padding: 4px
  tag-done:
    backgroundColor: "{colors.done-bg}"
    textColor: "{colors.done-text}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.full}"
    padding: 4px
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    typography: "{typography.body-md}"
    rounded: "{rounded.sm}"
    padding: 8px
  button-primary-hover:
    backgroundColor: "{colors.muted}"
  button-default:
    backgroundColor: "{colors.surface-solid}"
    textColor: "{colors.text}"
    typography: "{typography.body-md}"
    rounded: "{rounded.sm}"
    padding: 8px
  button-default-hover:
    backgroundColor: "{colors.empty-bg}"
  button-link:
    backgroundColor: transparent
    textColor: "{colors.muted}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.sm}"
    padding: 4px
  button-link-hover:
    textColor: "{colors.danger}"
  button-danger:
    backgroundColor: "{colors.surface-solid}"
    textColor: "{colors.danger}"
    typography: "{typography.body-md}"
    rounded: "{rounded.sm}"
    padding: 8px
  field-input:
    backgroundColor: "{colors.surface-solid}"
    textColor: "{colors.text}"
    typography: "{typography.body-md}"
    rounded: "{rounded.sm}"
    padding: 8px
  field-label:
    textColor: "{colors.muted}"
    typography: "{typography.label-md}"
  save-banner:
    backgroundColor: "{colors.danger-bg}"
    textColor: "{colors.danger}"
    typography: "{typography.body-md}"
    rounded: "{rounded.md}"
    padding: 12px
  wheel-dialog:
    backgroundColor: "{colors.glass-strong}"
    textColor: "{colors.text}"
    rounded: "{rounded.lg}"
    padding: 16px
```

## Do's and Don'ts

- Do показывать статус записи подписью и знаком «+»/«−», а цвет считать только усилением.
- Do держать текст не ниже 4,5:1, а границы полей и кнопок (`border-strong`) не ниже 3:1; пересчитывать контраст при смене любого цвета или прозрачности стекла.
- Do класть стекло только на градиент фона и использовать только три степени прозрачности (0,55 / 0,62 / 0,82).
- Do всегда задавать сплошную замену стеклу (`glass-fallback`) для браузеров без `backdrop-filter`.
- Do оставлять видимое кольцо фокуса на всех кнопках, ссылках и полях.
- Do использовать одну основную (`button-primary`) кнопку на блок.
- Don't делать поля ввода стеклянными: они сплошные белые.
- Don't ставить размытое стекло поверх картинок или поверх другого стекла (поверх стекла только светлая заливка без размытия) и не опускать прозрачность ниже 0,55.
- Don't использовать `border-soft` или `glass-edge` как единственную границу поля или кнопки (контраст около 1,5:1).
- Don't подкрашивать блоки сплошным цветом: оттенок даёт только фон-пятна под белым стеклом; не добавлять цвета, шрифты и скругления вне токенов; не смешивать скругления разного размера в одном элементе.
- Don't использовать красно-винный `danger` для чего-либо, кроме сбоя и удаления; не ставить розовый и лавандовый (#A8868C, #B5A4B4) как цвет текста на светлом: контраст ниже 4,5:1 (в тёмной теме #B5A4B4 допустим).
- Don't подключать другие библиотеки компонентов и веб-шрифты без отдельного решения: интерфейс строится на shadcn/ui (`src/components/ui`), стили компонентов берут значения только из токенов этого файла.
