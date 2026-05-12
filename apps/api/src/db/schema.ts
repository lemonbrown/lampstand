import db from "./client"

export function migrate() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id            TEXT PRIMARY KEY,
      email         TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      name          TEXT NOT NULL,
      created_at    INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS organizations (
      id         TEXT PRIMARY KEY,
      name       TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS memberships (
      id         TEXT PRIMARY KEY,
      user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      org_id     TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      role       TEXT NOT NULL DEFAULT 'member',
      created_at INTEGER NOT NULL,
      UNIQUE(user_id, org_id)
    );

    CREATE TABLE IF NOT EXISTS auth_sessions (
      token      TEXT PRIMARY KEY,
      user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at INTEGER NOT NULL,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS invites (
      id             TEXT PRIMARY KEY,
      org_id         TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      code           TEXT NOT NULL UNIQUE,
      created_by     TEXT NOT NULL REFERENCES users(id),
      created_at     INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS series (
      id         TEXT PRIMARY KEY,
      org_id     TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      name       TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS series_leaders (
      id         TEXT PRIMARY KEY,
      series_id  TEXT NOT NULL REFERENCES series(id) ON DELETE CASCADE,
      leader_id  TEXT NOT NULL REFERENCES leaders(id) ON DELETE CASCADE,
      created_at INTEGER NOT NULL,
      UNIQUE(series_id, leader_id)
    );

    CREATE TABLE IF NOT EXISTS leaders (
      id         TEXT PRIMARY KEY,
      org_id     TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      name       TEXT NOT NULL,
      user_id    TEXT REFERENCES users(id) ON DELETE SET NULL,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS availability (
      id         TEXT PRIMARY KEY,
      study_id   TEXT NOT NULL REFERENCES studies(id) ON DELETE CASCADE,
      leader_id  TEXT NOT NULL REFERENCES leaders(id) ON DELETE CASCADE,
      week       INTEGER NOT NULL,
      created_at INTEGER NOT NULL,
      UNIQUE(study_id, leader_id, week)
    );

    CREATE TABLE IF NOT EXISTS study_leaders (
      id         TEXT PRIMARY KEY,
      study_id   TEXT NOT NULL REFERENCES studies(id) ON DELETE CASCADE,
      leader_id  TEXT NOT NULL REFERENCES leaders(id) ON DELETE CASCADE,
      created_at INTEGER NOT NULL,
      UNIQUE(study_id, leader_id)
    );

    CREATE TABLE IF NOT EXISTS studies (
      id           TEXT PRIMARY KEY,
      org_id       TEXT REFERENCES organizations(id) ON DELETE CASCADE,
      title        TEXT NOT NULL,
      topic        TEXT NOT NULL,
      description  TEXT NOT NULL DEFAULT '',
      config       TEXT NOT NULL,
      sessions     TEXT NOT NULL DEFAULT '[]',
      series_guide TEXT,
      status       TEXT NOT NULL DEFAULT 'draft',
      created_at   INTEGER NOT NULL,
      updated_at   INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id          TEXT PRIMARY KEY,
      study_id    TEXT NOT NULL REFERENCES studies(id) ON DELETE CASCADE,
      week        INTEGER NOT NULL,
      title       TEXT NOT NULL,
      passage     TEXT NOT NULL,
      content              TEXT,
      status               TEXT NOT NULL DEFAULT 'stub',
      assigned_leader_id   TEXT REFERENCES leaders(id) ON DELETE SET NULL,
      scheduled_date       TEXT,
      updated_at           INTEGER NOT NULL,
      UNIQUE(study_id, week)
    );

    CREATE TABLE IF NOT EXISTS slide_decks (
      id          TEXT PRIMARY KEY,
      study_id    TEXT NOT NULL REFERENCES studies(id) ON DELETE CASCADE,
      session_id  TEXT REFERENCES sessions(id) ON DELETE CASCADE,
      week        INTEGER NOT NULL,
      deck        TEXT NOT NULL,
      created_at  INTEGER NOT NULL,
      updated_at  INTEGER NOT NULL,
      UNIQUE(study_id, week)
    );
  `)

  // Add columns to existing databases that predate these migrations
  const studyCols = db.query("PRAGMA table_info(studies)").all() as { name: string }[]
  if (!studyCols.some(c => c.name === "series_guide")) {
    db.exec("ALTER TABLE studies ADD COLUMN series_guide TEXT")
  }
  if (!studyCols.some(c => c.name === "org_id")) {
    db.exec("ALTER TABLE studies ADD COLUMN org_id TEXT REFERENCES organizations(id) ON DELETE CASCADE")
  }

  const sessionCols = db.query("PRAGMA table_info(sessions)").all() as { name: string }[]
  if (!sessionCols.some(c => c.name === "assigned_leader_id")) {
    db.exec("ALTER TABLE sessions ADD COLUMN assigned_leader_id TEXT REFERENCES leaders(id) ON DELETE SET NULL")
  }
  if (!sessionCols.some(c => c.name === "scheduled_date")) {
    db.exec("ALTER TABLE sessions ADD COLUMN scheduled_date TEXT")
  }

  if (!studyCols.some(c => c.name === "series_id")) {
    db.exec("ALTER TABLE studies ADD COLUMN series_id TEXT REFERENCES series(id) ON DELETE SET NULL")
  }
  if (!studyCols.some(c => c.name === "track")) {
    db.exec("ALTER TABLE studies ADD COLUMN track TEXT")
  }
  if (!studyCols.some(c => c.name === "start_date")) {
    db.exec("ALTER TABLE studies ADD COLUMN start_date TEXT")
  }
  if (!studyCols.some(c => c.name === "cadence_days")) {
    db.exec("ALTER TABLE studies ADD COLUMN cadence_days INTEGER NOT NULL DEFAULT 7")
  }
  if (!studyCols.some(c => c.name === "skip_slots")) {
    db.exec("ALTER TABLE studies ADD COLUMN skip_slots TEXT NOT NULL DEFAULT '[]'")
  }
  if (!studyCols.some(c => c.name === "season")) {
    db.exec("ALTER TABLE studies ADD COLUMN season TEXT")
  }

  const seriesLeadersCols = db.query("SELECT name FROM sqlite_master WHERE type='table' AND name='series_leaders'").all()
  if (seriesLeadersCols.length === 0) {
    db.exec(`
      CREATE TABLE series_leaders (
        id         TEXT PRIMARY KEY,
        series_id  TEXT NOT NULL REFERENCES series(id) ON DELETE CASCADE,
        leader_id  TEXT NOT NULL REFERENCES leaders(id) ON DELETE CASCADE,
        created_at INTEGER NOT NULL,
        UNIQUE(series_id, leader_id)
      )
    `)
  }

  db.exec(`
    CREATE TABLE IF NOT EXISTS slide_decks (
      id          TEXT PRIMARY KEY,
      study_id    TEXT NOT NULL REFERENCES studies(id) ON DELETE CASCADE,
      session_id  TEXT REFERENCES sessions(id) ON DELETE CASCADE,
      week        INTEGER NOT NULL,
      deck        TEXT NOT NULL,
      created_at  INTEGER NOT NULL,
      updated_at  INTEGER NOT NULL,
      UNIQUE(study_id, week)
    )
  `)
}
