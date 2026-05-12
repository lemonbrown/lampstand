import PptxGenJS from "pptxgenjs"
import type { Slide, SlideAccent, SlideDeck, SlideDeckTheme, SlideLayout } from "@lampstand/types"
import type { SlideExporter } from "./html-slides.exporter"

type Palette = {
  bg: string
  fg: string
  muted: string
  line: string
  accent: Record<SlideAccent, string>
  accentSoft: Record<SlideAccent, string>
}

const palettes: Record<SlideDeckTheme, Palette> = {
  classic: {
    bg: "FFFFFF",
    fg: "18181B",
    muted: "71717A",
    line: "E4E4E7",
    accent: { blue: "2563EB", green: "059669", amber: "D97706", violet: "7C3AED", slate: "475569" },
    accentSoft: { blue: "EFF6FF", green: "ECFDF5", amber: "FFFBEB", violet: "F5F3FF", slate: "F8FAFC" },
  },
  warm: {
    bg: "FFFCF7",
    fg: "1F2937",
    muted: "78716C",
    line: "E7E5E4",
    accent: { blue: "1D4ED8", green: "047857", amber: "B45309", violet: "6D28D9", slate: "44403C" },
    accentSoft: { blue: "EFF6FF", green: "ECFDF5", amber: "FEF3C7", violet: "F5F3FF", slate: "F5F5F4" },
  },
  teaching: {
    bg: "FFFFFF",
    fg: "111827",
    muted: "6B7280",
    line: "E5E7EB",
    accent: { blue: "1D4ED8", green: "047857", amber: "B45309", violet: "6D28D9", slate: "334155" },
    accentSoft: { blue: "DBEAFE", green: "D1FAE5", amber: "FDE68A", violet: "EDE9FE", slate: "E2E8F0" },
  },
  minimal: {
    bg: "FAFAFA",
    fg: "18181B",
    muted: "71717A",
    line: "E4E4E7",
    accent: { blue: "2563EB", green: "16A34A", amber: "CA8A04", violet: "9333EA", slate: "52525B" },
    accentSoft: { blue: "FAFAFA", green: "FAFAFA", amber: "FAFAFA", violet: "FAFAFA", slate: "FAFAFA" },
  },
}

function fileSafeName(value: string): string {
  return value
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, "")
    .replace(/\s+/g, "-")
    .slice(0, 80)
    .toLowerCase()
}

function bulletText(items: string[]): string {
  return items.map(item => `• ${item}`).join("\n")
}

function accentOf(slide: Slide): SlideAccent {
  return slide.accent ?? "blue"
}

function layoutOf(slide: Slide): SlideLayout {
  if (slide.layout) return slide.layout
  if (slide.kind === "title") return "title"
  if (slide.kind === "passage") return "quote"
  if (slide.kind === "discussion" || slide.kind === "application" || slide.kind === "warmup") return "discussion"
  if (slide.kind === "summary" || slide.kind === "next-week") return "summary"
  return "bullets"
}

function themeOf(deck: SlideDeck): SlideDeckTheme {
  return deck.theme ?? "teaching"
}

function addFooter(pptx: PptxGenJS, page: PptxGenJS.Slide, deck: SlideDeck, slide: Slide, index: number, palette: Palette) {
  page.addText(`${slide.kind.replace("-", " ").toUpperCase()}  ·  ${index + 1} / ${deck.slides.length}`, {
    x: 0.65,
    y: 6.92,
    w: 12,
    h: 0.22,
    fontFace: "Aptos",
    fontSize: 8,
    color: palette.muted,
    margin: 0,
  })
  page.addShape(pptx.ShapeType.line, {
    x: 0.65,
    y: 6.78,
    w: 12,
    h: 0,
    line: { color: palette.line, width: 0.75 },
  })
}

function addNotes(pptx: PptxGenJS, page: PptxGenJS.Slide, slide: Slide, palette: Palette) {
  if (slide.speakerNotes.length === 0) return
  page.addShape(pptx.ShapeType.line, {
    x: 0.65,
    y: 5.84,
    w: 12,
    h: 0,
    line: { color: palette.line, width: 0.75 },
  })
  page.addText("Speaker notes", {
    x: 0.65,
    y: 6.02,
    w: 2,
    h: 0.2,
    fontFace: "Aptos",
    fontSize: 8,
    bold: true,
    color: palette.muted,
    margin: 0,
  })
  page.addText(slide.speakerNotes.join("\n"), {
    x: 0.65,
    y: 6.25,
    w: 12,
    h: 0.38,
    fontFace: "Aptos",
    fontSize: 7.5,
    color: palette.muted,
    fit: "shrink",
    margin: 0,
  })
  page.addNotes(slide.speakerNotes.join("\n"))
}

function addTitle(page: PptxGenJS.Slide, slide: Slide, palette: Palette, accent: string, y = 0.72) {
  page.addText(slide.title, {
    x: 0.75,
    y,
    w: 11.7,
    h: 0.82,
    fontFace: "Aptos Display",
    fontSize: slide.title.length > 42 ? 25 : 31,
    bold: true,
    color: palette.fg,
    fit: "shrink",
    margin: 0,
  })
  page.addShape("rect", {
    x: 0.65,
    y,
    w: 0.06,
    h: 0.78,
    fill: { color: accent },
    line: { color: accent, transparency: 100 },
  })
}

function renderTitle(page: PptxGenJS.Slide, slide: Slide, palette: Palette, accent: string) {
  page.addShape("rect", {
    x: 0,
    y: 0,
    w: 13.333,
    h: 7.5,
    fill: { color: palette.accentSoft[accentOf(slide)] },
    line: { color: palette.accentSoft[accentOf(slide)], transparency: 100 },
  })
  page.addText(slide.title, {
    x: 0.8,
    y: 1.35,
    w: 11.7,
    h: 1.15,
    fontFace: "Aptos Display",
    fontSize: 42,
    bold: true,
    color: palette.fg,
    fit: "shrink",
    margin: 0,
  })
  page.addShape("rect", {
    x: 0.82,
    y: 2.78,
    w: 1.3,
    h: 0.07,
    fill: { color: accent },
    line: { color: accent, transparency: 100 },
  })
  page.addText(slide.body.join("\n"), {
    x: 0.82,
    y: 3.18,
    w: 8.2,
    h: 1.2,
    fontFace: "Aptos",
    fontSize: 22,
    color: palette.muted,
    breakLine: false,
    fit: "shrink",
    margin: 0,
  })
  if (slide.emphasis) {
    page.addText(slide.emphasis, {
      x: 0.85,
      y: 5.82,
      w: 6.5,
      h: 0.3,
      fontFace: "Aptos",
      fontSize: 12,
      bold: true,
      color: accent,
      margin: 0,
    })
  }
}

function renderBullets(page: PptxGenJS.Slide, slide: Slide, palette: Palette, accent: string) {
  addTitle(page, slide, palette, accent)
  page.addText(bulletText(slide.body), {
    x: 1.05,
    y: 2.05,
    w: 11,
    h: slide.speakerNotes.length ? 3.45 : 4.35,
    fontFace: "Aptos",
    fontSize: slide.body.length > 5 ? 17 : 20,
    color: palette.fg,
    breakLine: false,
    fit: "shrink",
    margin: 0,
    valign: "top",
  })
}

function renderQuote(page: PptxGenJS.Slide, slide: Slide, palette: Palette, accent: string) {
  addTitle(page, slide, palette, accent)
  const main = slide.emphasis ?? slide.body[0] ?? ""
  const supporting = slide.body.filter(item => item !== main)
  page.addShape("rect", {
    x: 0.86,
    y: 2.0,
    w: 11.65,
    h: 2.35,
    fill: { color: palette.accentSoft[accentOf(slide)] },
    line: { color: palette.accentSoft[accentOf(slide)], transparency: 100 },
  })
  page.addText(main, {
    x: 1.15,
    y: 2.34,
    w: 11,
    h: 1.45,
    fontFace: "Aptos Display",
    fontSize: 27,
    bold: true,
    italic: true,
    color: palette.fg,
    fit: "shrink",
    margin: 0,
    valign: "middle",
  })
  if (supporting.length > 0) {
    page.addText(bulletText(supporting), {
      x: 1.05,
      y: 4.62,
      w: 11.2,
      h: 1,
      fontFace: "Aptos",
      fontSize: 14,
      color: palette.muted,
      fit: "shrink",
      margin: 0,
    })
  }
}

function renderDiscussion(page: PptxGenJS.Slide, slide: Slide, palette: Palette, accent: string) {
  addTitle(page, slide, palette, accent)
  const questions = slide.body.slice(0, 4)
  questions.forEach((question, index) => {
    const y = 1.95 + index * 0.86
    page.addShape("ellipse", {
      x: 0.9,
      y,
      w: 0.42,
      h: 0.42,
      fill: { color: accent },
      line: { color: accent, transparency: 100 },
    })
    page.addText(String(index + 1), {
      x: 0.9,
      y: y + 0.08,
      w: 0.42,
      h: 0.18,
      align: "center",
      fontFace: "Aptos",
      fontSize: 9,
      bold: true,
      color: "FFFFFF",
      margin: 0,
    })
    page.addText(question, {
      x: 1.55,
      y: y - 0.02,
      w: 10.6,
      h: 0.58,
      fontFace: "Aptos",
      fontSize: questions.length > 3 ? 17 : 20,
      color: palette.fg,
      fit: "shrink",
      margin: 0,
      valign: "middle",
    })
  })
}

function renderSummary(page: PptxGenJS.Slide, slide: Slide, palette: Palette, accent: string) {
  addTitle(page, slide, palette, accent)
  page.addShape("rect", {
    x: 0.86,
    y: 2.05,
    w: 11.65,
    h: 2.05,
    fill: { color: accent },
    line: { color: accent, transparency: 100 },
  })
  page.addText(slide.body[0] ?? "", {
    x: 1.18,
    y: 2.42,
    w: 11,
    h: 1.22,
    fontFace: "Aptos Display",
    fontSize: 24,
    bold: true,
    color: "FFFFFF",
    fit: "shrink",
    margin: 0,
    valign: "middle",
  })
  if (slide.body.length > 1) {
    page.addText(bulletText(slide.body.slice(1)), {
      x: 1.05,
      y: 4.45,
      w: 11.2,
      h: 1.12,
      fontFace: "Aptos",
      fontSize: 16,
      color: palette.fg,
      fit: "shrink",
      margin: 0,
    })
  }
}

export class PptxSlideExporter implements SlideExporter<ArrayBuffer> {
  async export(deck: SlideDeck): Promise<ArrayBuffer> {
    const pptx = new PptxGenJS()
    pptx.author = "Lampstand"
    pptx.company = "Lampstand"
    pptx.subject = deck.subtitle ?? deck.title
    pptx.title = deck.title
    pptx.layout = "LAYOUT_WIDE"
    pptx.theme = {
      headFontFace: "Aptos Display",
      bodyFontFace: "Aptos",
    }

    const palette = palettes[themeOf(deck)]

    deck.slides.forEach((source, index) => {
      const page = pptx.addSlide()
      page.background = { color: palette.bg }
      const accent = palette.accent[accentOf(source)]

      switch (layoutOf(source)) {
        case "title":
          renderTitle(page, source, palette, accent)
          break
        case "quote":
          renderQuote(page, source, palette, accent)
          break
        case "discussion":
          renderDiscussion(page, source, palette, accent)
          break
        case "summary":
          renderSummary(page, source, palette, accent)
          break
        default:
          renderBullets(page, source, palette, accent)
          break
      }

      addNotes(pptx, page, source, palette)
      addFooter(pptx, page, deck, source, index, palette)
    })

    return pptx.write({ outputType: "arraybuffer" }) as Promise<ArrayBuffer>
  }
}

export function pptxFileName(deck: SlideDeck): string {
  return `${fileSafeName(deck.title)}-slides.pptx`
}
