import type { SlideDeck } from "@lampstand/types"

export interface SlideExporter<TOutput> {
  export(deck: SlideDeck): Promise<TOutput> | TOutput
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;")
}

export class HtmlSlideExporter implements SlideExporter<string> {
  export(deck: SlideDeck): string {
    const slides = deck.slides.map((slide, index) => `
      <section class="slide" id="${escapeHtml(slide.id)}">
        <div class="slide-count">${index + 1} / ${deck.slides.length}</div>
        <p class="kind">${escapeHtml(slide.kind.replace("-", " "))}</p>
        <h1>${escapeHtml(slide.title)}</h1>
        <ul>
          ${slide.body.map(item => `<li>${escapeHtml(item)}</li>`).join("")}
        </ul>
        ${slide.speakerNotes.length ? `
          <aside>
            <strong>Speaker notes</strong>
            ${slide.speakerNotes.map(note => `<p>${escapeHtml(note)}</p>`).join("")}
          </aside>
        ` : ""}
      </section>
    `).join("")

    return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeHtml(deck.title)}</title>
    <style>
      :root { color-scheme: light; font-family: Inter, ui-sans-serif, system-ui, sans-serif; }
      body { margin: 0; background: #f4f4f5; color: #18181b; }
      main { scroll-snap-type: y mandatory; height: 100vh; overflow-y: auto; }
      .slide { min-height: 100vh; scroll-snap-align: start; padding: 72px 88px; display: flex; flex-direction: column; justify-content: center; background: white; border-bottom: 1px solid #e4e4e7; position: relative; }
      .slide-count { position: absolute; top: 28px; right: 36px; color: #a1a1aa; font-size: 13px; }
      .kind { margin: 0 0 14px; color: #2563eb; text-transform: uppercase; letter-spacing: .08em; font-size: 13px; font-weight: 700; }
      h1 { font-size: clamp(34px, 5vw, 62px); line-height: 1.02; margin: 0 0 28px; max-width: 1000px; }
      ul { margin: 0; padding-left: 1.1em; max-width: 980px; }
      li { font-size: clamp(22px, 2.6vw, 34px); line-height: 1.25; margin: 14px 0; }
      aside { margin-top: 44px; max-width: 900px; color: #52525b; border-top: 1px solid #e4e4e7; padding-top: 18px; }
      aside p { margin: 8px 0 0; font-size: 16px; line-height: 1.45; }
      @media print {
        main { height: auto; overflow: visible; }
        .slide { page-break-after: always; min-height: 100vh; }
      }
    </style>
  </head>
  <body>
    <main>${slides}</main>
  </body>
</html>`
  }
}
