import { useState } from "react";
import { ArrowLeft, ArrowRight, Compass, Loader2, RotateCcw, Send, Sparkles } from "lucide-react";
import { apiRequest } from "./lib/api";

const QUESTIONS = [
  {
    id: "activity",
    title: "Qaysi mashg'ulot bilan soatlab zerikmasdan shug'ullana olasiz?",
    options: [
      "Kod yozish, ilova yoki texnologik yechim yaratish",
      "Murakkab matematik masala yoki mantiqiy boshqotirma yechish",
      "Odamlar bilan muloqot qilish, muzokara yoki loyiha boshqarish",
      "Inson salomatligi, biologiya va tabiiy jarayonlarni o'rganish",
      "Tarix, qonunlar, chet tillari va matnlar bilan ishlash",
    ],
  },
  {
    id: "subjects",
    title: "Maktab yoki litseyda qaysi fanlar sizga eng oson va qiziq?",
    options: [
      "Informatika va matematika",
      "Matematika va fizika",
      "Biologiya va kimyo",
      "Ingliz tili, ona tili va tarix",
      "Iqtisodiyot, matematika va chet tili",
    ],
  },
  {
    id: "impact",
    title: "Kelajakda qanday muammoni hal qilishni xohlaysiz?",
    options: [
      "Millionlab insonlar ishlatadigan raqamli mahsulot yaratish",
      "Yangi biznes, startap yoki moliyaviy tizim qurish",
      "Kasalliklarni davolash va tibbiyotni rivojlantirish",
      "Energetika, qurilish yoki zamonaviy texnika loyihalash",
      "Adolatni himoya qilish va xalqaro aloqalarni rivojlantirish",
    ],
  },
  {
    id: "studyLocation",
    title: "Qayerda o'qishni rejalashtiryapsiz?",
    options: [
      "O'zbekiston va xorijiy universitetlarni birga ko'rib chiqaman",
      "Asosan chet el (AQSh, Yevropa, Koreya, Singapur)",
      "Asosan O'zbekiston OTMlari (davlat yoki xalqaro filial)",
    ],
  },
  {
    id: "budgetGoal",
    title: "Moliyaviy maqsadingiz va tayyorgarlik darajangiz qanday?",
    options: [
      "100% grant / byudjet o'rin kerak, kuchli tayyorlanishga tayyorman",
      "Qisman grant + maqbul kontrakt varianti ham mos",
      "Kontrakt to'lay olaman, asosiysi sifatli diplom va tez karyera",
    ],
  },
];

const QUICK_PROMPTS = [
  "Hozirgi sertifikatlarim bilan qaysi universitetlarga grant yutishim mumkin?",
  "Dasturlashdan qaysi yo'nalishni tanlasam tezroq ish topaman?",
  "Keyingi 3 oylik aniq o'quv rejamni tuzib ber.",
];

export default function AiPage({
  token,
  user,
  onUserUpdated,
  onOpenRoadmap,
  onOpenUniversities,
}) {
  const [step, setStep] = useState(0);
  const savedAnswers = user.aiRecommendation?.answers || user.aiAnswers || [];
  const [answers, setAnswers] = useState(() =>
    Array.isArray(savedAnswers)
      ? Object.fromEntries(QUESTIONS.map((q, index) => [q.id, savedAnswers[index] || ""]))
      : savedAnswers
  );
  const [showQuiz, setShowQuiz] = useState(null);
  const [mode, setMode] = useState("finder");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [question, setQuestion] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState("");
  const [failedQuestion, setFailedQuestion] = useState("");
  const [qaHistory, setQaHistory] = useState([]);

  const result = user.aiRecommendation;
  const shouldShowQuiz = showQuiz ?? !result;
  const currentQ = QUESTIONS[step];
  const selectedOption = answers[currentQ.id] || "";
  const pct = Math.round(((step + 1) / QUESTIONS.length) * 100);

  const handleSubmit = async () => {
    setError("");
    const answerList = QUESTIONS.map((q) => answers[q.id] || "");
    if (answerList.some((answer) => !answer)) {
      setError("Davom etishdan oldin barcha 5 ta savolga javob bering.");
      return;
    }
    setSubmitting(true);
    try {
      const data = await apiRequest(
        "/api/ai/recommend",
        {
          method: "POST",
          body: JSON.stringify({ answers: answerList }),
        },
        token
      );
      const recommendation = data.recommendation || data;
      onUserUpdated({
        ...user,
        aiAnswers: answerList,
        aiRecommendation: recommendation,
        latestAiRecommendation: recommendation,
      });
      setShowQuiz(false);
      setMode("finder");
    } catch (err) {
      setError(err instanceof Error ? err.message : "AI tahlilida xatolik yuz berdi.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleAnalyzeSubmit = async (e, preset) => {
    e?.preventDefault();
    const cleanQ = (preset ?? question).trim();
    if (cleanQ.length < 10) {
      setAnalyzeError("Savolingizni kamida 10 ta belgi bilan yozing.");
      return;
    }
    setAnalyzeError("");
    setFailedQuestion(cleanQ);
    setAnalyzing(true);
    try {
      const data = await apiRequest(
        "/api/ai/analyze",
        {
          method: "POST",
          body: JSON.stringify({ text: cleanQ }),
        },
        token
      );
      const analysis = data.analysis || {};
      const answer = [
        analysis.summary,
        Array.isArray(analysis.topFields) && analysis.topFields.length
          ? `Tavsiya etilgan yo'nalishlar: ${analysis.topFields.join(", ")}`
          : "",
        Array.isArray(analysis.strengths) && analysis.strengths.length
          ? `Kuchli jihatlar: ${analysis.strengths.join(", ")}`
          : "",
        Array.isArray(analysis.actionPlan) && analysis.actionPlan.length
          ? `Reja:\n${analysis.actionPlan.map((item, index) => `${index + 1}. ${item}`).join("\n")}`
          : "",
      ]
        .filter(Boolean)
        .join("\n\n");
      setQaHistory((prev) => [{ q: cleanQ, a: answer || "Tahlil tayyor.", at: new Date().toISOString() }, ...prev]);
      setFailedQuestion("");
      if (!preset) setQuestion("");
    } catch (err) {
      setAnalyzeError(err instanceof Error ? err.message : "AI javob bera olmadi.");
    } finally {
      setAnalyzing(false);
    }
  };

  const analyzerBlock = (
    <section className="rounded-[16px] border border-[#232B3E] bg-[#121722] p-6">
      <div className="flex items-center gap-2 text-xs font-medium text-[#10B981]">
        <Sparkles className="h-4 w-4" />
        <span>Shaxsiy AI tahlilchi</span>
      </div>
      <h2 className="mt-1.5 text-lg font-bold text-[#EDF0F7]">
        Savolingizni yozing — darhol tahlil qilib beramiz
      </h2>
      <p className="mt-1 text-xs text-[#98A4BC]">Sertifikat, yo&apos;l xaritasi va OTM katalogi asosida.</p>

      <div className="mt-4 flex flex-wrap gap-2">
        {QUICK_PROMPTS.map((p) => (
          <button
            key={p}
            type="button"
            disabled={analyzing}
            onClick={() => handleAnalyzeSubmit(undefined, p)}
            className="rounded-[8px] border border-[#2D374E] bg-[#0B0E14] px-3 py-1.5 text-left text-xs text-[#C2CBE0] transition-colors hover:border-[#5B6CFA] hover:text-white disabled:opacity-50"
          >
            {p}
          </button>
        ))}
      </div>

      <form onSubmit={(e) => handleAnalyzeSubmit(e)} className="mt-4 flex flex-col gap-2.5 sm:flex-row">
        <input
          aria-label="AI tahlilchiga savol"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          disabled={analyzing}
          placeholder="Masalan: IELTS 7.0 va Frontend bilan qaysi OTMga topshiray?"
          className="flex-1 rounded-[10px] border border-[#232B3E] bg-[#0B0E14] px-4 py-2.5 text-sm text-[#EDF0F7] placeholder-[#6B768E] outline-none focus:border-[#5B6CFA]"
        />
        <button
          type="submit"
          disabled={analyzing}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-[10px] bg-[#5B6CFA] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#4A5BE8] disabled:opacity-60"
        >
          {analyzing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          <span>{analyzing ? "Tahlil qilinmoqda..." : "Tahlil qilish"}</span>
        </button>
      </form>

      {analyzeError && (
        <div
          className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300"
          role="alert"
        >
          <span>{analyzeError}</span>
          {failedQuestion && (
            <button
              type="button"
              onClick={() => handleAnalyzeSubmit(undefined, failedQuestion)}
              className="font-semibold underline hover:text-white"
            >
              Qayta urinish
            </button>
          )}
        </div>
      )}

      {qaHistory.length > 0 && (
        <div className="mt-5 flex flex-col gap-3">
          {qaHistory.map((item, idx) => (
            <div key={`${item.at}-${idx}`} className="rounded-[12px] border border-[#232B3E] bg-[#0B0E14] p-4">
              <div className="text-xs font-semibold text-[#5B6CFA]">Savol: {item.q}</div>
              <div className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[#D8DFEE]">{item.a}</div>
            </div>
          ))}
        </div>
      )}
    </section>
  );

  const modeTabs = (
    <div className="mb-6 flex w-fit gap-1 rounded-[10px] bg-[#121722] p-1">
      <button
        type="button"
        onClick={() => setMode("finder")}
        className={`inline-flex items-center gap-1.5 rounded-[8px] px-4 py-2 text-xs font-semibold transition-colors ${
          mode === "finder" ? "bg-[#5B6CFA] text-white" : "text-[#98A4BC] hover:text-white"
        }`}
      >
        <Compass className="h-3.5 w-3.5" /> 5-savolli diagnostika
      </button>
      <button
        type="button"
        onClick={() => setMode("analyze")}
        className={`inline-flex items-center gap-1.5 rounded-[8px] px-4 py-2 text-xs font-semibold transition-colors ${
          mode === "analyze" ? "bg-[#10B981] text-[#052E20]" : "text-[#98A4BC] hover:text-white"
        }`}
      >
        <Sparkles className="h-3.5 w-3.5" /> Erkin AI tahlil
      </button>
    </div>
  );

  if (mode === "analyze") {
    return (
      <div className="animate-fade-up flex flex-col gap-2">
        {modeTabs}
        {analyzerBlock}
      </div>
    );
  }

  if (!shouldShowQuiz && result) {
    const uzUnis = result.universities.filter((u) => u.region === "uzbekistan");
    const globalUnis = result.universities.filter((u) => u.region === "global");
    return (
      <div className="animate-fade-up flex flex-col gap-8">
        <div>
          {modeTabs}
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-[#10B981]">AI tahlil natijasi</p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
                Sizga eng mos 3 ta yo&apos;nalish
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#98A4BC]">{result.summary}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setStep(0);
                setError("");
                setShowQuiz(true);
              }}
              className="inline-flex shrink-0 items-center gap-2 rounded-[10px] border border-[#2D374E] bg-[#181F2E] px-4 py-2 text-xs font-semibold whitespace-nowrap text-[#EDF0F7] hover:bg-[#222B3F]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Testni qayta topshirish</span>
            </button>
          </div>
        </div>

        <div className="grid gap-5 lg:grid-cols-3">
          {result.fields.map((field, idx) => (
            <article
              key={field.slug}
              className="flex flex-col justify-between rounded-[16px] border border-[#232B3E] bg-[#121722] p-6"
            >
              <div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#8F9BB3]">0{idx + 1}. Tavsiya</span>
                  <span className="font-mono font-semibold tabular-nums text-[#10B981]">
                    {field.matchPercent}% moslik
                  </span>
                </div>
                <h2 className="mt-2.5 text-lg font-bold text-[#EDF0F7]">{field.name}</h2>
                <p className="mt-2 text-sm leading-relaxed text-[#98A4BC]">{field.reason}</p>

                <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-[#1D2536]">
                  <div
                    className="h-full rounded-full bg-[#5B6CFA]"
                    style={{ width: `${Math.min(100, Math.max(10, field.matchPercent))}%` }}
                  />
                </div>

                <div className="mt-4 border-t border-[#232B3E] pt-3 text-xs text-[#8F9BB3]">
                  <div className="font-medium text-[#EDF0F7]">Kerakli ko&apos;nikmalar</div>
                  <div className="mt-1">{field.skills.join(" · ") || field.careerPaths.join(" · ")}</div>
                </div>
                {field.recommendedExams.length > 0 && (
                  <div className="mt-3 text-xs text-[#8F9BB3]">
                    <div className="font-medium text-[#EDF0F7]">Kerakli sertifikatlar</div>
                    <div className="mt-1">{field.recommendedExams.join(" · ")}</div>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => onOpenRoadmap(field.roadmapId)}
                className="mt-5 w-full rounded-[10px] border border-[#2D374E] bg-[#181F2E] py-2 text-xs font-semibold text-[#EDF0F7] transition-colors hover:border-[#5B6CFA]"
              >
                Yo&apos;l xaritasini ochish →
              </button>
            </article>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <section className="rounded-[16px] border border-[#232B3E] bg-[#121722] p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#EDF0F7]">O&apos;zbekiston universitetlari</h2>
              <button
                type="button"
                onClick={onOpenUniversities}
                className="text-xs font-medium text-[#5B6CFA] hover:underline"
              >
                Barchasi →
              </button>
            </div>
            <div className="mt-4 divide-y divide-[#232B3E]">
              {uzUnis.map((u) => (
                <div key={u.slug} className="py-3.5 first:pt-0 last:pb-0">
                  <div className="text-sm font-semibold text-[#EDF0F7]">{u.name}</div>
                  <div className="mt-0.5 text-xs text-[#10B981]">{u.country}</div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#98A4BC]">{u.fitReason}</p>
                </div>
              ))}
              {uzUnis.length === 0 && (
                <p className="text-sm text-[#8F9BB3]">Katalogdagi barcha OTMlarni universitetlar bo&apos;limida ko&apos;ring.</p>
              )}
            </div>
          </section>

          <section className="rounded-[16px] border border-[#232B3E] bg-[#121722] p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#EDF0F7]">Chet el universitetlari</h2>
              <button
                type="button"
                onClick={onOpenUniversities}
                className="text-xs font-medium text-[#5B6CFA] hover:underline"
              >
                Barchasi →
              </button>
            </div>
            <div className="mt-4 divide-y divide-[#232B3E]">
              {globalUnis.map((u) => (
                <div key={u.slug} className="py-3.5 first:pt-0 last:pb-0">
                  <div className="text-sm font-semibold text-[#EDF0F7]">{u.name}</div>
                  <div className="mt-0.5 text-xs text-[#5B6CFA]">{u.country}</div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#98A4BC]">{u.fitReason}</p>
                </div>
              ))}
              {globalUnis.length === 0 && (
                <p className="text-sm text-[#8F9BB3]">Xorijiy universitetlarni katalogdan ko&apos;ring.</p>
              )}
            </div>
          </section>
        </div>

        {result.actionPlan.length > 0 && (
          <section className="rounded-[16px] border border-[#232B3E] bg-[#121722] p-6">
            <h2 className="text-base font-semibold text-[#EDF0F7]">Keyingi 90 kunlik harakat rejasi</h2>
            <ol className="mt-4 grid gap-3 sm:grid-cols-2">
              {result.actionPlan.map((stepText, idx) => (
                <li key={idx} className="flex items-start gap-3 text-sm text-[#B3BDD1]">
                  <span className="font-mono text-xs font-semibold tabular-nums text-[#5B6CFA]">
                    0{idx + 1}
                  </span>
                  <span>{stepText}</span>
                </li>
              ))}
            </ol>
          </section>
        )}

        {analyzerBlock}
      </div>
    );
  }

  return (
    <div className="animate-fade-up mx-auto max-w-2xl">
      {modeTabs}
      <div className="flex items-center gap-2 text-xs font-medium text-[#5B6CFA]">
        <Compass className="h-4 w-4" />
        <span>AI yo&apos;nalish diagnostikasi</span>
      </div>
      <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
        5 ta savol bilan o&apos;zingizga mos sohani toping
      </h1>
      <p className="mt-2 text-sm text-[#98A4BC]">
        Javoblaringiz asosida 3 ta mos yo&apos;nalish va OTMlar tanlanadi.
      </p>

      <div className="mt-8">
        <div className="mb-2 flex items-center justify-between text-xs text-[#8F9BB3]">
          <span>
            Savol {step + 1} / {QUESTIONS.length}
          </span>
          <span className="font-mono tabular-nums">{pct}%</span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#1D2536]">
          <div className="h-full rounded-full bg-[#5B6CFA] transition-all duration-200" style={{ width: `${pct}%` }} />
        </div>
      </div>

      <div className="mt-6 rounded-[18px] border border-[#232B3E] bg-[#121722] p-6 sm:p-8">
        <h2 className="text-lg font-semibold leading-snug text-[#EDF0F7] sm:text-xl">{currentQ.title}</h2>

        <div className="mt-6 flex flex-col gap-3">
          {currentQ.options.map((opt) => {
            const active = selectedOption === opt;
            return (
              <button
                key={opt}
                type="button"
                onClick={() => setAnswers((prev) => ({ ...prev, [currentQ.id]: opt }))}
                className={`flex w-full items-center justify-between gap-4 rounded-[12px] border px-4 py-3.5 text-left text-sm transition-colors ${
                  active
                    ? "border-[#5B6CFA] bg-[#5B6CFA]/15 text-white"
                    : "border-[#232B3E] bg-[#0E121A] text-[#C2CBE0] hover:border-[#3A4663]"
                }`}
              >
                <span>{opt}</span>
                <span
                  className={`h-4 w-4 shrink-0 rounded-full border ${
                    active ? "border-4 border-[#9EA8FF] bg-[#5B6CFA]" : "border-[#4A556E]"
                  }`}
                />
              </button>
            );
          })}
        </div>

        {error && (
          <div
            className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-300"
            role="alert"
          >
            <span>{error}</span>
            <button type="button" onClick={handleSubmit} className="font-semibold underline hover:text-white">
              Qayta urinish
            </button>
          </div>
        )}

        <div className="mt-7 flex items-center justify-between gap-3">
          <button
            type="button"
            disabled={step === 0 || submitting}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#2D374E] bg-[#181F2E] px-4 py-2.5 text-xs font-semibold text-[#C2CBE0] disabled:opacity-40"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Orqaga</span>
          </button>

          {step < QUESTIONS.length - 1 ? (
            <button
              type="button"
              disabled={!selectedOption}
              onClick={() => setStep((s) => s + 1)}
              className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#5B6CFA] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#4A5BE8] disabled:opacity-40"
            >
              <span>Keyingisi</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              disabled={!selectedOption || submitting}
              onClick={handleSubmit}
              className="inline-flex items-center gap-2 rounded-[10px] bg-[#10B981] px-5 py-2.5 text-sm font-semibold text-[#052E20] hover:bg-[#0FA976] disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Tahlil qilinmoqda...</span>
                </>
              ) : (
                <>
                  <span>Natijani olish</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {result && (
        <button
          type="button"
          onClick={() => setShowQuiz(false)}
          className="mt-4 text-xs font-medium text-[#8F9BB3] hover:text-[#EDF0F7]"
        >
          ← Avvalgi natijaga qaytish
        </button>
      )}
    </div>
  );
}