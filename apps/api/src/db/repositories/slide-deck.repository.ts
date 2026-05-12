import type { SlideDeck } from "@lampstand/types"
import db from "../client"

type SlideDeckRow = {
  id: string
  study_id: string
  session_id: string | null
  week: number
  deck: string
  created_at: number
  updated_at: number
}

function toSlideDeck(row: SlideDeckRow): SlideDeck {
  return JSON.parse(row.deck) as SlideDeck
}

export const SlideDeckRepository = {
  findBySession(studyId: string, week: number): SlideDeck | null {
    const row = db.query<SlideDeckRow, [string, number]>(
      "SELECT * FROM slide_decks WHERE study_id = ? AND week = ?"
    ).get(studyId, week)
    return row ? toSlideDeck(row) : null
  },

  upsert(deck: SlideDeck): SlideDeck {
    const now = Date.now()
    db.query(`
      INSERT INTO slide_decks (id, study_id, session_id, week, deck, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(study_id, week) DO UPDATE SET
        session_id=excluded.session_id,
        deck=excluded.deck,
        updated_at=excluded.updated_at
    `).run(
      deck.id,
      deck.source.studyId,
      deck.source.sessionId ?? null,
      deck.source.week ?? 0,
      JSON.stringify(deck),
      now,
      now,
    )
    return deck
  },

  deleteBySession(studyId: string, week: number): boolean {
    const result = db.query<unknown, [string, number]>(
      "DELETE FROM slide_decks WHERE study_id = ? AND week = ?"
    ).run(studyId, week)
    return (result as { changes: number }).changes > 0
  },
}
