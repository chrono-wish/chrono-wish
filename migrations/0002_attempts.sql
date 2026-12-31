-- Random numbers of vote attempts already used, so each bot check is good for one attempt only.
-- They say nothing about who voted or what they chose. They expire after ten minutes
-- and are deleted when the next attempts come in.
CREATE TABLE attempts (
  state TEXT PRIMARY KEY,
  expires INTEGER NOT NULL
) WITHOUT ROWID;
