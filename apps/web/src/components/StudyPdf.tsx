import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer"
import type { Study, Session, SeriesGuide, SessionContent } from "@lampstand/types"

const c = {
  black: "#18181b",
  gray700: "#3f3f46",
  gray500: "#71717a",
  gray400: "#a1a1aa",
  gray300: "#d4d4d8",
  gray200: "#e4e4e7",
  gray100: "#f4f4f5",
}

const s = StyleSheet.create({
  page: {
    fontFamily: "Helvetica",
    fontSize: 10,
    color: c.black,
    paddingTop: 54,
    paddingBottom: 54,
    paddingLeft: 54,
    paddingRight: 54,
    lineHeight: 1.5,
  },
  // Cover
  coverTitle: { fontSize: 28, fontFamily: "Helvetica-Bold", marginBottom: 10 },
  coverSub: { fontSize: 12, color: c.gray500, marginBottom: 6 },
  coverMeta: { fontSize: 10, color: c.gray400, marginBottom: 4 },
  coverFooter: { position: "absolute", bottom: 54, left: 54, right: 54 },
  coverFooterText: { fontSize: 9, color: c.gray400, borderTopWidth: 1, borderTopColor: c.gray200, paddingTop: 8 },
  // Labels / dividers
  label: { fontSize: 7.5, fontFamily: "Helvetica-Bold", color: c.gray400, textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 6, marginTop: 16 },
  divider: { borderBottomWidth: 1, borderBottomColor: c.gray200, marginVertical: 12 },
  // Session page header
  weekHeader: { fontSize: 14, fontFamily: "Helvetica-Bold", marginBottom: 3 },
  weekPassage: { fontSize: 10, color: c.gray500, marginBottom: 12 },
  // Generic text
  body: { fontSize: 10, color: c.black, lineHeight: 1.5, marginBottom: 3 },
  bodyGray: { fontSize: 10, color: c.gray700, lineHeight: 1.5, marginBottom: 3 },
  hint: { fontSize: 9, color: c.gray500, fontFamily: "Helvetica-Oblique", marginBottom: 3, marginLeft: 12 },
  bold: { fontFamily: "Helvetica-Bold" },
  // Bullet list
  bulletRow: { flexDirection: "row", marginBottom: 3 },
  bullet: { fontSize: 10, color: c.gray400, marginRight: 6, marginTop: 0.5 },
  bulletText: { flex: 1, fontSize: 10, color: c.black, lineHeight: 1.5 },
  // Goals row
  goalRow: { flexDirection: "row", marginBottom: 3 },
  goalLabel: { fontSize: 10, fontFamily: "Helvetica-Bold", color: c.gray700, width: 36 },
  goalText: { flex: 1, fontSize: 10, color: c.black, lineHeight: 1.5 },
  // Question block
  questionBlock: { marginBottom: 8 },
  questionNum: { fontFamily: "Helvetica-Bold", fontSize: 10 },
  // Schedule table
  tableHeader: { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: c.gray300, paddingBottom: 4, marginBottom: 4 },
  tableRow: { flexDirection: "row", paddingVertical: 4, borderBottomWidth: 1, borderBottomColor: c.gray100 },
  colWk: { width: 28, fontSize: 10 },
  colTitle: { flex: 1.8, fontSize: 10 },
  colPassage: { flex: 1.5, fontSize: 10 },
  colDate: { width: 64, fontSize: 10 },
  colHeaderText: { fontSize: 8, fontFamily: "Helvetica-Bold", color: c.gray400, textTransform: "uppercase" },
  // Passage block
  passageBlockBox: { backgroundColor: c.gray100, padding: 10, marginBottom: 10, borderRadius: 3 },
  passageBlockTitle: { fontSize: 10, fontFamily: "Helvetica-Bold", marginBottom: 2 },
  passageBlockMainPoint: { fontSize: 10, color: c.gray700, marginBottom: 8 },
  tagRow: { flexDirection: "row", flexWrap: "wrap", gap: 4, marginTop: 4 },
  tag: { fontSize: 8.5, color: c.gray500, backgroundColor: c.gray200, paddingHorizontal: 5, paddingVertical: 2, borderRadius: 3 },
})

function Divider() {
  return <View style={s.divider} />
}

function Label({ children }: { children: string }) {
  return <Text style={s.label}>{children}</Text>
}

function Bullet({ text }: { text: string }) {
  return (
    <View style={s.bulletRow}>
      <Text style={s.bullet}>›</Text>
      <Text style={s.bulletText}>{text}</Text>
    </View>
  )
}

function CoverPage({ study }: { study: Study }) {
  return (
    <Page size="LETTER" style={s.page}>
      <View style={{ flex: 1, justifyContent: "center" }}>
        <Text style={s.coverTitle}>{study.title}</Text>
        <Text style={s.coverSub}>{study.topic}</Text>
        <Text style={s.coverSub}>{study.angle.title}</Text>
        <Text style={{ ...s.coverMeta, marginTop: 16 }}>
          {study.context.weekCount} sessions · {study.context.sessionMinutes} min each
        </Text>
        {study.angle.description ? (
          <Text style={{ ...s.coverMeta, marginTop: 8, maxWidth: 360 }}>{study.angle.description}</Text>
        ) : null}
      </View>
      <View style={s.coverFooter}>
        <Text style={s.coverFooterText}>Teacher's Guide</Text>
      </View>
    </Page>
  )
}

function SeriesGuidePage({ guide }: { guide: SeriesGuide }) {
  return (
    <Page size="LETTER" style={s.page}>
      <Text style={{ fontSize: 16, fontFamily: "Helvetica-Bold", marginBottom: 4 }}>Series Background</Text>
      <Divider />

      {guide.background.author && (
        <>
          <Label>Author</Label>
          <Text style={s.body}>{guide.background.author}</Text>
        </>
      )}

      <Label>Date & Audience</Label>
      <Text style={s.body}>{guide.background.dateAndAudience}</Text>

      <Label>Purpose</Label>
      <Text style={s.body}>{guide.background.purpose}</Text>

      <Label>Historical Context</Label>
      <Text style={s.body}>{guide.background.historicalContext}</Text>

      {guide.themes.length > 0 && (
        <>
          <Label>Major Themes</Label>
          {guide.themes.map((t, i) => <Bullet key={i} text={t} />)}
        </>
      )}

      {guide.outline.length > 0 && (
        <>
          <Label>Outline</Label>
          {guide.outline.map((item, i) => (
            <View key={i} style={{ marginBottom: 6 }}>
              <Text style={{ ...s.body, fontFamily: "Helvetica-Bold" }}>{item.section}</Text>
              <Text style={{ ...s.bodyGray, marginLeft: 10 }}>{item.description}</Text>
            </View>
          ))}
        </>
      )}

      {guide.glossary.length > 0 && (
        <>
          <Label>Glossary</Label>
          {guide.glossary.map((entry, i) => (
            <View key={i} style={{ ...s.bulletRow, marginBottom: 5 }}>
              <Text style={{ ...s.body, fontFamily: "Helvetica-Bold", width: 90 }}>{entry.term}</Text>
              <Text style={{ ...s.bodyGray, flex: 1 }}>{entry.definition}</Text>
            </View>
          ))}
        </>
      )}

      {guide.recommendedReading.length > 0 && (
        <>
          <Label>Recommended Reading</Label>
          {guide.recommendedReading.map((book, i) => (
            <View key={i} style={{ marginBottom: 6 }}>
              <Text style={{ ...s.body, fontFamily: "Helvetica-Bold" }}>{book.title}</Text>
              <Text style={s.bodyGray}>{book.author}</Text>
              {book.note && <Text style={s.hint}>{book.note}</Text>}
            </View>
          ))}
        </>
      )}
    </Page>
  )
}

function SchedulePage({ study, sessions }: { study: Study; sessions: Session[] }) {
  function formatDate(session: Session): string {
    const dateStr = session.scheduledDate ?? (() => {
      if (!study.startDate) return null
      const d = new Date(study.startDate + "T00:00:00")
      d.setDate(d.getDate() + (session.week - 1) * study.cadenceDays)
      return d.toISOString().slice(0, 10)
    })()
    if (!dateStr) return "—"
    const d = new Date(dateStr + "T00:00:00")
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric" })
  }

  return (
    <Page size="LETTER" style={s.page}>
      <Text style={{ fontSize: 16, fontFamily: "Helvetica-Bold", marginBottom: 4 }}>Session Overview</Text>
      <Divider />
      <View style={s.tableHeader}>
        <Text style={{ ...s.colWk, ...s.colHeaderText }}>Wk</Text>
        <Text style={{ ...s.colTitle, ...s.colHeaderText }}>Title</Text>
        <Text style={{ ...s.colPassage, ...s.colHeaderText }}>Passage</Text>
        <Text style={{ ...s.colDate, ...s.colHeaderText }}>Date</Text>
      </View>
      {sessions.map(session => (
        <View key={session.week} style={s.tableRow}>
          <Text style={{ ...s.colWk, color: c.gray400 }}>{session.week}</Text>
          <Text style={s.colTitle}>{session.title}</Text>
          <Text style={{ ...s.colPassage, color: c.gray700 }}>{session.passage}</Text>
          <Text style={{ ...s.colDate, color: c.gray500 }}>{formatDate(session)}</Text>
        </View>
      ))}
    </Page>
  )
}

function PassageBlockSection({ content: session }: { content: SessionContent }) {
  return (
    <>
      {session.passageBlocks.map((block, i) => (
        <View key={i} style={s.passageBlockBox} wrap={false}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 4 }}>
            <Text style={s.passageBlockTitle}>{block.passage}</Text>
            <Text style={{ fontSize: 9, color: c.gray400 }}>{block.durationMinutes} min</Text>
          </View>
          <Text style={{ ...s.passageBlockMainPoint, fontFamily: "Helvetica-Oblique" }}>
            Main Point: {block.mainPoint}
          </Text>

          {block.notes.length > 0 && (
            <>
              <Text style={{ ...s.label, marginTop: 4 }}>Teaching Notes</Text>
              {block.notes.map((note, j) => (
                <View key={j} style={{ marginBottom: 6 }}>
                  <Text style={{ ...s.body, fontFamily: "Helvetica-Bold" }}>{note.point}</Text>
                  {note.details.map((d, k) => <Bullet key={k} text={d} />)}
                </View>
              ))}
            </>
          )}

          {block.crossReferences.length > 0 && (
            <>
              <Text style={{ ...s.label, marginTop: 6 }}>Cross References</Text>
              <View style={s.tagRow}>
                {block.crossReferences.map((ref, j) => (
                  <Text key={j} style={s.tag}>{ref}</Text>
                ))}
              </View>
            </>
          )}

          {block.keyTerms.length > 0 && (
            <>
              <Text style={{ ...s.label, marginTop: 6 }}>Key Terms</Text>
              {block.keyTerms.map((kt, j) => (
                <View key={j} style={{ ...s.bulletRow, marginBottom: 4 }}>
                  <Text style={{ ...s.body, fontFamily: "Helvetica-Bold", width: 80 }}>{kt.term}</Text>
                  <Text style={{ ...s.bodyGray, flex: 1 }}>{kt.definition}</Text>
                </View>
              ))}
            </>
          )}
        </View>
      ))}
    </>
  )
}

function SessionPage({ session, leaders }: { session: Session; leaders: Map<string, string> }) {
  const content = session.content
  const leaderName = session.assignedLeaderId ? leaders.get(session.assignedLeaderId) : null

  return (
    <Page size="LETTER" style={s.page}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 2 }}>
        <Text style={s.weekHeader}>Week {session.week}  ·  {session.title}</Text>
        {leaderName && (
          <Text style={{ fontSize: 9, color: c.gray400, paddingTop: 3 }}>{leaderName}</Text>
        )}
      </View>
      <Text style={s.weekPassage}>{session.passage}</Text>
      <Divider />

      {!content ? (
        <Text style={{ ...s.bodyGray, fontFamily: "Helvetica-Oblique" }}>Content not yet generated for this session.</Text>
      ) : (
        <>
          {/* Teacher Notes */}
          {content.teacherNotes.length > 0 && (
            <>
              <Label>Teacher Notes</Label>
              {content.teacherNotes.map((note, i) => <Bullet key={i} text={note} />)}
            </>
          )}

          {/* Goals */}
          <Label>Goals</Label>
          {content.goals.know.map((g, i) => (
            <View key={i} style={s.goalRow}>
              <Text style={s.goalLabel}>{i === 0 ? "Know" : ""}</Text>
              <Text style={{ ...s.goalText }}>{g}</Text>
            </View>
          ))}
          {content.goals.feel.map((g, i) => (
            <View key={i} style={s.goalRow}>
              <Text style={s.goalLabel}>{i === 0 ? "Feel" : ""}</Text>
              <Text style={s.goalText}>{g}</Text>
            </View>
          ))}
          {content.goals.act.map((g, i) => (
            <View key={i} style={s.goalRow}>
              <Text style={s.goalLabel}>{i === 0 ? "Act" : ""}</Text>
              <Text style={s.goalText}>{g}</Text>
            </View>
          ))}

          <Divider />

          {/* Opening Question */}
          <Label>{`Opening Question  (${content.openingQuestion.durationMinutes} min)`}</Label>
          <Text style={s.body}>{content.openingQuestion.question}</Text>

          {/* Introduction */}
          <Label>{`Introduction  (${content.introduction.durationMinutes} min)`}</Label>
          <Text style={s.body}>{content.introduction.text}</Text>

          <Divider />

          {/* Passage Blocks */}
          <Label>The Text</Label>
          <PassageBlockSection content={content} />

          <Divider />

          {/* Discussion Questions */}
          <Label>{`Discussion Questions  (${content.questions.durationMinutes} min)`}</Label>

          <Text style={{ ...s.body, fontFamily: "Helvetica-Bold", marginTop: 4, marginBottom: 4 }}>Observation</Text>
          {content.questions.observation.map((q, i) => (
            <View key={i} style={s.questionBlock} wrap={false}>
              <Text style={s.body}>{i + 1}.  {q.question}</Text>
              {q.teacherHint && <Text style={s.hint}>Hint: {q.teacherHint}</Text>}
            </View>
          ))}

          <Text style={{ ...s.body, fontFamily: "Helvetica-Bold", marginTop: 6, marginBottom: 4 }}>Interpretation</Text>
          {content.questions.interpretation.map((q, i) => (
            <View key={i} style={s.questionBlock} wrap={false}>
              <Text style={s.body}>{i + 1}.  {q.question}</Text>
              {q.teacherHint && <Text style={s.hint}>Hint: {q.teacherHint}</Text>}
            </View>
          ))}

          <Text style={{ ...s.body, fontFamily: "Helvetica-Bold", marginTop: 6, marginBottom: 4 }}>Application</Text>
          {content.questions.application.map((q, i) => (
            <View key={i} style={s.questionBlock} wrap={false}>
              <Text style={s.body}>{i + 1}.  {q.question}</Text>
              {q.teacherHint && <Text style={s.hint}>Hint: {q.teacherHint}</Text>}
            </View>
          ))}

          {/* Next Week */}
          <Divider />
          <Label>Next Week</Label>
          <Text style={s.body}>{content.nextWeekReading}</Text>
        </>
      )}
    </Page>
  )
}

export function StudyDocument({ study, sessions, leaderNames }: {
  study: Study
  sessions: Session[]
  leaderNames: Map<string, string>
}) {
  return (
    <Document title={study.title} author="Lampstand">
      <CoverPage study={study} />
      {study.seriesGuide && <SeriesGuidePage guide={study.seriesGuide} />}
      <SchedulePage study={study} sessions={sessions} />
      {sessions.map(session => (
        <SessionPage key={session.week} session={session} leaders={leaderNames} />
      ))}
    </Document>
  )
}
