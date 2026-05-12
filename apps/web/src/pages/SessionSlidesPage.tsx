import { useEffect, useState } from "react"
import { useNavigate, useParams } from "react-router-dom"
import type { SlideDeck } from "@lampstand/types"
import { api } from "../lib/api"

export function SessionSlidesPage() {
  const { id, week } = useParams<{ id: string; week: string }>()
  const navigate = useNavigate()
  const [deck, setDeck] = useState<SlideDeck | null>(null)
  const [active, setActive] = useState(0)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!id || !week) return
    api.slides.session(id, Number(week))
      .then(setDeck)
      .catch(e => setError(String(e)))
  }, [id, week])

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (!deck) return
      if (e.key === "ArrowRight" || e.key === " ") setActive(value => Math.min(value + 1, deck.slides.length - 1))
      if (e.key === "ArrowLeft") setActive(value => Math.max(value - 1, 0))
      if (e.key === "Escape" && id) navigate(`/studies/${id}`)
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [deck, id, navigate])

  if (error) {
    return (
      <div className="min-h-screen bg-zinc-950 text-white flex items-center justify-center p-8">
        <div>
          <p className="text-sm text-red-300 mb-4">{error}</p>
          <button onClick={() => id && navigate(`/studies/${id}`)} className="text-sm text-zinc-300 hover:text-white">Back to study</button>
        </div>
      </div>
    )
  }

  if (!deck) {
    return (
      <div className="min-h-screen bg-zinc-950 text-white flex items-center justify-center">
        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  const slide = deck.slides[active]

  return (
    <div className="min-h-screen bg-zinc-950 text-white flex flex-col">
      <header className="h-12 px-5 flex items-center justify-between border-b border-white/10">
        <button onClick={() => id && navigate(`/studies/${id}`)} className="text-sm text-zinc-300 hover:text-white">
          Back
        </button>
        <div className="text-xs text-zinc-400">{active + 1} / {deck.slides.length}</div>
      </header>

      <main className="flex-1 grid grid-cols-[1fr_320px]">
        <section className="flex flex-col justify-center px-16 py-12">
          <div className="text-xs font-bold uppercase tracking-widest text-blue-300 mb-5">{slide.kind.replace("-", " ")}</div>
          <h1 className="text-5xl leading-tight font-semibold max-w-5xl mb-8">{slide.title}</h1>
          <ul className="space-y-4 max-w-5xl list-disc pl-7">
            {slide.body.map((item, i) => (
              <li key={i} className="text-2xl leading-snug text-zinc-100">{item}</li>
            ))}
          </ul>
        </section>

        <aside className="border-l border-white/10 bg-zinc-900/80 px-5 py-5 overflow-y-auto">
          <div className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wider mb-3">Speaker Notes</div>
          {slide.speakerNotes.length > 0 ? (
            <div className="space-y-3">
              {slide.speakerNotes.map((note, i) => (
                <p key={i} className="text-sm text-zinc-300 leading-relaxed">{note}</p>
              ))}
            </div>
          ) : (
            <p className="text-sm text-zinc-500">No notes for this slide.</p>
          )}
        </aside>
      </main>

      <footer className="h-14 border-t border-white/10 flex items-center justify-center gap-2 px-5">
        {deck.slides.map((item, i) => (
          <button
            key={item.id}
            onClick={() => setActive(i)}
            className={`h-2 rounded-full transition-all ${i === active ? "w-8 bg-blue-300" : "w-2 bg-zinc-700 hover:bg-zinc-500"}`}
            title={item.title}
          />
        ))}
      </footer>
    </div>
  )
}
