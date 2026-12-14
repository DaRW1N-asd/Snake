# Time manager API

Лабораторная работа № 6 «Тестирование API в Postman». Макет API планировщика игрового времени.

## Запуск

1. Из корня репозитория запустите `node docs/api/mock-server.cjs`. Адрес макета — `http://127.0.0.1:3060`.
2. Импортируйте [коллекцию v2.1](TimeManager_API_Collection.json) и [окружение](TimeManager_Local_Environment.json) в Postman.
3. Выберите окружение **Time manager Local**, откройте **Run collection** и запустите 15 запросов по порядку. Для локального адреса в Postman Web используйте Desktop Agent.

Запрос входа сохраняет `auth_token` и `user_id`, список сессий сохраняет `session_id`, создание сохраняет `created_session_id` для изменения и удаления. Вход и токен демонстрационные. Макет возвращает сохранённые ответы.

Для облачного Postman Mock Server создайте макет на основе коллекции и поставьте выданный адрес `https://…mock.pstmn.io` в переменную `base_url`. Заголовок `x-mock-response-name` выбирает конкретный сохранённый ответ.

## Методы и сценарии

| Метод | Маршрут | Параметры или тело | Ожидаемые ответы |
| --- | --- | --- | --- |
| POST | `/auth/login` | `username` в URL, `username` и `password` в JSON | 200 вход, 401 неверный пароль |
| GET | `/sessions` | `status=completed`, `status=active`, `status=unknown` | 200 список или пустой массив, 400 неверный фильтр |
| POST | `/sessions` | `game_id`, `duration_minutes`, `started_at` | 201 сессия создана, 400 ошибка данных, 409 дубликат |
| PATCH | `/sessions/{id}` | `duration_minutes` | 200 сессия обновлена, 404 сессия не найдена |
| DELETE | `/sessions/{id}` | Идентификатор в пути | 200 сессия удалена, 404 сессия не найдена |
| GET | `/tags` | `deleted=true`, `deleted=false`, `deleted=unknown` | 200 список тегов, 400 неверный фильтр |

Примеры ответов сохранены в **Examples**. Каждый сценарий проверяет HTTP-код, заголовок Content-Type и содержимое JSON. Локальная проверка по HTTP прошла для всех 15 сценариев и 45 проверок.
