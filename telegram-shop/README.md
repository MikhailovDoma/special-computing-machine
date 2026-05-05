# Telegram Web App - Интернет-магазин

Веб-приложение для Telegram с витриной товаров, оформлением заказов и админ-панелью.

## 📋 Возможности

### Для пользователей (Telegram Web App):
- Просмотр товаров по категориям
- Добавление товаров в корзину
- Оформление заказа с указанием контактных данных
- Интеграция с Telegram (автоматическая авторизация)
- Адаптивный дизайн под тему Telegram

### Для администраторов:
- Веб-админка для управления магазином
- Управление товарами (CRUD)
- Управление категориями
- Просмотр и обработка заказов
- Настройки магазина (название, валюта, доставка и т.д.)
- Статистика продаж

## 🚀 Установка и запуск

### 1. Установка зависимостей

```bash
# Установить зависимости для корня
npm install

# Установить зависимости для backend
cd backend && npm install

# Установить зависимости для frontend
cd ../frontend && npm install
```

### 2. Запуск в режиме разработки

```bash
# Вернуться в корень проекта
cd ..

# Запустить одновременно backend и frontend
npm run dev
```

Или запустить отдельно:

```bash
# Backend (порт 3000)
cd backend && npm run dev

# Frontend (порт 5173)
cd frontend && npm run dev
```

### 3. Продакшн сборка

```bash
cd frontend && npm run build
cd ../backend && npm start
```

## 🔧 Настройка

### Переменные окружения (backend/.env)

```env
PORT=3000
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
```

## 📱 Подключение к Telegram Bot

1. Создайте бота через [@BotFather](https://t.me/BotFather)
2. Создайте Web App через команду `/newapp`
3. Укажите URL вашего приложения (например: `https://yourdomain.com`)
4. Получите ссылку на ваше Web App

Или добавьте кнопку Menu Button:
- В @BotFather выберите своего бота
- Нажмите "Menu Button" → "Configure Menu Button"
- Отправьте URL вашего Web App

## 🏗️ Структура проекта

```
telegram-shop/
├── backend/
│   ├── src/
│   │   ├── db/          # База данных SQLite
│   │   ├── routes/      # API роуты
│   │   ├── middleware/  # Middleware (auth)
│   │   └── index.js     # Точка входа
│   ├── data/            # SQLite база данных
│   └── .env             # Переменные окружения
├── frontend/
│   ├── src/
│   │   ├── main.js      # Основной JS файл магазина
│   │   └── admin.js     # Админ-панель (встроена в admin.html)
│   ├── index.html       # Главная страница (витрина)
│   ├── admin.html       # Админ-панель
│   └── vite.config.js   # Конфигурация Vite
└── package.json         # Корневой package.json
```

## 🛠️ Технологии

### Backend:
- Node.js + Express
- SQLite (better-sqlite3)
- JWT аутентификация

### Frontend:
- Vue.js 3
- Vite
- Telegram Web Apps SDK
- CSS Variables (темизация)

## 📡 API Endpoints

### Публичные:
- `GET /api/categories` - Список категорий
- `GET /api/products` - Список товаров
- `GET /api/settings` - Настройки магазина
- `POST /api/orders` - Создание заказа
- `POST /api/auth/auth` - Авторизация пользователя

### Защищенные (требуют токен):
- `GET /api/admin/stats` - Статистика
- `GET /api/orders` - Все заказы
- `PATCH /api/orders/:id/status` - Обновление статуса заказа
- `POST/PUT/DELETE /api/products/*` - Управление товарами
- `POST/PUT/DELETE /api/categories/*` - Управление категориями
- `PUT /api/settings/:key` - Обновление настроек

## 🔐 Первый вход в админку

1. Откройте `/admin` через Telegram
2. Нажмите "Войти через Telegram"
3. Первый пользователь станет администратором автоматически

## 📝 Лицензия

MIT
