import { ArrowRight, Compass, GraduationCap, Map, MessageSquare } from "lucide-react";
import { ROADMAPS } from "./data/roadmaps";
import {
  calculateLessonNetEarnings,
  calculateRoadmapStats,
  formatCurrencyUzs,
} from "./utils/matching";

export default function OverviewPage({
  user,
  lessons,
  unreadMessages,
  onNavigate,
  onTogglePro,
}) {
  const isTeacher = user.role === "teacher" && user.teacherVerification?.status === "approved";
  const myCreatedLessons = lessons.filter((l) => l.teacherId === user.id);
  const myEnrolledLessons = lessons.filter((l) => l.enrolledUserIds.includes(user.id));
  const trackSummaries = ROADMAPS.map((track) => ({
    track,
    stats: calculateRoadmapStats(user.roadmapProgress[track.id], track.topics.length),
  }));
  const totalTopicsDone = trackSummaries.reduce((sum, item) => sum + item.stats.done, 0);
  const totalInProgress = trackSummaries.reduce((sum, item) => sum + item.stats.inProgress, 0);
  const activeTracks = [...trackSummaries]
    .sort((a, b) => b.stats.done + b.stats.inProgress - (a.stats.done + a.stats.inProgress))
    .slice(0, 3);
  const teacherSeatsSold = myCreatedLessons.reduce((sum, l) => sum + l.enrolledUserIds.length, 0);
  const teacherNetTotal = myCreatedLessons.reduce(
    (sum, l) => sum + calculateLessonNetEarnings(l.priceUzs, l.enrolledUserIds.length).net,
    0
  );
  const previewLessons = isTeacher
    ? myCreatedLessons
    : myEnrolledLessons.length > 0
    ? myEnrolledLessons
    : lessons.slice(0, 3);

  return (
    <div className="animate-fade-up flex flex-col gap-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium text-[#8F9BB3]">
            {isTeacher ? "Ustoz boshqaruv paneli" : "O'quvchi boshqaruv paneli"}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
            Salom, {user.firstName || user.username}
          </h1>
        </div>
        <button
          type="button"
          onClick={() => onNavigate(isTeacher ? "lessons" : "ai")}
          className="inline-flex w-fit items-center gap-2 rounded-[10px] bg-[#5B6CFA] px-4 py-2.5 text-sm font-semibold text-white whitespace-nowrap transition-colors hover:bg-[#4A5BE8]"
        >
          <span>{isTeacher ? "Dars e'lon qilish" : "AI testni boshlash"}</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {isTeacher ? (
          <>
            <div className="rounded-[14px] border border-[#232B3E] bg-[#121722] p-5">
              <div className="text-xs text-[#8F9BB3]">E&apos;lon qilingan darslar</div>
              <div className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#EDF0F7]">
                {myCreatedLessons.length}
              </div>
            </div>
            <div className="rounded-[14px] border border-[#232B3E] bg-[#121722] p-5">
              <div className="text-xs text-[#8F9BB3]">Yozilgan o&apos;quvchilar</div>
              <div className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#EDF0F7]">
                {teacherSeatsSold}
              </div>
            </div>
            <div className="rounded-[14px] border border-[#232B3E] bg-[#121722] p-5">
              <div className="text-xs text-[#8F9BB3]">Sof daromad (90%)</div>
              <div className="mt-2 font-mono text-xl font-semibold tabular-nums text-[#10B981]">
                {formatCurrencyUzs(teacherNetTotal)}
              </div>
            </div>
            <div className="rounded-[14px] border border-[#232B3E] bg-[#121722] p-5">
              <div className="text-xs text-[#8F9BB3]">O&apos;qilmagan xabarlar</div>
              <div className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#EDF0F7]">
                {unreadMessages}
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="rounded-[14px] border border-[#232B3E] bg-[#121722] p-5">
              <div className="text-xs text-[#8F9BB3]">Yakunlangan mavzular</div>
              <div className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#EDF0F7]">
                {totalTopicsDone}
              </div>
              <div className="mt-1 text-xs text-[#6B768E]">{totalInProgress} jarayonda</div>
            </div>
            <div className="rounded-[14px] border border-[#232B3E] bg-[#121722] p-5">
              <div className="text-xs text-[#8F9BB3]">Saqlangan OTMlar</div>
              <div className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#EDF0F7]">
                {user.savedUniversitySlugs.length}
              </div>
            </div>
            <div className="rounded-[14px] border border-[#232B3E] bg-[#121722] p-5">
              <div className="text-xs text-[#8F9BB3]">Faol darslarim</div>
              <div className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#EDF0F7]">
                {myEnrolledLessons.length}
              </div>
            </div>
            <div className="rounded-[14px] border border-[#232B3E] bg-[#121722] p-5">
              <div className="text-xs text-[#8F9BB3]">O&apos;qilmagan xabarlar</div>
              <div className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#10B981]">
                {unreadMessages}
              </div>
            </div>
          </>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.25fr_0.75fr]">
        <section className="rounded-[16px] border border-[#232B3E] bg-[#121722] p-6">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-base font-semibold text-[#EDF0F7]">Faol yo&apos;l xaritalari</h2>
            <button
              type="button"
              onClick={() => onNavigate("roadmap")}
              className="text-xs font-semibold text-[#5B6CFA] hover:underline"
            >
              Barcha {ROADMAPS.length} ta →
            </button>
          </div>

          <div className="mt-5 flex flex-col gap-5">
            {activeTracks.map(({ track, stats }) => (
              <div key={track.id} className="border-b border-[#232B3E] pb-4 last:border-b-0 last:pb-0">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-[#EDF0F7]">{track.title}</div>
                    <div className="mt-0.5 text-xs text-[#8F9BB3]">
                      {track.category} · <span className="font-mono tabular-nums">{stats.done}/100</span> mavzu
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate("roadmap", track.id)}
                    className="shrink-0 text-xs font-medium text-[#5B6CFA] hover:underline"
                  >
                    Davom etish
                  </button>
                </div>
                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#1D2536]">
                  <div
                    className="h-full rounded-full bg-[#10B981] transition-all duration-200"
                    style={{ width: `${Math.max(stats.percent, stats.inProgress > 0 ? 3 : 0)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="flex flex-col justify-between rounded-[16px] border border-[#232B3E] bg-[#121722] p-6">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-[#5B6CFA]">
              <Compass className="h-4 w-4" />
              <span>AI Yo&apos;nalish tahlili</span>
            </div>

            {user.aiRecommendation ? (
              <div className="mt-3">
                <h2 className="text-base font-semibold text-[#EDF0F7]">Tavsiya etilgan 3 ta soha</h2>
                <div className="mt-4 flex flex-col gap-3">
                  {user.aiRecommendation.fields.map((f, i) => (
                    <div
                      key={f.slug}
                      className="flex items-center justify-between border-b border-[#232B3E] pb-2.5 last:border-b-0"
                    >
                      <span className="text-sm text-[#EDF0F7]">
                        {i + 1}. {f.name}
                      </span>
                      <span className="font-mono text-xs font-semibold tabular-nums text-[#10B981]">
                        {f.matchPercent}%
                      </span>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate("ai")}
                  className="mt-5 w-full rounded-[10px] border border-[#2D374E] bg-[#181F2E] py-2 text-xs font-semibold text-[#EDF0F7] hover:bg-[#222B3F]"
                >
                  To&apos;liq natijani ko&apos;rish
                </button>
              </div>
            ) : (
              <div className="mt-3">
                <h2 className="text-base font-semibold text-[#EDF0F7]">
                  Qaysi soha sizga mosligini bilib oling
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#98A4BC]">
                  5 savolga javob bering — AI mos 3 ta soha va OTMlarni tanlab beradi.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate("ai")}
                  className="mt-5 w-full rounded-[10px] bg-[#5B6CFA] py-2.5 text-sm font-semibold text-white hover:bg-[#4A5BE8]"
                >
                  5-savolli testni boshlash
                </button>
              </div>
            )}
          </div>
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.25fr_0.75fr]">
        <section className="rounded-[16px] border border-[#232B3E] bg-[#121722] p-6">
          <h2 className="text-base font-semibold text-[#EDF0F7]">
            {isTeacher ? "Sizning darslaringiz" : "Yaqin darslar va tavsiyalar"}
          </h2>
          <div className="mt-4 divide-y divide-[#232B3E]">
            {previewLessons.length === 0 ? (
              <p className="text-sm text-[#8F9BB3]">
                Hozircha e&apos;lon qilingan darslar yo&apos;q. Ustozlar dars qo&apos;shganda shu yerda ko&apos;rinadi.
              </p>
            ) : (
              previewLessons.map((lesson) => (
                <div key={lesson.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-[#EDF0F7]">{lesson.title}</div>
                    <div className="mt-0.5 text-xs text-[#8F9BB3]">
                      {lesson.teacherName} · {lesson.schedule}
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="font-mono text-xs font-semibold tabular-nums text-[#10B981]">
                      {formatCurrencyUzs(lesson.priceUzs)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onNavigate("lessons")}
                      className="text-xs font-medium text-[#5B6CFA] hover:underline"
                    >
                      Ochish
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="flex flex-col justify-between rounded-[16px] border border-[#232B3E] bg-[#121722] p-6">
          <div>
            <div className="text-xs font-medium text-[#10B981]">
              Tarif: {user.plan === "pro" ? "Kengaytirilgan" : "Bepul"}
            </div>
            <h2 className="mt-1.5 text-base font-semibold text-[#EDF0F7]">
              {user.plan === "pro" ? "Barcha imkoniyatlar ochiq" : "Kengaytirilgan reja"}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#98A4BC]">
              {user.plan === "pro"
                ? "Cheksiz AI tahlil va darslarga 15% chegirma faol."
                : "Cheksiz AI tahlil va 15% chegirma — oyiga 79 000 so'm."}
            </p>
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onTogglePro}
              className="flex-1 rounded-[10px] border border-[#2D374E] bg-[#181F2E] px-4 py-2 text-xs font-semibold text-[#EDF0F7] hover:bg-[#222B3F]"
            >
              {user.plan === "pro" ? "Bepul rejaga qaytish" : "Rejani sinab ko'rish"}
            </button>
          </div>
          <div className="mt-4 flex items-center gap-4 border-t border-[#232B3E] pt-3 text-xs text-[#8F9BB3]">
            <button type="button" onClick={() => onNavigate("roadmap")} className="inline-flex items-center gap-1 hover:text-white">
              <Map className="h-3.5 w-3.5" /> Yo&apos;l xaritasi
            </button>
            <button type="button" onClick={() => onNavigate("lessons")} className="inline-flex items-center gap-1 hover:text-white">
              <GraduationCap className="h-3.5 w-3.5" /> Darslar
            </button>
            <button type="button" onClick={() => onNavigate("messages")} className="inline-flex items-center gap-1 hover:text-white">
              <MessageSquare className="h-3.5 w-3.5" /> Chat
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}