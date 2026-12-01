-- SQLite. Выполнять на пустой базе. PRAGMA foreign_keys включать на каждом соединении.
-- ER: users 1:N games, games 1:N sessions, users 1:0..1 settings.
-- M:N: games <-> game_tags <-> tags. Метаданные игры и тега вынесены
-- в games и tags. В game_tags нет полей, зависящих от части составного ключа (2НФ).
-- US-02 (#6): скрыть игру через archived_at, сохранив историю. Физическое
-- удаление игры с сессиями запрещено. Сброс по US-24 (#28) — отдельная транзакция.
-- US-22 (#26): remaining_seconds и checkpoint_at — снимок активного таймера.
-- При завершении приложение одним UPDATE записывает итог и очищает снимок.

PRAGMA foreign_keys = ON;
BEGIN;

CREATE TABLE users (
    user_id INTEGER PRIMARY KEY,
    username TEXT NOT NULL CHECK (length(trim(username)) > 0),
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE games (
    game_id INTEGER PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE RESTRICT,
    title TEXT NOT NULL CHECK (length(trim(title)) > 0),
    color TEXT,
    cover_url TEXT,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    archived_at TEXT CHECK (archived_at IS NULL OR julianday(archived_at) IS NOT NULL)
);

CREATE TABLE sessions (
    session_id INTEGER PRIMARY KEY,
    game_id INTEGER NOT NULL REFERENCES games(game_id) ON DELETE RESTRICT,
    started_at TEXT NOT NULL CHECK (julianday(started_at) IS NOT NULL),
    ended_at TEXT,
    planned_minutes INTEGER NOT NULL CHECK (typeof(planned_minutes) = 'integer' AND planned_minutes > 0),
    played_minutes INTEGER CHECK (played_minutes IS NULL OR (typeof(played_minutes) = 'integer' AND played_minutes >= 0)),
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'cancelled')),
    remaining_seconds INTEGER CHECK (
        remaining_seconds IS NULL OR (typeof(remaining_seconds) = 'integer' AND remaining_seconds >= 0
        AND remaining_seconds <= planned_minutes * 60)
    ),
    checkpoint_at TEXT CHECK (julianday(checkpoint_at) >= julianday(started_at)),
    CHECK (ended_at IS NULL OR (julianday(ended_at) IS NOT NULL AND julianday(ended_at) >= julianday(started_at))),
    CHECK (
        (status = 'active' AND ended_at IS NULL AND played_minutes IS NULL
            AND remaining_seconds IS NOT NULL AND checkpoint_at IS NOT NULL
            AND julianday(checkpoint_at) IS NOT NULL)
        OR
        (status <> 'active' AND ended_at IS NOT NULL AND played_minutes IS NOT NULL
            AND remaining_seconds IS NULL AND checkpoint_at IS NULL)
    )
);

CREATE TABLE settings (
    settings_id INTEGER PRIMARY KEY,
    user_id INTEGER NOT NULL UNIQUE REFERENCES users(user_id) ON DELETE CASCADE,
    daily_limit INTEGER CHECK (daily_limit IS NULL OR (typeof(daily_limit) = 'integer' AND daily_limit > 0)),
    theme TEXT NOT NULL DEFAULT 'system' CHECK (theme IN ('system', 'light', 'dark')),
    sound_enabled INTEGER NOT NULL DEFAULT 1 CHECK (sound_enabled IN (0, 1)),
    notifications INTEGER NOT NULL DEFAULT 0 CHECK (notifications IN (0, 1))
);

-- Общий справочник тегов. Пользователь меняет привязки только своих игр.
CREATE TABLE tags (
    tag_id INTEGER PRIMARY KEY,
    name TEXT NOT NULL UNIQUE CHECK (name = trim(name) AND length(name) > 0)
);

CREATE TABLE game_tags (
    game_id INTEGER NOT NULL REFERENCES games(game_id) ON DELETE CASCADE,
    tag_id INTEGER NOT NULL REFERENCES tags(tag_id) ON DELETE CASCADE,
    PRIMARY KEY (game_id, tag_id)
);

CREATE INDEX games_user_archived_idx ON games(user_id, archived_at);
CREATE INDEX sessions_game_started_idx ON sessions(game_id, started_at);
CREATE INDEX game_tags_tag_idx ON game_tags(tag_id, game_id);

COMMIT;
