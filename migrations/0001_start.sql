-- Everything the site stores is in these six tables.
-- None of them holds names, emails, IP addresses or any link between an account and its vote.

-- Irreversible codes of the accounts that already voted. No date, and sorted by the
-- code itself (WITHOUT ROWID), so nobody can tell who voted earlier or later.
CREATE TABLE voted (
  code TEXT PRIMARY KEY
) WITHOUT ROWID;

-- Sums by hour (UTC) and country. They help detect strange waves.
-- wants_*: ticked the option. first_*: picked it as favorite.
-- cross_* and look_*: optional questions (look_* is only asked to people who ticked the remake).
CREATE TABLE votes (
  hour TEXT NOT NULL,
  country TEXT NOT NULL,
  total INTEGER NOT NULL DEFAULT 0,
  wants_sequel INTEGER NOT NULL DEFAULT 0,
  wants_remake INTEGER NOT NULL DEFAULT 0,
  wants_remaster INTEGER NOT NULL DEFAULT 0,
  wants_new INTEGER NOT NULL DEFAULT 0,
  wants_anything INTEGER NOT NULL DEFAULT 0,
  first_sequel INTEGER NOT NULL DEFAULT 0,
  first_remake INTEGER NOT NULL DEFAULT 0,
  first_remaster INTEGER NOT NULL DEFAULT 0,
  first_new INTEGER NOT NULL DEFAULT 0,
  first_anything INTEGER NOT NULL DEFAULT 0,
  cross_yes INTEGER NOT NULL DEFAULT 0,
  cross_no INTEGER NOT NULL DEFAULT 0,
  cross_unplayed INTEGER NOT NULL DEFAULT 0,
  look_2d INTEGER NOT NULL DEFAULT 0,
  look_hd2d INTEGER NOT NULL DEFAULT 0,
  look_3d INTEGER NOT NULL DEFAULT 0,
  look_any INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (hour, country)
) WITHOUT ROWID;

-- Groups (one hour and one country) set aside from the count as suspicious.
CREATE TABLE set_aside (
  hour TEXT NOT NULL,
  country TEXT NOT NULL,
  reason TEXT NOT NULL,
  PRIMARY KEY (hour, country),
  FOREIGN KEY (hour, country) REFERENCES votes (hour, country)
) WITHOUT ROWID;

-- Totals already summed by country, so results can be read without scanning everything.
CREATE TABLE totals (
  country TEXT PRIMARY KEY,
  total INTEGER NOT NULL DEFAULT 0,
  wants_sequel INTEGER NOT NULL DEFAULT 0,
  wants_remake INTEGER NOT NULL DEFAULT 0,
  wants_remaster INTEGER NOT NULL DEFAULT 0,
  wants_new INTEGER NOT NULL DEFAULT 0,
  wants_anything INTEGER NOT NULL DEFAULT 0,
  first_sequel INTEGER NOT NULL DEFAULT 0,
  first_remake INTEGER NOT NULL DEFAULT 0,
  first_remaster INTEGER NOT NULL DEFAULT 0,
  first_new INTEGER NOT NULL DEFAULT 0,
  first_anything INTEGER NOT NULL DEFAULT 0,
  cross_yes INTEGER NOT NULL DEFAULT 0,
  cross_no INTEGER NOT NULL DEFAULT 0,
  cross_unplayed INTEGER NOT NULL DEFAULT 0,
  look_2d INTEGER NOT NULL DEFAULT 0,
  look_hd2d INTEGER NOT NULL DEFAULT 0,
  look_3d INTEGER NOT NULL DEFAULT 0,
  look_any INTEGER NOT NULL DEFAULT 0
) WITHOUT ROWID;

-- Votes per day (UTC), to show how many arrived in the last seven.
CREATE TABLE days (
  day TEXT PRIMARY KEY,
  total INTEGER NOT NULL DEFAULT 0
) WITHOUT ROWID;

-- Attempts that did not enter the count: only how many there were and of what kind.
CREATE TABLE blocked (
  kind TEXT PRIMARY KEY CHECK (kind IN ('repeat', 'bot', 'fast')),
  n INTEGER NOT NULL DEFAULT 0
) WITHOUT ROWID;
