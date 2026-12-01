-- Учебный пример 1НФ для отношения «игры M:N теги».
-- Идентификаторы и названия атомарны, на каждую пару — одна строка.
-- Ключ (game_id, tag_id); game_title зависит только от game_id,
-- а tag_name только от tag_id. Поэтому эта таблица нарушает 2НФ.
-- В 02-schema.sql названия хранятся отдельно, а game_tags хранит только ключи.

CREATE TEMP TABLE game_tags_1nf (
    game_id INTEGER NOT NULL,
    tag_id INTEGER NOT NULL,
    game_title TEXT NOT NULL,
    tag_name TEXT NOT NULL,
    PRIMARY KEY (game_id, tag_id)
);

INSERT INTO game_tags_1nf (game_id, tag_id, game_title, tag_name)
VALUES (1, 1, 'Snake', 'Аркада'),
       (1, 2, 'Snake', 'Одиночная'),
       (2, 1, 'Tetris', 'Аркада');

SELECT game_id, tag_id, game_title, tag_name
FROM game_tags_1nf
ORDER BY game_id, tag_id;

DROP TABLE game_tags_1nf;
