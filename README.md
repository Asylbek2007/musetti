# Task Manager Backend

REST API для управления задачами с приоритетами, статусами, фильтрацией и статистикой.

## Технологии

- Node.js
- NestJS
- TypeScript
- TypeORM
- PostgreSQL
- JWT

## Запуск

```bash
npm install
cp .env.example .env
npm run start:dev
```

Сервис запускается по адресу: `http://localhost:3000`

Базовый префикс API: `/api`

## Frontend UI

В проекте есть отдельный frontend на React/Vite:

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

По умолчанию UI доступен на `http://localhost:5173` и работает с API
`http://localhost:3000/api`.

## Аутентификация

### Логин

`POST /api/auth/login`

Пример body:

```json
{
  "username": "admin",
  "password": "admin123"
}
```

Ответ:

```json
{
  "accessToken": "<jwt-token>"
}
```

Для защищенных маршрутов используйте header:

```text
Authorization: Bearer <jwt-token>
```

## Модуль задач

Все маршруты ниже требуют JWT.

### Создание задачи

`POST /api/tasks`

```json
{
  "title": "Подготовить отчет",
  "description": "Собрать данные и отправить до вечера",
  "status": "TODO",
  "priority": "HIGH"
}
```

### Получение списка задач

`GET /api/tasks`

Поддерживаемые query-параметры:

- `status`: `TODO | IN_PROGRESS | DONE`
- `priority`: `LOW | MEDIUM | HIGH`
- `createdFrom`: ISO date
- `createdTo`: ISO date
- `sortDirection`: `ASC | DESC`

Пример:

`GET /api/tasks?status=TODO&priority=HIGH&sortDirection=ASC`

### Получение задачи по id

`GET /api/tasks/{id}`

### Частичное обновление

`PATCH /api/tasks/{id}`

### Удаление

`DELETE /api/tasks/{id}`

При успешном удалении возвращается `204 No Content`.

### Статистика

`GET /api/tasks/stats`

Пример ответа:

```json
{
  "total": 120,
  "byStatus": {
    "TODO": 40,
    "IN_PROGRESS": 50,
    "DONE": 30
  },
  "byPriority": {
    "LOW": 35,
    "MEDIUM": 55,
    "HIGH": 30
  },
  "completionRate": 25
}
```

## Тесты

```bash
npm run test
```

## Структура

```text
task-manager-backend/
├── src/
│   ├── modules/
│   │   ├── auth/
│   │   └── tasks/
│   ├── common/
│   │   ├── dto/
│   │   ├── filters/
│   │   └── guards/
│   ├── config/
│   ├── main.ts
│   └── app.module.ts
├── package.json
├── tsconfig.json
├── .env
└── README.md
```
