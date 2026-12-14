# Time manager API

Лабораторная работа № 6 «Тестирование API в Postman». Макет API планировщика игрового времени.

## Облачный Mock Server

Адрес сервера — [https://666b78cc-8743-4765-8c65-95e238409ac4.mock.pstmn.io](https://666b78cc-8743-4765-8c65-95e238409ac4.mock.pstmn.io). Фиксированная задержка — 500 мс.

1. Импортируйте [коллекцию Postman v2.1](TimeManager_API_Collection.json) и [облачное окружение](TimeManager_Cloud_Environment.json).
2. Выберите окружение **Time manager Cloud**. Переменная `base_url` уже содержит адрес макета.
3. Откройте **Run collection** и запустите все 15 запросов в исходном порядке.

Вход сохраняет `auth_token` и `user_id`, список сессий сохраняет `session_id`, создание сохраняет `created_session_id` для изменения и удаления. Заголовок `x-mock-response-name` выбирает конкретный сохранённый ответ. Учётные данные и ответы демонстрационные.

**Результат облачного прогона** — 15 запросов, 45 проверок пройдено, ошибок запросов и проваленных проверок нет. [Отчёт Collection Runner в рабочем пространстве](https://n-starczev-6421759.postman.co/workspace/e5b1101e-b48f-47c8-891d-ece74670fddd/run/60872965-15b97be5-7d24-475a-8b81-506ceb655964).

## Локальный запуск

Из корня репозитория выполните `node docs/api/mock-server.cjs`. Макет доступен по адресу `http://127.0.0.1:3060`. Импортируйте [локальное окружение](TimeManager_Local_Environment.json), выберите **Time manager Local** и запустите ту же коллекцию. В Postman Web для локального адреса нужен Desktop Agent.

## Методы и сценарии

| Метод | Маршрут | Параметры или тело | Ожидаемые ответы |
| --- | --- | --- | --- |
| POST | `/auth/login` | `username` в URL, `username` и `password` в JSON | 200 вход, 401 неверный пароль |
| GET | `/sessions` | `status=completed`, `status=active`, `status=unknown` | 200 список или пустой массив, 400 неверный фильтр |
| POST | `/sessions` | `game_id`, `duration_minutes`, `started_at` | 201 сессия создана, 400 ошибка данных, 409 дубликат |
| PATCH | `/sessions/{id}` | `duration_minutes` | 200 сессия обновлена, 404 сессия не найдена |
| DELETE | `/sessions/{id}` | Идентификатор в пути | 200 сессия удалена, 404 сессия не найдена |
| GET | `/tags` | `deleted=true`, `deleted=false`, `deleted=unknown` | 200 список тегов, 400 неверный фильтр |

Например, запрос `GET /sessions?status=active` с примером `No active sessions - 200` возвращает `200` и `{"sessions":[]}`. Запрос `PATCH /sessions/99999` с примером `Update missing session - 404` возвращает `404` и `{"error":"Session not found","code":"SESSION_NOT_FOUND"}`.

Все примеры сохранены в **Examples**. Скрипты **Post-response** проверяют HTTP-код, заголовок Content-Type и содержимое JSON.
