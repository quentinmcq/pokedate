-- The browsers that asked for the daily « Qui est-ce ? » reminder: their push address, the hour (UTC) they asked or
-- last played at, when they are reminded each day, and the last day (Paris) they were reminded or played.
CREATE TABLE reminders (
  endpoint TEXT PRIMARY KEY CHECK (length(endpoint) <= 1000),
  remind_hour INTEGER NOT NULL CHECK (remind_hour BETWEEN 0 AND 23),
  created_at INTEGER NOT NULL,
  last_sent_day TEXT NOT NULL CHECK (length(last_sent_day) = 10)
);

CREATE INDEX reminders_due ON reminders (remind_hour, last_sent_day);
