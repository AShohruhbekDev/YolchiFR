import { useMemo, useState } from "react";
import { Check, Clock, GraduationCap, Search, X } from "lucide-react";
import { ROADMAPS } from "./data/roadmaps";
import { apiRequest } from "./lib/api";
import { calculateRoadmapStats } from "./utils/matching";

const EMPTY_PROGRESS = {};

export default function RoadmapPage({
  token,
  user,
  initialTrackId,
  onProgressUpdated,
  onFindTeacher,
}) {
  const [selectedTrackId, setSelectedTrackId] = useState(
    initialTrackId && ROADMAPS.some((r) => r.id === initialTrackId) ? initialTrackId : ROADMAPS[0].id
  );
  const [categoryFilter, setCategoryFilter] = useState("Hammasi");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [activeStage, setActiveStage] = useState(null);
  const [selectedTopic, setSelectedTopic] = useState(null);
  const [savingTopic, setSavingTopic] = useState(null);
  const [error, setError] = useState("");

  const categories = useMemo(
    () => ["Hammasi", ...Array.from(new Set(ROADMAPS.map((r) => r.category)))],
    []
  );
  const visibleTracks = useMemo(
    () => (categoryFilter === "Hammasi" ? ROADMAPS : ROADMAPS.filter((r) => r.category === categoryFilter)),
    [categoryFilter]
  );

  const track = ROADMAPS.find((r) => r.id === selectedTrackId) || ROADMAPS[0];
  const progressMap = user.roadmapProgress?.[track.id] || EMPTY_PROGRESS;
  const stats = calculateRoadmapStats(progressMap, track.topics.length);

  const stageSummaries = useMemo(() => {
    return track.stages.map((title, idx) => {
      const stageTopics = track.topics.filter((t) => t.stageIndex === idx);
      const done = stageTopics.filter((t) => progressMap[String(t.number)] === "done").length;
      const inProg = stageTopics.filter((t) => progressMap[String(t.number)] === "in_progress").length;
      return { idx, title, total: stageTopics.length, done, inProg };
    });
  }, [track, progressMap]);

  const filteredTopics = useMemo(() => {
    const q = search.trim().toLowerCase();
    return track.topics.filter((t) => {
      if (activeStage !== null && t.stageIndex !== activeStage) return false;
      const st = progressMap[String(t.number)] || "todo";
      if (statusFilter !== "all" && st !== statusFilter) return false;
      if (
        q &&
        !t.title.toLowerCase().includes(q) &&
        !t.stageTitle.toLowerCase().includes(q) &&
        String(t.number) !== q
      ) {
        return false;
      }
      return true;
    });
  }, [track, progressMap, search, statusFilter, activeStage]);

  const updateTopicStatus = async (topicNumber, status) => {
    setError("");
    setSavingTopic(topicNumber);
    try {
      const data = await apiRequest(
        "/api/roadmaps/progress",
        {
          method: "PUT",
          body: JSON.stringify({ trackId: track.id, topicNumber, status }),
        },
        token
      );
      onProgressUpdated(data.roadmapProgress);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Holatni saqlashda xatolik.");
    } finally {
      setSavingTopic(null);
    }
  };

  return (
    <div className="animate-fade-up flex flex-col gap-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <p className="text-xs font-medium text-[#10B981]">Interaktiv 100 mavzuli yo&apos;l xaritasi</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">{track.title}</h1>
          <p className="mt-1.5 max-w-2xl text-sm text-[#98A4BC]">{track.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => onFindTeacher(track.id)}
          className="inline-flex w-fit shrink-0 items-center gap-2 rounded-[10px] border border-[#2D374E] bg-[#181F2E] px-4 py-2 text-xs font-semibold text-[#EDF0F7] whitespace-nowrap hover:border-[#5B6CFA]"
        >
          <GraduationCap className="h-4 w-4 text-[#10B981]" />
          <span>Bu bo&apos;yicha ustoz topish</span>
        </button>
      </div>

      <div className="flex flex-col gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {categories.map((cat) => {
            const count = cat === "Hammasi" ? ROADMAPS.length : ROADMAPS.filter((r) => r.category === cat).length;
            const active = categoryFilter === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setCategoryFilter(cat);
                  const nextList = cat === "Hammasi" ? ROADMAPS : ROADMAPS.filter((r) => r.category === cat);
                  if (nextList.length > 0 && !nextList.some((r) => r.id === selectedTrackId)) {
                    setSelectedTrackId(nextList[0].id);
                    setActiveStage(null);
                    setSelectedTopic(null);
                  }
                }}
                className={`rounded-[8px] border px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                  active
                    ? "border-[#10B981] bg-[#10B981]/15 text-[#10B981]"
                    : "border-[#232B3E] bg-[#0E121A] text-[#8F9BB3] hover:text-[#EDF0F7]"
                }`}
              >
                {cat} <span className="ml-1 font-mono tabular-nums opacity-75">{count}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap gap-1.5 rounded-[12px] bg-[#121722] p-1.5">
          {visibleTracks.map((r) => {
            const active = r.id === track.id;
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => {
                  setSelectedTrackId(r.id);
                  setActiveStage(null);
                  setSelectedTopic(null);
                }}
                className={`rounded-[8px] px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition-colors ${
                  active ? "bg-[#5B6CFA] text-white" : "text-[#98A4BC] hover:bg-[#181F2E] hover:text-[#EDF0F7]"
                }`}
              >
                {r.shortTitle}
              </button>
            );
          })}
        </div>
      </div>

      <section className="rounded-[16px] border border-[#232B3E] bg-[#121722] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1">
            <div>
              <span className="font-mono text-3xl font-semibold tabular-nums text-[#EDF0F7]">
                {stats.percent}%
              </span>
              <span className="ml-2 text-xs text-[#8F9BB3]">bajarildi</span>
            </div>
            <div className="text-xs text-[#98A4BC]">
              <span className="font-mono tabular-nums text-[#10B981]">{stats.done}</span> tugallangan ·{" "}
              <span className="font-mono tabular-nums text-[#F59E0B]">{stats.inProgress}</span> jarayonda ·{" "}
              <span className="font-mono tabular-nums text-[#8F9BB3]">{stats.todo}</span> qolgan
            </div>
          </div>
          <div className="text-xs text-[#8F9BB3]">
            Jami: <span className="font-mono tabular-nums text-[#EDF0F7]">{track.totalHours} soat</span>
          </div>
        </div>

        <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[#1D2536]">
          <div
            className="h-full rounded-full bg-[#10B981] transition-all duration-200"
            style={{ width: `${stats.percent}%` }}
          />
        </div>

        <div className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-5">
          {stageSummaries.map((st) => {
            const isSelected = activeStage === st.idx;
            const complete = st.done === st.total;
            return (
              <button
                key={st.idx}
                type="button"
                onClick={() => setActiveStage(isSelected ? null : st.idx)}
                className={`flex flex-col rounded-[10px] border p-3 text-left transition-colors ${
                  isSelected
                    ? "border-[#5B6CFA] bg-[#5B6CFA]/15"
                    : complete
                    ? "border-[#10B981]/50 bg-[#10B981]/10"
                    : "border-[#232B3E] bg-[#0E121A] hover:border-[#3A4663]"
                }`}
              >
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-mono tabular-nums text-[#8F9BB3]">
                    {String(st.idx + 1).padStart(2, "0")}
                  </span>
                  <span
                    className={`font-mono font-medium tabular-nums ${
                      complete ? "text-[#10B981]" : "text-[#98A4BC]"
                    }`}
                  >
                    {st.done}/{st.total}
                  </span>
                </div>
                <div className="mt-1.5 line-clamp-2 text-xs font-semibold leading-snug text-[#EDF0F7]">
                  {st.title}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B768E]" />
          <input
            aria-label="Mavzu qidirish"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Mavzu nomi yoki raqami (1-100)..."
            className="w-full rounded-[10px] border border-[#232B3E] bg-[#121722] py-2 pl-9 pr-3 text-sm text-[#EDF0F7] placeholder-[#6B768E] outline-none focus:border-[#5B6CFA]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-[10px] bg-[#121722] p-1">
          {[
            ["all", "Hammasi"],
            ["done", "Bajarilgan"],
            ["in_progress", "Jarayonda"],
            ["todo", "Qolgan"],
          ].map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => setStatusFilter(val)}
              className={`rounded-[7px] px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                statusFilter === val ? "bg-[#1D2536] text-white" : "text-[#8F9BB3] hover:text-[#EDF0F7]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <p className="rounded-[10px] border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300" role="alert">
          {error}
        </p>
      )}

      <div className={`grid gap-6 ${selectedTopic ? "lg:grid-cols-[1.35fr_0.65fr]" : ""}`}>
        <div className="overflow-hidden rounded-[16px] border border-[#232B3E] bg-[#121722]">
          <div className="flex items-center justify-between border-b border-[#232B3E] px-5 py-3 text-xs text-[#8F9BB3]">
            <span>
              {activeStage !== null ? `${activeStage + 1}-bosqich: ${track.stages[activeStage]}` : "Barcha bosqichlar"}
            </span>
            <span className="font-mono tabular-nums">{filteredTopics.length} mavzu</span>
          </div>

          {filteredTopics.length === 0 ? (
            <div className="px-6 py-12 text-center text-sm text-[#8F9BB3]">Filtrga mos mavzu topilmadi.</div>
          ) : (
            <div className="divide-y divide-[#232B3E]">
              {filteredTopics.map((topic) => {
                const st = progressMap[String(topic.number)] || "todo";
                const isDone = st === "done";
                const isInProg = st === "in_progress";
                const isActive = selectedTopic?.number === topic.number;
                return (
                  <div
                    key={topic.number}
                    className={`flex items-center gap-3 px-4 py-3 transition-colors sm:px-5 ${
                      isActive ? "bg-[#5B6CFA]/10" : "hover:bg-[#161C2A]"
                    }`}
                  >
                    <button
                      type="button"
                      disabled={savingTopic === topic.number}
                      aria-label={`#${topic.number} mavzuni ${isDone ? "qolgan" : "bajarilgan"} deb belgilash`}
                      onClick={() => updateTopicStatus(topic.number, isDone ? "todo" : "done")}
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-[6px] border transition-colors ${
                        isDone
                          ? "border-[#10B981] bg-[#10B981] text-[#052E20]"
                          : isInProg
                          ? "border-[#F59E0B] bg-[#F59E0B]/20 text-[#F59E0B]"
                          : "border-[#34405A] text-transparent hover:border-[#5B6CFA]"
                      }`}
                    >
                      {isInProg ? <Clock className="h-3.5 w-3.5 stroke-[2.2]" /> : <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
                    </button>

                    <button
                      type="button"
                      onClick={() => setSelectedTopic(topic)}
                      className="flex min-w-0 flex-1 items-center justify-between gap-3 text-left"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium text-[#EDF0F7]">
                          <span className="mr-2 font-mono text-xs tabular-nums text-[#6B768E]">
                            {String(topic.number).padStart(3, "0")}
                          </span>
                          <span className={isDone ? "text-[#8F9BB3] line-through" : ""}>{topic.title}</span>
                        </div>
                        <div className="mt-0.5 text-xs text-[#6B768E]">
                          {topic.stageTitle} · {topic.difficulty}
                        </div>
                      </div>
                      <span className="hidden shrink-0 font-mono text-xs tabular-nums text-[#8F9BB3] sm:inline">
                        {topic.estimatedMinutes} daq
                      </span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {selectedTopic && (
          <aside className="h-fit rounded-[16px] border border-[#232B3E] bg-[#121722] p-6 lg:sticky lg:top-20">
            <div className="flex items-start justify-between gap-3">
              <div className="text-xs text-[#8F9BB3]">
                Mavzu <span className="font-mono tabular-nums">#{selectedTopic.number}</span> · {selectedTopic.difficulty}
              </div>
              <button
                type="button"
                aria-label="Tafsilotni yopish"
                onClick={() => setSelectedTopic(null)}
                className="rounded-[6px] p-1 text-[#8F9BB3] hover:bg-[#181F2E] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <h2 className="mt-2 text-lg font-bold leading-snug text-[#EDF0F7]">{selectedTopic.title}</h2>
            <p className="mt-3 text-sm leading-relaxed text-[#98A4BC]">{selectedTopic.summary}</p>

            <div className="mt-5 flex items-center gap-2 text-xs text-[#8F9BB3]">
              <Clock className="h-4 w-4" />
              <span>Tavsiya etilgan vaqt: {selectedTopic.estimatedMinutes} daqiqa</span>
            </div>

            <div className="mt-5 border-t border-[#232B3E] pt-4">
              <h3 className="text-xs font-semibold text-[#EDF0F7]">Amaliy topshiriq</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#98A4BC]">{selectedTopic.practice}</p>
            </div>

            <div className="mt-6 flex flex-col gap-2">
              {[
                ["done", "Bajarildi deb belgilash"],
                ["in_progress", "Jarayonga qo'shish"],
                ["todo", "O'rganilmagan deb belgilash"],
              ].map(([st, label]) => {
                const current = progressMap[String(selectedTopic.number)] || "todo";
                const active = current === st;
                return (
                  <button
                    key={st}
                    type="button"
                    disabled={savingTopic === selectedTopic.number}
                    onClick={() => updateTopicStatus(selectedTopic.number, st)}
                    className={`w-full rounded-[10px] py-2.5 text-xs font-semibold transition-colors ${
                      active
                        ? st === "done"
                          ? "bg-[#10B981] text-[#052E20]"
                          : st === "in_progress"
                          ? "bg-[#F59E0B] text-[#2B1B04]"
                          : "bg-[#232B3E] text-white"
                        : "border border-[#2D374E] bg-[#181F2E] text-[#C2CBE0] hover:bg-[#222B3F]"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}