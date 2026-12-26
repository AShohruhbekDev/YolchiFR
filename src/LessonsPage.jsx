import { useMemo, useState } from "react";
import { Calendar, Clock, ExternalLink, MessageSquare, Plus, Search, Star, Trash2, Users, X } from "lucide-react";
import { ROADMAPS } from "./data/roadmaps";
import { apiRequest } from "./lib/api";
import { calculateLessonNetEarnings, formatCurrencyUzs } from "./utils/matching";

const inputCls =
  "w-full rounded-[10px] border border-[#232B3E] bg-[#0B0E14] px-3.5 py-2.5 text-sm text-[#EDF0F7] placeholder-[#6B768E] outline-none focus:border-[#5B6CFA]";
const labelCls = "mb-1.5 block text-xs font-medium text-[#98A4BC]";

export default function LessonsPage({
  token,
  user,
  lessons,
  initialRoadmapFilter,
  onLessonsChanged,
  onMessageUser,
  onOpenProfile,
}) {
  const [roadmapFilter, setRoadmapFilter] = useState(initialRoadmapFilter || "all");
  const [search, setSearch] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("");
  const [roadmapId, setRoadmapId] = useState("dasturlash");
  const [level, setLevel] = useState("Boshlang'ich");
  const [format, setFormat] = useState("Jonli onlayn");
  const [schedule, setSchedule] = useState("");
  const [durationMinutes, setDurationMinutes] = useState("90");
  const [priceUzs, setPriceUzs] = useState("300000");
  const [maxSeats, setMaxSeats] = useState("12");
  const [meetingLink, setMeetingLink] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [ratingLesson, setRatingLesson] = useState(null);
  const [ratingStars, setRatingStars] = useState(5);
  const [ratingComment, setRatingComment] = useState("");

  const isTeacher = user.role === "admin" || (user.role === "teacher" && user.teacherVerification?.status === "approved");
  const isPendingTeacher = user.teacherVerification?.status === "pending";

  const myLessons = useMemo(() => lessons.filter((l) => l.teacherId === user.id), [lessons, user.id]);
  const teacherStats = useMemo(() => {
    const seatsSold = myLessons.reduce((sum, l) => sum + l.enrolledUserIds.length, 0);
    const earnings = myLessons.reduce(
      (sum, l) => sum + calculateLessonNetEarnings(l.priceUzs, l.enrolledUserIds.length).net,
      0
    );
    return { seatsSold, earnings };
  }, [myLessons]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return lessons.filter((l) => {
      if (roadmapFilter !== "all" && l.roadmapId !== roadmapFilter) return false;
      if (
        q &&
        !l.title.toLowerCase().includes(q) &&
        !l.subject.toLowerCase().includes(q) &&
        !l.teacherName.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [lessons, roadmapFilter, search]);

  const handleCreateLesson = async (e) => {
    e.preventDefault();
    setError("");
    setBusyId("create");
    try {
      const created = await apiRequest(
        "/api/lessons",
        {
          method: "POST",
          body: JSON.stringify({
            title: title.trim(),
            subject: subject.trim(),
            roadmapId,
            level,
            format,
            schedule: schedule.trim(),
            durationMinutes: Number(durationMinutes),
            priceUzs: Number(priceUzs),
            maxSeats: Number(maxSeats),
            meetingLink: meetingLink.trim(),
            description: description.trim(),
          }),
        },
        token
      );
      onLessonsChanged([created, ...lessons]);
      setShowCreate(false);
      setTitle("");
      setSubject("");
      setSchedule("");
      setMeetingLink("");
      setDescription("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Dars qo'shib bo'lmadi.");
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleEnroll = async (lessonId) => {
    setError("");
    setBusyId(lessonId);
    try {
      const data = await apiRequest(`/api/lessons/${lessonId}/enroll`, { method: "POST" }, token);
      onLessonsChanged(lessons.map((l) => (l.id === lessonId ? data.lesson : l)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Yozilishda xatolik.");
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteLesson = async (lessonId) => {
    setError("");
    setBusyId(lessonId);
    try {
      await apiRequest(`/api/lessons/${lessonId}`, { method: "DELETE" }, token);
      onLessonsChanged(lessons.filter((l) => l.id !== lessonId));
    } catch (err) {
      setError(err instanceof Error ? err.message : "O'chirishda xatolik.");
    } finally {
      setBusyId(null);
    }
  };

  const handleSubmitRating = async (e) => {
    e.preventDefault();
    if (!ratingLesson) return;
    setError("");
    setBusyId(ratingLesson.id);
    try {
      const updated = await apiRequest(
        `/api/lessons/${ratingLesson.id}/rate`,
        {
          method: "POST",
          body: JSON.stringify({ stars: ratingStars, comment: ratingComment.trim() }),
        },
        token
      );
      onLessonsChanged(lessons.map((l) => (l.id === updated.id ? updated : l)));
      setRatingLesson(null);
      setRatingComment("");
      setRatingStars(5);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Baho yuborishda xatolik.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="animate-fade-up flex flex-col gap-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium text-[#10B981]">Onlayn darslar bozori</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Ustozlar va jonli darslar</h1>
          <p className="mt-1.5 text-sm text-[#98A4BC]">
            {isTeacher
              ? "Dars e'lon qiling — sotilgan o'rindan 90% sizga qoladi."
              : "Tasdiqlangan ustozlardan jonli va 1-ga-1 darslar."}
          </p>
        </div>

        {isTeacher ? (
          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="inline-flex w-fit items-center gap-2 rounded-[10px] bg-[#10B981] px-4 py-2.5 text-sm font-semibold text-[#052E20] whitespace-nowrap hover:bg-[#0FA976]"
          >
            <Plus className="h-4 w-4" />
            <span>Dars e&apos;lon qilish</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onOpenProfile}
            className="w-fit rounded-[10px] border border-[#2D374E] bg-[#181F2E] px-4 py-2 text-xs font-semibold text-[#C2CBE0] hover:border-[#10B981] hover:text-white"
          >
            {isPendingTeacher ? "Ustozlik arizangiz tekshirilmoqda →" : "Ustoz sifatida sertifikat topshirish →"}
          </button>
        )}
      </div>

      {isTeacher && (
        <div className="grid grid-cols-3 gap-4 rounded-[16px] border border-[#232B3E] bg-[#121722] p-5">
          <div>
            <div className="text-xs text-[#8F9BB3]">Mening e&apos;lonlarim</div>
            <div className="mt-1 font-mono text-2xl font-semibold tabular-nums">{myLessons.length}</div>
          </div>
          <div>
            <div className="text-xs text-[#8F9BB3]">Jami o&apos;quvchilar</div>
            <div className="mt-1 font-mono text-2xl font-semibold tabular-nums">{teacherStats.seatsSold}</div>
          </div>
          <div>
            <div className="text-xs text-[#8F9BB3]">Sof daromad (90%)</div>
            <div className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#10B981] sm:text-2xl">
              {formatCurrencyUzs(teacherStats.earnings)}
            </div>
          </div>
        </div>
      )}

      {error && (
        <p className="rounded-[10px] border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300" role="alert">
          {error}
        </p>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setRoadmapFilter("all")}
            className={`rounded-[8px] px-3 py-1.5 text-xs font-semibold ${
              roadmapFilter === "all" ? "bg-[#5B6CFA] text-white" : "bg-[#121722] text-[#98A4BC] hover:text-white"
            }`}
          >
            Barchasi
          </button>
          {ROADMAPS.slice(0, 7).map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setRoadmapFilter(r.id)}
              className={`rounded-[8px] px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${
                roadmapFilter === r.id ? "bg-[#5B6CFA] text-white" : "bg-[#121722] text-[#98A4BC] hover:text-white"
              }`}
            >
              {r.shortTitle}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B768E]" />
          <input
            aria-label="Dars qidirish"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Dars yoki ustoz nomi..."
            className="w-full rounded-[10px] border border-[#232B3E] bg-[#121722] py-2 pl-9 pr-3 text-xs text-[#EDF0F7] placeholder-[#6B768E] outline-none focus:border-[#5B6CFA]"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-[16px] border border-[#232B3E] bg-[#121722] px-6 py-12 text-center text-sm text-[#8F9BB3]">
          Hozircha bu yo&apos;nalish bo&apos;yicha darslar topilmadi.
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {filtered.map((lesson) => {
            const isMine = lesson.teacherId === user.id;
            const enrolled = lesson.enrolledUserIds.includes(user.id);
            const remaining = Math.max(0, lesson.maxSeats - lesson.enrolledUserIds.length);
            const full = remaining === 0 && !enrolled;
            const discountedPrice =
              user.plan === "pro" && lesson.priceUzs > 0 ? Math.round(lesson.priceUzs * 0.85) : lesson.priceUzs;

            return (
              <article
                key={lesson.id}
                className="flex flex-col justify-between rounded-[16px] border border-[#232B3E] bg-[#121722] p-6"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="text-xs text-[#8F9BB3]">
                      {lesson.subject} · {lesson.level} · {lesson.format}
                    </div>
                    <div className="shrink-0 text-right font-mono text-sm font-semibold tabular-nums whitespace-nowrap text-[#10B981]">
                      {formatCurrencyUzs(discountedPrice)}
                      {user.plan === "pro" && lesson.priceUzs > 0 && (
                        <div className="text-[11px] font-normal text-[#6B768E] line-through">
                          {formatCurrencyUzs(lesson.priceUzs)}
                        </div>
                      )}
                    </div>
                  </div>

                  <h2 className="mt-2.5 text-lg font-bold leading-snug text-[#EDF0F7]">{lesson.title}</h2>
                  <p className="mt-2 text-sm leading-relaxed text-[#98A4BC]">{lesson.description}</p>

                  <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 border-t border-[#232B3E] pt-4 text-xs text-[#98A4BC]">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5" /> {lesson.schedule}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5" /> {lesson.durationMinutes} daqiqa
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                      <Users className="h-3.5 w-3.5" /> {lesson.enrolledUserIds.length}/{lesson.maxSeats} o&apos;rin
                    </span>
                    {lesson.ratings && lesson.ratings.length > 0 && (
                      <span className="inline-flex items-center gap-1 font-mono tabular-nums text-amber-400">
                        <Star className="h-3.5 w-3.5 fill-amber-400" />
                        {(lesson.ratings.reduce((sum, r) => sum + r.stars, 0) / lesson.ratings.length).toFixed(1)}{" "}
                        ({lesson.ratings.length})
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#232B3E] pt-4">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-[#EDF0F7]">{lesson.teacherName}</div>
                    <div className="truncate text-xs text-[#8F9BB3]">{lesson.teacherSpecialization}</div>
                  </div>

                  <div className="flex items-center gap-2">
                    {!isMine && (
                      <>
                        <button
                          type="button"
                          aria-label={`${lesson.title} ga baho berish`}
                          onClick={() => {
                            const existing = lesson.ratings?.find((r) => r.userId === user.id);
                            setRatingStars(existing?.stars || 5);
                            setRatingComment(existing?.comment || "");
                            setRatingLesson(lesson);
                          }}
                          className="rounded-[9px] border border-[#2D374E] bg-[#181F2E] p-2 text-amber-400 hover:border-amber-400/60"
                        >
                          <Star className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          aria-label={`${lesson.teacherName} ga xabar yozish`}
                          onClick={() => onMessageUser(lesson.teacherId)}
                          className="rounded-[9px] border border-[#2D374E] bg-[#181F2E] p-2 text-[#C2CBE0] hover:border-[#5B6CFA] hover:text-white"
                        >
                          <MessageSquare className="h-4 w-4" />
                        </button>
                      </>
                    )}

                    {isMine ? (
                      <button
                        type="button"
                        disabled={busyId === lesson.id}
                        onClick={() => handleDeleteLesson(lesson.id)}
                        className="inline-flex items-center gap-1.5 rounded-[9px] border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>O&apos;chirish</span>
                      </button>
                    ) : (
                      <>
                        {enrolled && lesson.meetingLink && (
                          <a
                            href={lesson.meetingLink}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-[9px] border border-[#10B981]/40 bg-[#10B981]/10 px-3 py-2 text-xs font-semibold text-[#10B981] hover:bg-[#10B981]/20"
                          >
                            <span>Darsga kirish</span>
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                        <button
                          type="button"
                          disabled={full || busyId === lesson.id}
                          onClick={() => handleToggleEnroll(lesson.id)}
                          className={`rounded-[9px] px-4 py-2 text-xs font-semibold whitespace-nowrap transition-colors disabled:opacity-45 ${
                            enrolled
                              ? "border border-[#2D374E] bg-[#181F2E] text-[#EDF0F7] hover:bg-[#222B3F]"
                              : "bg-[#5B6CFA] text-white hover:bg-[#4A5BE8]"
                          }`}
                        >
                          {enrolled ? "Bekor qilish" : full ? "Joy tugagan" : "Yozilish"}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-[18px] border border-[#232B3E] bg-[#121722] p-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-medium text-[#10B981]">Yangi e&apos;lon</p>
                <h2 className="mt-1 text-lg font-bold text-[#EDF0F7]">Onlayn dars qo&apos;shish</h2>
              </div>
              <button
                type="button"
                aria-label="Modalni yopish"
                onClick={() => setShowCreate(false)}
                className="rounded-[6px] p-1 text-[#8F9BB3] hover:bg-[#181F2E] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateLesson} className="mt-5 flex flex-col gap-4">
              <div>
                <label htmlFor="lsn-title" className={labelCls}>Dars sarlavhasi</label>
                <input
                  id="lsn-title"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Masalan: Matematika Milliy sertifikat A+ kursi"
                  className={inputCls}
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="lsn-subject" className={labelCls}>Fan</label>
                  <input
                    id="lsn-subject"
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Matematika"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label htmlFor="lsn-track" className={labelCls}>Yo&apos;l xaritasi</label>
                  <select id="lsn-track" value={roadmapId} onChange={(e) => setRoadmapId(e.target.value)} className={inputCls}>
                    {ROADMAPS.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.shortTitle}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="lsn-level" className={labelCls}>Daraja</label>
                  <select id="lsn-level" value={level} onChange={(e) => setLevel(e.target.value)} className={inputCls}>
                    <option value="Boshlang'ich">Boshlang&apos;ich</option>
                    <option value="O'rta">O&apos;rta</option>
                    <option value="Yuqori">Yuqori</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="lsn-format" className={labelCls}>Format</label>
                  <select id="lsn-format" value={format} onChange={(e) => setFormat(e.target.value)} className={inputCls}>
                    <option value="Jonli onlayn">Jonli onlayn</option>
                    <option value="Guruh darsi">Guruh darsi</option>
                    <option value="1-ga-1 mentorlik">1-ga-1 mentorlik</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="lsn-price" className={labelCls}>Narx (so&apos;m, 0 = bepul)</label>
                  <input
                    id="lsn-price"
                    type="number"
                    min="0"
                    step="10000"
                    value={priceUzs}
                    onChange={(e) => setPriceUzs(e.target.value)}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label htmlFor="lsn-seats" className={labelCls}>O&apos;rinlar soni</label>
                  <input
                    id="lsn-seats"
                    type="number"
                    min="1"
                    max="200"
                    value={maxSeats}
                    onChange={(e) => setMaxSeats(e.target.value)}
                    className={inputCls}
                  />
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="lsn-schedule" className={labelCls}>Jadval</label>
                  <input
                    id="lsn-schedule"
                    required
                    value={schedule}
                    onChange={(e) => setSchedule(e.target.value)}
                    placeholder="Du, Chor, Ju · 19:00"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label htmlFor="lsn-dur" className={labelCls}>Davomiyligi (daqiqa)</label>
                  <input
                    id="lsn-dur"
                    type="number"
                    min="30"
                    max="240"
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(e.target.value)}
                    className={inputCls}
                  />
                </div>
              </div>
              <div>
                <label htmlFor="lsn-link" className={labelCls}>Onlayn havola (ixtiyoriy)</label>
                <input
                  id="lsn-link"
                  type="url"
                  value={meetingLink}
                  onChange={(e) => setMeetingLink(e.target.value)}
                  placeholder="https://meet.google.com/..."
                  className={inputCls}
                />
              </div>
              <div>
                <label htmlFor="lsn-desc" className={labelCls}>Dars tavsifi</label>
                <textarea
                  id="lsn-desc"
                  required
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Darsda nimalar o'rgatiladi va kimlar uchun mo'ljallangan..."
                  className={inputCls}
                />
              </div>

              <button
                type="submit"
                disabled={busyId === "create"}
                className="rounded-[10px] bg-[#10B981] py-2.5 text-sm font-semibold text-[#052E20] hover:bg-[#0FA976] disabled:opacity-60"
              >
                {busyId === "create" ? "Saqlanmoqda..." : "E'lonni joylash"}
              </button>
            </form>
          </div>
        </div>
      )}

      {ratingLesson && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-[18px] border border-[#232B3E] bg-[#121722] p-6">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-medium text-amber-400">Darsni baholash</p>
                <h2 className="mt-1 text-base font-bold text-[#EDF0F7]">{ratingLesson.title}</h2>
              </div>
              <button
                type="button"
                aria-label="Modalni yopish"
                onClick={() => setRatingLesson(null)}
                className="rounded-[6px] p-1 text-[#8F9BB3] hover:bg-[#181F2E] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSubmitRating} className="mt-5 flex flex-col gap-4">
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    aria-label={`${star} yulduz`}
                    onClick={() => setRatingStars(star)}
                    className="rounded-[8px] p-1.5 transition-colors hover:bg-[#181F2E]"
                  >
                    <Star
                      className={`h-6 w-6 ${star <= ratingStars ? "fill-amber-400 text-amber-400" : "text-[#4A556E]"}`}
                    />
                  </button>
                ))}
              </div>
              <textarea
                rows={3}
                value={ratingComment}
                onChange={(e) => setRatingComment(e.target.value)}
                placeholder="Dars haqida qisqa fikringiz (ixtiyoriy)..."
                className={inputCls}
              />
              <button
                type="submit"
                disabled={busyId === ratingLesson.id}
                className="rounded-[10px] bg-[#5B6CFA] py-2.5 text-sm font-semibold text-white hover:bg-[#4A5BE8] disabled:opacity-60"
              >
                Bahoni saqlash
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}