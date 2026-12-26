import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, CheckCircle2, ExternalLink, Lock, LogOut, Plus, ShieldCheck, Trash2, XCircle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { apiRequest } from "./lib/api";

const inputCls =
  "w-full rounded-[10px] border border-[#232B3E] bg-[#0B0E14] px-3 py-2 text-sm text-[#EDF0F7] placeholder-[#6B768E] outline-none focus:border-[#5B6CFA]";

function BrandLogo({ size = 26 }) {
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-[8px] bg-[#5B6CFA] text-white"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <svg width={Math.round(size * 0.56)} height={Math.round(size * 0.56)} viewBox="0 0 24 24" fill="none">
        <path
          d="M12 2L14.8 9.2L22 12L14.8 14.8L12 22L9.2 14.8L2 12L9.2 9.2L12 2Z"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <circle cx="12" cy="12" r="2.2" fill="currentColor" />
      </svg>
    </span>
  );
}

export default function AdminPage({ adminToken, onAdminTokenChange, onCatalogChanged }) {
  const navigate = useNavigate();
  const [setupMode, setSetupMode] = useState("loading");
  const [passInput, setPassInput] = useState("");
  const [authError, setAuthError] = useState("");
  const [overview, setOverview] = useState(null);
  const [tab, setTab] = useState("verifications");
  const [reviewNotes, setReviewNotes] = useState({});
  const [uniName, setUniName] = useState("");
  const [uniCountry, setUniCountry] = useState("O'zbekiston");
  const [uniCity, setUniCity] = useState("Toshkent");
  const [uniSat, setUniSat] = useState("—");
  const [uniIelts, setUniIelts] = useState("6.0+");
  const [uniTuition, setUniTuition] = useState("");
  const [uniGrant, setUniGrant] = useState(true);
  const [uniDesc, setUniDesc] = useState("");
  const [fieldName, setFieldName] = useState("");
  const [rankField, setRankField] = useState("");
  const [rankUni, setRankUni] = useState("");
  const [rankValue, setRankValue] = useState("1");
  const [actionMsg, setActionMsg] = useState("");

  const loadOverview = useCallback(async (tok) => {
    try {
      const data = await apiRequest("/api/admin/overview", {}, tok);
      setOverview(data);
      setAuthError("");
      setRankField((current) => current || data.fields?.[0]?.slug || "");
      setRankUni((current) => current || data.universities?.[0]?.slug || "");
    } catch (err) {
      setOverview(null);
      if (err?.status === 401 || err?.status === 403) onAdminTokenChange(null);
      setAuthError(err instanceof Error ? err.message : "Admin ma'lumotlari yuklanmadi.");
    }
  }, [onAdminTokenChange]);

  useEffect(() => {
    if (adminToken) {
      loadOverview(adminToken);
      return;
    }
    apiRequest("/api/admin/status")
      .then((res) => {
        setAuthError("");
        setSetupMode(res.configured ? "login" : "setup");
      })
      .catch((err) => {
        setSetupMode("login");
        setAuthError(err instanceof Error ? err.message : "Admin xizmati bilan bog'lanib bo'lmadi.");
      });
  }, [adminToken, loadOverview]);

  const handleAuth = async (e) => {
    e.preventDefault();
    setAuthError("");
    try {
      const path = setupMode === "setup" ? "/api/admin/setup" : "/api/admin/login";
      const data = await apiRequest(path, {
        method: "POST",
        body: JSON.stringify({ password: passInput }),
      });
      setPassInput("");
      onAdminTokenChange(data.token);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Xatolik yuz berdi.");
    }
  };

  const handleAddUni = async (e) => {
    e.preventDefault();
    if (!adminToken) return;
    setActionMsg("");
    try {
      await apiRequest(
        "/api/admin/universities",
        {
          method: "POST",
          body: JSON.stringify({
            name: uniName.trim(),
            country: uniCountry.trim(),
            city: uniCity.trim(),
            avgSat: uniSat.trim(),
            ieltsRequirement: uniIelts.trim(),
            tuition: uniTuition.trim(),
            internationalGrant: uniGrant,
            description: uniDesc.trim(),
          }),
        },
        adminToken
      );
      setUniName("");
      setUniTuition("");
      setUniDesc("");
      setActionMsg("Universitet qo'shildi.");
      await loadOverview(adminToken);
      onCatalogChanged();
    } catch (err) {
      setActionMsg(err instanceof Error ? err.message : "Xatolik.");
    }
  };

  const handleDeleteUni = async (id) => {
    if (!adminToken) return;
    await apiRequest(`/api/admin/universities/${id}`, { method: "DELETE" }, adminToken);
    await loadOverview(adminToken);
    onCatalogChanged();
  };

  const handleAddField = async (e) => {
    e.preventDefault();
    if (!adminToken || !fieldName.trim()) return;
    await apiRequest(
      "/api/admin/fields",
      { method: "POST", body: JSON.stringify({ name: fieldName.trim() }) },
      adminToken
    );
    setFieldName("");
    await loadOverview(adminToken);
    onCatalogChanged();
  };

  const handleAddRanking = async (e) => {
    e.preventDefault();
    if (!adminToken) return;
    await apiRequest(
      "/api/admin/rankings",
      {
        method: "POST",
        body: JSON.stringify({
          fieldSlug: rankField,
          universitySlug: rankUni,
          rank: Number(rankValue),
        }),
      },
      adminToken
    );
    await loadOverview(adminToken);
    onCatalogChanged();
  };

  const handleDeleteUser = async (id) => {
    if (!adminToken) return;
    await apiRequest(`/api/admin/users/${id}`, { method: "DELETE" }, adminToken);
    await loadOverview(adminToken);
    onCatalogChanged();
  };

  const handleDeleteRoomMessage = async (id) => {
    if (!adminToken) return;
    await apiRequest(`/api/admin/room-messages/${id}`, { method: "DELETE" }, adminToken);
    await loadOverview(adminToken);
  };

  const handleTeacherDecision = async (userId, decision) => {
    if (!adminToken) return;
    setActionMsg("");
    try {
      await apiRequest(
        `/api/admin/teacher-verifications/${userId}`,
        {
          method: "POST",
          body: JSON.stringify({ decision, reviewNote: (reviewNotes[userId] || "").trim() }),
        },
        adminToken
      );
      setActionMsg(
        decision === "approved"
          ? "Ustoz sertifikati tasdiqlandi va dars joylash huquqi berildi."
          : "Ariza rad etildi."
      );
      await loadOverview(adminToken);
      onCatalogChanged();
    } catch (err) {
      setActionMsg(err instanceof Error ? err.message : "Xatolik.");
    }
  };

  const header = (
    <header className="border-b border-[#232B3E] bg-[#0B0E14]/90 px-6 py-4 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1160px] items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => navigate("/")}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#98A4BC] hover:text-[#EDF0F7]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Bosh sahifa</span>
          </button>
          <div className="flex items-center gap-2.5 text-base font-bold text-[#EDF0F7]">
            <BrandLogo size={26} />
            <span>Yo&apos;lchi Admin</span>
          </div>
        </div>
        {adminToken && overview && (
          <button
            type="button"
            onClick={() => {
              apiRequest("/api/admin/logout", { method: "POST" }, adminToken).catch((error) => {
                console.error("Admin chiqish so'rovi serverda bajarilmadi.", error);
              });
              onAdminTokenChange(null);
            }}
            className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#2D374E] bg-[#181F2E] px-3.5 py-2 text-xs font-semibold text-[#C2CBE0] hover:text-white"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Admin chiqish</span>
          </button>
        )}
      </div>
    </header>
  );

  if (!adminToken || !overview) {
    return (
      <div className="flex min-h-screen flex-col bg-[#0B0E14] text-[#EDF0F7]">
        {header}
        <main className="flex flex-1 items-center justify-center px-6 py-12">
          <div className="animate-fade-up w-full max-w-md rounded-[18px] border border-[#232B3E] bg-[#121722] p-7">
            <div className="flex items-center gap-2 text-xs font-medium text-[#5B6CFA]">
              <Lock className="h-4 w-4" />
              <span>Boshqaruv paneli</span>
            </div>
            <h1 className="mt-2 text-2xl font-bold tracking-tight">
              {setupMode === "setup" ? "Admin parolini o'rnating" : "Admin kirishi"}
            </h1>
            <p className="mt-1.5 text-sm text-[#98A4BC]">
              {setupMode === "setup"
                ? "Universitet, foydalanuvchi va arizalarni boshqarish uchun kamida 8 belgili parol yarating."
                : "Davom etish uchun admin parolini kiriting."}
            </p>

            <form onSubmit={handleAuth} className="mt-6 flex flex-col gap-4">
              <div>
                <label htmlFor="adm-pass" className="mb-1.5 block text-xs font-medium text-[#98A4BC]">
                  Admin paroli
                </label>
                <input
                  id="adm-pass"
                  type="password"
                  required
                  minLength={setupMode === "setup" ? 8 : 1}
                  value={passInput}
                  onChange={(e) => setPassInput(e.target.value)}
                  placeholder={setupMode === "setup" ? "Kamida 8 belgi" : "Parolni kiriting"}
                  className={inputCls}
                />
              </div>

              {authError && (
                <p className="rounded-[8px] bg-rose-500/10 px-3 py-2 text-xs text-rose-300" role="alert">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                disabled={setupMode === "loading"}
                className="rounded-[10px] bg-[#5B6CFA] py-2.5 text-sm font-semibold text-white hover:bg-[#4A5BE8] disabled:opacity-50"
              >
                {setupMode === "setup" ? "Parolni o'rnatish va kirish" : "Kirish"}
              </button>
            </form>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#0B0E14] text-[#EDF0F7]">
      {header}
      <main className="animate-fade-up mx-auto flex w-full max-w-[1160px] flex-1 flex-col gap-6 px-6 py-8">
        <div>
          <p className="text-xs font-medium text-[#10B981]">Tizim boshqaruvi</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Boshqaruv paneli</h1>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
          {[
            ["Foydalanuvchilar", overview.stats.users],
            ["Tasdiqlangan ustoz", overview.stats.teachers],
            ["Kutilayotgan ariza", overview.stats.pendingVerifications],
            ["Universitetlar", overview.stats.universities],
            ["Darslar", overview.stats.lessons],
            ["Muhokamalar", overview.stats.discussions],
            ["Chat xabarlari", overview.stats.roomMessages],
          ].map(([label, val]) => (
            <div key={label} className="rounded-[12px] border border-[#232B3E] bg-[#121722] p-4">
              <div className="text-[11px] text-[#8F9BB3]">{label}</div>
              <div className="mt-1 font-mono text-xl font-semibold tabular-nums">{val}</div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-1.5 rounded-[10px] bg-[#121722] p-1">
          {[
            ["verifications", `Ustoz tasdiqlash (${overview.stats.pendingVerifications})`],
            ["universities", "Universitetlar"],
            ["fields", "Yo'nalish & Reyting"],
            ["users", "Foydalanuvchilar"],
            ["moderation", "Dars & Muhokama"],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`rounded-[8px] px-3.5 py-2 text-xs font-semibold whitespace-nowrap ${
                tab === key ? "bg-[#5B6CFA] text-white" : "text-[#98A4BC] hover:text-white"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === "verifications" && (
          <div className="flex flex-col gap-4">
            {actionMsg && (
              <p className="rounded-[10px] border border-[#10B981]/30 bg-[#10B981]/10 px-4 py-2.5 text-xs text-[#10B981]">
                {actionMsg}
              </p>
            )}
            {(overview.teacherRequests || []).length === 0 ? (
              <div className="rounded-[16px] border border-[#232B3E] bg-[#121722] px-6 py-10 text-center text-sm text-[#8F9BB3]">
                Hozircha ustozlik sertifikati arizalari yo&apos;q.
              </div>
            ) : (
              (overview.teacherRequests || []).map((reqUser) => {
                const tv = reqUser.teacherVerification;
                return (
                  <article key={reqUser.id} className="rounded-[16px] border border-[#232B3E] bg-[#121722] p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#10B981]" />
                        <div>
                          <div className="text-base font-bold text-[#EDF0F7]">
                            {`${reqUser.firstName} ${reqUser.lastName}`.trim() || reqUser.username}{" "}
                            <span className="font-mono text-xs font-normal text-[#8F9BB3]">@{reqUser.username}</span>
                          </div>
                          <div className="mt-0.5 text-xs text-[#98A4BC]">
                            {tv.specialization} · Tajriba: {tv.experienceYears || "ko'rsatilmagan"}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`text-xs font-semibold ${
                          tv.status === "approved"
                            ? "text-[#10B981]"
                            : tv.status === "rejected"
                            ? "text-rose-400"
                            : "text-amber-400"
                        }`}
                      >
                        {tv.status === "approved" ? "Tasdiqlangan" : tv.status === "rejected" ? "Rad etilgan" : "Tekshiruvda"}
                      </span>
                    </div>

                    <div className="mt-4 grid gap-3 rounded-[12px] bg-[#0B0E14] p-4 text-xs sm:grid-cols-4">
                      <div>
                        <div className="text-[#8F9BB3]">Sertifikat</div>
                        <div className="mt-1 font-semibold text-[#EDF0F7]">
                          {tv.certificateKind} {tv.certificateTitle}
                        </div>
                      </div>
                      <div>
                        <div className="text-[#8F9BB3]">Ball / daraja</div>
                        <div className="mt-1 font-mono font-semibold text-[#10B981]">{tv.certificateScore}</div>
                      </div>
                      <div>
                        <div className="text-[#8F9BB3]">Seriya / ID</div>
                        <div className="mt-1 font-mono text-[#EDF0F7]">{tv.credentialId}</div>
                      </div>
                      <div>
                        <div className="text-[#8F9BB3]">Havola</div>
                        <div className="mt-1">
                          {tv.credentialUrl ? (
                            <a
                              href={tv.credentialUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-[#5B6CFA] hover:underline"
                            >
                              Ochish <ExternalLink className="h-3 w-3" />
                            </a>
                          ) : (
                            <span className="text-[#6B768E]">Berilmagan</span>
                          )}
                        </div>
                      </div>
                    </div>

                    {tv.notes && <p className="mt-3 text-xs text-[#98A4BC]">Izoh: {tv.notes}</p>}

                    <div className="mt-4 flex flex-wrap items-center gap-2.5">
                      <input
                        value={reviewNotes[reqUser.id] || ""}
                        onChange={(e) => setReviewNotes((prev) => ({ ...prev, [reqUser.id]: e.target.value }))}
                        placeholder="Tekshiruvchi izohi (ixtiyoriy)..."
                        className="min-w-[220px] flex-1 rounded-[10px] border border-[#232B3E] bg-[#0B0E14] px-3 py-2 text-xs text-[#EDF0F7] outline-none focus:border-[#5B6CFA]"
                      />
                      <button
                        type="button"
                        onClick={() => handleTeacherDecision(reqUser.id, "approved")}
                        className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#10B981] px-4 py-2 text-xs font-semibold text-[#052E20] hover:bg-[#0FA976]"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Tasdiqlash
                      </button>
                      <button
                        type="button"
                        onClick={() => handleTeacherDecision(reqUser.id, "rejected")}
                        className="inline-flex items-center gap-1.5 rounded-[10px] border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
                      >
                        <XCircle className="h-3.5 w-3.5" /> Rad etish
                      </button>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        )}

        {tab === "universities" && (
          <div className="grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
            <form
              onSubmit={handleAddUni}
              className="flex h-fit flex-col gap-3 rounded-[16px] border border-[#232B3E] bg-[#121722] p-5"
            >
              <h2 className="text-sm font-bold text-[#EDF0F7]">Yangi universitet qo&apos;shish</h2>
              <input
                required
                value={uniName}
                onChange={(e) => setUniName(e.target.value)}
                placeholder="Universitet nomi"
                className={inputCls}
              />
              <div className="grid grid-cols-2 gap-2.5">
                <input required value={uniCountry} onChange={(e) => setUniCountry(e.target.value)} placeholder="Davlat" className={inputCls} />
                <input required value={uniCity} onChange={(e) => setUniCity(e.target.value)} placeholder="Shahar" className={inputCls} />
                <input value={uniSat} onChange={(e) => setUniSat(e.target.value)} placeholder="SAT talab" className={inputCls} />
                <input value={uniIelts} onChange={(e) => setUniIelts(e.target.value)} placeholder="IELTS talab" className={inputCls} />
              </div>
              <input
                value={uniTuition}
                onChange={(e) => setUniTuition(e.target.value)}
                placeholder="Kontrakt (masalan: $15,000 / yil)"
                className={inputCls}
              />
              <textarea
                rows={2}
                value={uniDesc}
                onChange={(e) => setUniDesc(e.target.value)}
                placeholder="Qisqa tavsif"
                className={inputCls}
              />
              <label className="flex items-center gap-2 text-xs text-[#C2CBE0]">
                <input type="checkbox" checked={uniGrant} onChange={(e) => setUniGrant(e.target.checked)} />
                Xalqaro grant mavjud
              </label>
              {actionMsg && <p className="text-xs text-[#10B981]">{actionMsg}</p>}
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 rounded-[10px] bg-[#10B981] py-2.5 text-xs font-semibold text-[#052E20] hover:bg-[#0FA976]"
              >
                <Plus className="h-3.5 w-3.5" /> Qo&apos;shish
              </button>
            </form>

            <div className="overflow-x-auto rounded-[16px] border border-[#232B3E] bg-[#121722]">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#232B3E] text-[#8F9BB3]">
                  <tr>
                    <th className="px-4 py-3 font-medium">Nomi</th>
                    <th className="px-4 py-3 font-medium">Davlat</th>
                    <th className="px-4 py-3 font-medium">IELTS</th>
                    <th className="px-4 py-3 font-medium text-right">Amal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#232B3E]">
                  {overview.universities.map((u) => (
                    <tr key={u.id} className="hover:bg-[#161C2A]">
                      <td className="px-4 py-3 font-medium text-[#EDF0F7]">{u.name}</td>
                      <td className="px-4 py-3 text-[#98A4BC]">{u.country}</td>
                      <td className="px-4 py-3 font-mono tabular-nums text-[#98A4BC]">{u.ieltsRequirement}</td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          aria-label={`${u.name} ni o'chirish`}
                          onClick={() => handleDeleteUni(u.id)}
                          className="rounded-[6px] p-1.5 text-[#8F9BB3] hover:bg-rose-500/15 hover:text-rose-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === "fields" && (
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-[16px] border border-[#232B3E] bg-[#121722] p-5">
              <h2 className="text-sm font-bold text-[#EDF0F7]">Yo&apos;nalish qo&apos;shish</h2>
              <form onSubmit={handleAddField} className="mt-3 flex gap-2">
                <input
                  value={fieldName}
                  onChange={(e) => setFieldName(e.target.value)}
                  placeholder="Masalan: Sun'iy Intellekt"
                  className={inputCls}
                />
                <button type="submit" className="shrink-0 rounded-[10px] bg-[#5B6CFA] px-4 py-2 text-xs font-semibold text-white">
                  Qo&apos;shish
                </button>
              </form>
              <div className="mt-4 divide-y divide-[#232B3E]">
                {overview.fields.map((f) => (
                  <div key={f.id} className="flex items-center justify-between py-2.5 text-sm">
                    <span>{f.name}</span>
                    <button
                      type="button"
                      onClick={async () => {
                        await apiRequest(`/api/admin/fields/${f.id}`, { method: "DELETE" }, adminToken);
                        await loadOverview(adminToken);
                        onCatalogChanged();
                      }}
                      className="text-xs text-rose-400 hover:underline"
                    >
                      O&apos;chirish
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-[16px] border border-[#232B3E] bg-[#121722] p-5">
              <h2 className="text-sm font-bold text-[#EDF0F7]">Reyting biriktirish</h2>
              <form onSubmit={handleAddRanking} className="mt-3 flex flex-col gap-2.5">
                <select value={rankField} onChange={(e) => setRankField(e.target.value)} className={inputCls}>
                  {overview.fields.map((f) => (
                    <option key={f.id} value={f.slug}>
                      {f.name}
                    </option>
                  ))}
                </select>
                <select value={rankUni} onChange={(e) => setRankUni(e.target.value)} className={inputCls}>
                  {overview.universities.map((u) => (
                    <option key={u.id} value={u.slug}>
                      {u.name}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min="1"
                  value={rankValue}
                  onChange={(e) => setRankValue(e.target.value)}
                  placeholder="O'rin (#)"
                  className={inputCls}
                />
                <button type="submit" className="rounded-[10px] bg-[#10B981] py-2 text-xs font-semibold text-[#052E20]">
                  Saqlash
                </button>
              </form>
            </div>
          </div>
        )}

        {tab === "users" && (
          <div className="overflow-x-auto rounded-[16px] border border-[#232B3E] bg-[#121722]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#232B3E] text-[#8F9BB3]">
                <tr>
                  <th className="px-4 py-3 font-medium">Ism</th>
                  <th className="px-4 py-3 font-medium">Login</th>
                  <th className="px-4 py-3 font-medium">Rol</th>
                  <th className="px-4 py-3 font-medium">Tarif</th>
                  <th className="px-4 py-3 font-medium text-right">Amal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#232B3E]">
                {overview.users.map((u) => (
                  <tr key={u.id} className="hover:bg-[#161C2A]">
                    <td className="px-4 py-3 font-medium text-[#EDF0F7]">
                      {`${u.firstName} ${u.lastName}`.trim() || u.username}
                    </td>
                    <td className="px-4 py-3 font-mono text-[#98A4BC]">@{u.username}</td>
                    <td className="px-4 py-3 text-[#98A4BC]">
                      {u.role === "teacher" ? "Ustoz" : u.role === "admin" ? "Admin" : "O'quvchi"}
                    </td>
                    <td className="px-4 py-3 text-[#10B981]">{u.plan === "pro" ? "Kengaytirilgan" : "Bepul"}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        aria-label={`${u.username} ni o'chirish`}
                        onClick={() => handleDeleteUser(u.id)}
                        className="rounded-[6px] p-1.5 text-[#8F9BB3] hover:bg-rose-500/15 hover:text-rose-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === "moderation" && (
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="rounded-[16px] border border-[#232B3E] bg-[#121722] p-5">
              <h2 className="text-sm font-bold text-[#EDF0F7]">Dars e&apos;lonlari</h2>
              <div className="mt-3 divide-y divide-[#232B3E]">
                {overview.lessons.map((l) => (
                  <div key={l.id} className="flex items-center justify-between gap-2 py-3 text-xs">
                    <div className="min-w-0">
                      <div className="truncate font-semibold text-[#EDF0F7]">{l.title}</div>
                      <div className="text-[#8F9BB3]">{l.teacherName}</div>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await apiRequest(`/api/admin/lessons/${l.id}`, { method: "DELETE" }, adminToken);
                        await loadOverview(adminToken);
                        onCatalogChanged();
                      }}
                      className="shrink-0 text-rose-400 hover:underline"
                    >
                      O&apos;chirish
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-[16px] border border-[#232B3E] bg-[#121722] p-5">
              <h2 className="text-sm font-bold text-[#EDF0F7]">Muhokama mavzulari</h2>
              <div className="mt-3 divide-y divide-[#232B3E]">
                {overview.discussions.map((d) => (
                  <div key={d.id} className="flex items-center justify-between gap-2 py-3 text-xs">
                    <div className="min-w-0">
                      <div className="truncate font-semibold text-[#EDF0F7]">{d.title}</div>
                      <div className="text-[#8F9BB3]">
                        {d.authorName} · {d.category}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await apiRequest(`/api/admin/discussions/${d.id}`, { method: "DELETE" }, adminToken);
                        await loadOverview(adminToken);
                      }}
                      className="shrink-0 text-rose-400 hover:underline"
                    >
                      O&apos;chirish
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-[16px] border border-[#232B3E] bg-[#121722] p-5">
              <h2 className="text-sm font-bold text-[#EDF0F7]">Jonli chat xabarlari</h2>
              <div className="mt-3 max-h-[380px] divide-y divide-[#232B3E] overflow-y-auto">
                {overview.roomMessages.length === 0 ? (
                  <div className="py-4 text-xs text-[#8F9BB3]">Hozircha xabarlar yo&apos;q.</div>
                ) : (
                  overview.roomMessages.map((m) => (
                    <div key={m.id} className="flex items-start justify-between gap-2 py-3 text-xs">
                      <div className="min-w-0">
                        <div className="font-semibold text-[#EDF0F7]">
                          {m.senderName} <span className="font-normal text-[#5B6CFA]">#{m.roomId}</span>
                        </div>
                        <div className="mt-0.5 line-clamp-2 text-[#98A4BC]">{m.body}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteRoomMessage(m.id)}
                        className="shrink-0 text-rose-400 hover:underline"
                      >
                        O&apos;chirish
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}