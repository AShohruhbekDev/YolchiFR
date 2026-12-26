import { useMemo, useState } from "react";
import { Bookmark, BookmarkCheck, Building2, Search, X } from "lucide-react";
import { apiRequest } from "./lib/api";
import {
  classifyGlobalUniversity,
  extractScoresFromCertificates,
  isUzbekistanUniversity,
  scoreUzbekUniversity,
} from "./utils/matching";

function CampusImage({ src, alt, className = "", fallbackLabel }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#181F2E] via-[#121722] to-[#0B0E14] text-[#7F8BA3] ${className}`}
        role="img"
        aria-label={alt}
      >
        <Building2 className="h-7 w-7 opacity-60" />
        {fallbackLabel && <span className="max-w-[80%] truncate text-xs font-medium">{fallbackLabel}</span>}
      </div>
    );
  }
  return <img src={src} alt={alt} referrerPolicy="no-referrer" onError={() => setFailed(true)} className={className} />;
}

export default function UniversitiesPage({
  token,
  user,
  universities,
  fields,
  onSavedChanged,
}) {
  const [region, setRegion] = useState("all");
  const [fieldSlug, setFieldSlug] = useState("all");
  const [grantOnly, setGrantOnly] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedUni, setSelectedUni] = useState(null);
  const [error, setError] = useState("");

  const certScores = useMemo(
    () => extractScoresFromCertificates(user.certificates),
    [user.certificates]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return universities
      .filter((u) => {
        if (region === "uzbekistan" && !isUzbekistanUniversity(u)) return false;
        if (region === "global" && isUzbekistanUniversity(u)) return false;
        if (grantOnly && !u.internationalGrant) return false;
        if (fieldSlug !== "all" && !u.rankings?.some((r) => r.fieldSlug === fieldSlug)) {
          return false;
        }
        if (
          q &&
          !u.name.toLowerCase().includes(q) &&
          !(u.country || "").toLowerCase().includes(q) &&
          !(u.programs || "").toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (fieldSlug !== "all") {
          const rA = a.rankings?.find((r) => r.fieldSlug === fieldSlug)?.rank ?? 999;
          const rB = b.rankings?.find((r) => r.fieldSlug === fieldSlug)?.rank ?? 999;
          return rA - rB;
        }
        return a.name.localeCompare(b.name);
      });
  }, [universities, region, fieldSlug, grantOnly, search]);

  const toggleSave = async (slug) => {
    setError("");
    try {
      const data = await apiRequest(
        "/api/auth/saved-universities",
        {
          method: "PUT",
          body: JSON.stringify({ slug }),
        },
        token
      );
      onSavedChanged(data.savedUniversitySlugs);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Universitetni saqlab bo'lmadi.");
    }
  };

  return (
    <div className="animate-fade-up flex flex-col gap-6">
      <div>
        <p className="text-xs font-medium text-[#5B6CFA]">Universitetlar katalogi va moslik</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
          O&apos;zbekiston va xorijiy universitetlar
        </h1>
        <p className="mt-1.5 text-sm text-[#98A4BC]">
          Profilingizdagi ballar:{" "}
          <span className="font-mono tabular-nums text-[#EDF0F7]">
            SAT {certScores.sat || "—"} · IELTS {certScores.ielts || "—"}
          </span>
        </p>
      </div>

      {error && (
        <p className="rounded-[10px] border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300" role="alert">
          {error}
        </p>
      )}

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-[10px] bg-[#121722] p-1">
            {[
              ["all", "Hammasi"],
              ["uzbekistan", "O'zbekiston"],
              ["global", "Chet el"],
            ].map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setRegion(val)}
                className={`rounded-[7px] px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${
                  region === val ? "bg-[#5B6CFA] text-white" : "text-[#98A4BC] hover:text-white"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <select
            aria-label="Yo'nalish bo'yicha saralash"
            value={fieldSlug}
            onChange={(e) => setFieldSlug(e.target.value)}
            className="rounded-[10px] border border-[#232B3E] bg-[#121722] px-3 py-2 text-xs font-medium text-[#EDF0F7] outline-none focus:border-[#5B6CFA]"
          >
            <option value="all">Barcha yo&apos;nalishlar</option>
            {fields.map((f) => (
              <option key={f.id} value={f.slug}>
                {f.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setGrantOnly((g) => !g)}
            className={`rounded-[10px] border px-3 py-2 text-xs font-semibold whitespace-nowrap transition-colors ${
              grantOnly
                ? "border-[#10B981] bg-[#10B981]/15 text-[#10B981]"
                : "border-[#232B3E] bg-[#121722] text-[#98A4BC] hover:text-white"
            }`}
          >
            Faqat grant bor
          </button>
        </div>

        <div className="relative w-full lg:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B768E]" />
          <input
            aria-label="Universitet qidirish"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Nom, davlat yoki dastur..."
            className="w-full rounded-[10px] border border-[#232B3E] bg-[#121722] py-2 pl-9 pr-3 text-xs text-[#EDF0F7] placeholder-[#6B768E] outline-none focus:border-[#5B6CFA]"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-[16px] border border-[#232B3E] bg-[#121722] px-6 py-12 text-center text-sm text-[#8F9BB3]">
          Filtrga mos universitet topilmadi.
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((uni) => {
            const isUz = isUzbekistanUniversity(uni);
            const saved = user.savedUniversitySlugs.includes(uni.slug);
            const globalTier = !isUz ? classifyGlobalUniversity(uni, certScores.sat, certScores.ielts) : null;
            const uzScore = isUz ? scoreUzbekUniversity(uni, certScores) : null;
            const activeRank = fieldSlug !== "all" ? uni.rankings?.find((r) => r.fieldSlug === fieldSlug)?.rank : null;
            return (
              <article
                key={uni.id}
                className="flex flex-col overflow-hidden rounded-[16px] border border-[#232B3E] bg-[#121722]"
              >
                <div className="relative h-40 w-full">
                  <CampusImage
                    src={uni.image}
                    alt={uni.name}
                    fallbackLabel={uni.name}
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#121722]/90 via-transparent to-transparent" />
                  <button
                    type="button"
                    aria-label={saved ? `${uni.name} ni saqlanganlardan olib tashlash` : `${uni.name} ni saqlash`}
                    onClick={() => toggleSave(uni.slug)}
                    className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-[8px] bg-[#0B0E14]/80 text-[#EDF0F7] backdrop-blur-sm transition-colors hover:bg-[#5B6CFA]"
                  >
                    {saved ? <BookmarkCheck className="h-4 w-4 text-[#10B981]" /> : <Bookmark className="h-4 w-4" />}
                  </button>
                  {activeRank && (
                    <span className="absolute bottom-3 left-3 font-mono text-xs font-semibold tabular-nums text-white">
                      #{activeRank} reyting
                    </span>
                  )}
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="truncate text-[#8F9BB3]">
                      {uni.city}, {uni.country}
                    </span>
                    {globalTier && globalTier !== "unknown" && (
                      <span
                        className={`shrink-0 font-semibold ${
                          globalTier === "safety"
                            ? "text-[#10B981]"
                            : globalTier === "target"
                            ? "text-[#5B6CFA]"
                            : "text-rose-400"
                        }`}
                      >
                        {globalTier === "safety" ? "Ishonchli" : globalTier === "target" ? "Mos" : "Yuqori maqsad"}
                      </span>
                    )}
                    {uzScore && uzScore.matchedSubjects.length > 0 && (
                      <span className="shrink-0 font-mono font-semibold tabular-nums text-[#10B981]">
                        {uzScore.percent}% moslik
                      </span>
                    )}
                  </div>

                  <h2 className="mt-1.5 text-base font-bold leading-snug text-[#EDF0F7]">{uni.name}</h2>
                  <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#98A4BC]">{uni.description}</p>
                  {uzScore && uzScore.matchedSubjects.length > 0 && (
                    <p className="mt-2 text-[11px] text-[#8F9BB3]">
                      Mos fanlar: {uzScore.matchedSubjects.slice(0, 2).join(", ")}
                    </p>
                  )}

                  <div className="mt-4 grid grid-cols-3 gap-2 border-t border-[#232B3E] pt-3 text-xs">
                    <div>
                      <span className="text-[#6B768E]">SAT</span>
                      <div className="font-mono font-medium tabular-nums text-[#EDF0F7]">{uni.avgSat || "—"}</div>
                    </div>
                    <div>
                      <span className="text-[#6B768E]">IELTS</span>
                      <div className="font-mono font-medium tabular-nums text-[#EDF0F7]">
                        {uni.ieltsRequirement || "—"}
                      </div>
                    </div>
                    <div>
                      <span className="text-[#6B768E]">Grant</span>
                      <div className={`font-medium ${uni.internationalGrant ? "text-[#10B981]" : "text-[#8F9BB3]"}`}>
                        {uni.internationalGrant ? "Bor" : "Yo'q"}
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2 pt-1 text-xs">
                    <span className="truncate font-mono text-[#98A4BC]">{uni.tuition}</span>
                    <button
                      type="button"
                      onClick={() => setSelectedUni(uni)}
                      className="shrink-0 rounded-[8px] border border-[#2D374E] bg-[#181F2E] px-3 py-1.5 font-semibold text-[#EDF0F7] whitespace-nowrap hover:border-[#5B6CFA]"
                    >
                      Batafsil
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {selectedUni && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg overflow-hidden rounded-[18px] border border-[#232B3E] bg-[#121722]">
            <div className="relative h-44 w-full">
              <CampusImage
                src={selectedUni.image}
                alt={selectedUni.name}
                fallbackLabel={selectedUni.name}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#121722] via-transparent to-transparent" />
              <button
                type="button"
                aria-label="Modalni yopish"
                onClick={() => setSelectedUni(null)}
                className="absolute right-3 top-3 rounded-[8px] bg-[#0B0E14]/80 p-1.5 text-[#EDF0F7] hover:bg-[#181F2E]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-6">
              <p className="text-xs font-medium text-[#5B6CFA]">
                {selectedUni.city}, {selectedUni.country} · {selectedUni.ownership}
                {selectedUni.foundedYear ? ` · ${selectedUni.foundedYear}` : ""}
              </p>
              <h2 className="mt-1 text-xl font-bold text-[#EDF0F7]">{selectedUni.name}</h2>
              <p className="mt-2 text-sm leading-relaxed text-[#98A4BC]">{selectedUni.description}</p>

              <div className="mt-4 grid grid-cols-2 gap-3 rounded-[12px] border border-[#232B3E] bg-[#0E121A] p-4 text-xs sm:grid-cols-3">
                <div>
                  <span className="text-[#6B768E]">SAT</span>
                  <div className="mt-0.5 font-mono font-semibold text-[#EDF0F7]">{selectedUni.avgSat || "—"}</div>
                </div>
                <div>
                  <span className="text-[#6B768E]">IELTS</span>
                  <div className="mt-0.5 font-mono font-semibold text-[#EDF0F7]">
                    {selectedUni.ieltsRequirement || "—"}
                  </div>
                </div>
                <div>
                  <span className="text-[#6B768E]">GPA</span>
                  <div className="mt-0.5 font-mono font-semibold text-[#EDF0F7]">{selectedUni.avgGpa || "—"}</div>
                </div>
                <div>
                  <span className="text-[#6B768E]">Qabul darajasi</span>
                  <div className="mt-0.5 font-mono font-semibold text-[#EDF0F7]">
                    {selectedUni.acceptanceRate || "—"}
                  </div>
                </div>
                <div>
                  <span className="text-[#6B768E]">Yillik qabul</span>
                  <div className="mt-0.5 font-mono font-semibold text-[#EDF0F7]">
                    {selectedUni.annualIntake || "—"}
                  </div>
                </div>
                <div>
                  <span className="text-[#6B768E]">Kontrakt</span>
                  <div className="mt-0.5 font-mono font-semibold text-[#10B981]">{selectedUni.tuition || "—"}</div>
                </div>
              </div>

              {selectedUni.grantDetails && (
                <div className="mt-4 text-xs">
                  <div className="font-semibold text-[#10B981]">Grant va stipendiya</div>
                  <p className="mt-1 text-[#C2CBE0]">{selectedUni.grantDetails}</p>
                </div>
              )}

              {selectedUni.programs && (
                <div className="mt-3 text-xs">
                  <div className="font-semibold text-[#EDF0F7]">Asosiy yo&apos;nalishlar</div>
                  <p className="mt-1 text-[#98A4BC]">{selectedUni.programs}</p>
                </div>
              )}

              <div className="mt-6 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => toggleSave(selectedUni.slug)}
                  className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#5B6CFA] px-4 py-2 text-xs font-semibold text-white hover:bg-[#4A5BE8]"
                >
                  {user.savedUniversitySlugs.includes(selectedUni.slug) ? (
                    <>
                      <BookmarkCheck className="h-3.5 w-3.5" /> Saqlangan
                    </>
                  ) : (
                    <>
                      <Bookmark className="h-3.5 w-3.5" /> Saqlash
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}