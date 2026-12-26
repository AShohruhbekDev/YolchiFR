import { useState } from "react";
import { CheckCircle2, Clock, Plus, ShieldCheck, Trash2, XCircle } from "lucide-react";
import { apiRequest } from "./lib/api";

const inputCls =
  "w-full rounded-[10px] border border-[#232B3E] bg-[#0B0E14] px-3.5 py-2.5 text-sm text-[#EDF0F7] placeholder-[#6B768E] outline-none focus:border-[#5B6CFA]";
const labelCls = "mb-1.5 block text-xs font-medium text-[#98A4BC]";
const CERT_KINDS = ["IELTS", "SAT", "TOEFL", "MILLIY", "DTM", "ACT", "GRE", "GMAT", "OTHER"];

export default function ProfilePage({
  token,
  user,
  universities,
  lessons,
  onUserUpdated,
}) {
  const [firstName, setFirstName] = useState(user.firstName);
  const [lastName, setLastName] = useState(user.lastName);
  const [email, setEmail] = useState(user.email);
  const [phone, setPhone] = useState(user.profile.phone);
  const [country, setCountry] = useState(user.profile.country);
  const [interestField, setInterestField] = useState(user.profile.interestField);
  const [specialization, setSpecialization] = useState(user.profile.specialization || "");
  const [bio, setBio] = useState(user.profile.bio);
  const [saveMessage, setSaveMessage] = useState("");
  const [saving, setSaving] = useState(false);

  const [certKind, setCertKind] = useState("IELTS");
  const [certTitle, setCertTitle] = useState("");
  const [certScore, setCertScore] = useState("");
  const [certError, setCertError] = useState("");

  const tv = user.teacherVerification;
  const [tvKind, setTvKind] = useState(tv?.certificateTitle ? tv.certificateKind : "IELTS");
  const [tvTitle, setTvTitle] = useState(tv?.certificateTitle || "");
  const [tvScore, setTvScore] = useState(tv?.certificateScore || "");
  const [tvCredId, setTvCredId] = useState(tv?.credentialId || "");
  const [tvCredUrl, setTvCredUrl] = useState(tv?.credentialUrl || "");
  const [tvSpec, setTvSpec] = useState(tv?.specialization || user.profile.specialization || "");
  const [tvExp, setTvExp] = useState(tv?.experienceYears || user.profile.experienceYears || "");
  const [tvNotes, setTvNotes] = useState(tv?.notes || "");
  const [tvBusy, setTvBusy] = useState(false);
  const [tvMsg, setTvMsg] = useState("");
  const [tvError, setTvError] = useState("");

  const savedUnis = universities.filter((u) => user.savedUniversitySlugs.includes(u.slug));
  const enrolledLessons = lessons.filter((l) => l.enrolledUserIds.includes(user.id));

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaveMessage("");
    setSaving(true);
    try {
      const data = await apiRequest(
        "/api/auth/profile",
        {
          method: "PATCH",
          body: JSON.stringify({
            firstName: firstName.trim(),
            lastName: lastName.trim(),
            email: email.trim(),
            profile: {
              phone: phone.trim(),
              country: country.trim(),
              interestField: interestField.trim(),
              specialization: specialization.trim(),
              bio: bio.trim(),
            },
          }),
        },
        token
      );
      onUserUpdated(data.user);
      setSaveMessage("Profil ma'lumotlari saqlandi.");
    } catch (err) {
      setSaveMessage(err instanceof Error ? err.message : "Saqlashda xatolik.");
    } finally {
      setSaving(false);
    }
  };

  const handleAddCert = async (e) => {
    e.preventDefault();
    setCertError("");
    try {
      const data = await apiRequest(
        "/api/auth/certificates",
        {
          method: "POST",
          body: JSON.stringify({
            kind: certKind,
            title: certTitle.trim(),
            score: certScore.trim(),
          }),
        },
        token
      );
      onUserUpdated(data.user);
      setCertTitle("");
      setCertScore("");
    } catch (err) {
      setCertError(err instanceof Error ? err.message : "Sertifikat qo'shilmadi.");
    }
  };

  const handleDeleteCert = async (certId) => {
    try {
      const data = await apiRequest(`/api/auth/certificates/${certId}`, { method: "DELETE" }, token);
      onUserUpdated(data.user);
    } catch (err) {
      setCertError(err instanceof Error ? err.message : "Sertifikatni o'chirib bo'lmadi.");
    }
  };

  const handleSubmitVerification = async (e) => {
    e.preventDefault();
    setTvError("");
    setTvMsg("");
    setTvBusy(true);
    try {
      const data = await apiRequest(
        "/api/auth/teacher-verification",
        {
          method: "POST",
          body: JSON.stringify({
            certificateKind: tvKind,
            certificateTitle: tvTitle.trim(),
            certificateScore: tvScore.trim(),
            credentialId: tvCredId.trim(),
            credentialUrl: tvCredUrl.trim(),
            specialization: tvSpec.trim(),
            experienceYears: tvExp.trim(),
            notes: tvNotes.trim(),
          }),
        },
        token
      );
      onUserUpdated(data.user);
      setTvMsg("Arizangiz yuborildi. Admin sertifikatingizni tekshirib tasdiqlaydi.");
    } catch (err) {
      setTvError(err instanceof Error ? err.message : "Arizani yuborib bo'lmadi.");
    } finally {
      setTvBusy(false);
    }
  };

  return (
    <div className="animate-fade-up flex flex-col gap-6">
      <div>
        <p className="text-xs font-medium text-[#5B6CFA]">Shaxsiy kabinet</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Mening profilim</h1>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.25fr_0.75fr]">
        <section className="rounded-[16px] border border-[#232B3E] bg-[#121722] p-6">
          <h2 className="text-base font-semibold text-[#EDF0F7]">Asosiy ma&apos;lumotlar</h2>
          <form onSubmit={handleSaveProfile} className="mt-5 flex flex-col gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="pf-first" className={labelCls}>Ism</label>
                <input id="pf-first" value={firstName} onChange={(e) => setFirstName(e.target.value)} className={inputCls} />
              </div>
              <div>
                <label htmlFor="pf-last" className={labelCls}>Familiya</label>
                <input id="pf-last" value={lastName} onChange={(e) => setLastName(e.target.value)} className={inputCls} />
              </div>
              <div>
                <label htmlFor="pf-email" className={labelCls}>Email</label>
                <input id="pf-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} />
              </div>
              <div>
                <label htmlFor="pf-phone" className={labelCls}>Telefon</label>
                <input id="pf-phone" value={phone} onChange={(e) => setPhone(e.target.value)} className={inputCls} />
              </div>
              <div>
                <label htmlFor="pf-country" className={labelCls}>Mamlakat</label>
                <input id="pf-country" value={country} onChange={(e) => setCountry(e.target.value)} className={inputCls} />
              </div>
              <div>
                <div className={labelCls}>Platformadagi rol</div>
                <div className="rounded-[10px] border border-[#232B3E] bg-[#0B0E14] px-3.5 py-2.5 text-sm text-[#C2CBE0]">
                  {user.role === "teacher" && tv?.status === "approved"
                    ? "Tasdiqlangan ustoz"
                    : user.role === "admin"
                    ? "Admin"
                    : tv?.status === "pending"
                    ? "O'quvchi (ustozlik tekshiruvida)"
                    : "O'quvchi"}
                </div>
              </div>
              <div>
                <label htmlFor="pf-field" className={labelCls}>Qiziqqan yo&apos;nalish</label>
                <input id="pf-field" value={interestField} onChange={(e) => setInterestField(e.target.value)} className={inputCls} />
              </div>
              <div>
                <label htmlFor="pf-spec" className={labelCls}>Ustoz mutaxassisligi</label>
                <input
                  id="pf-spec"
                  value={specialization}
                  onChange={(e) => setSpecialization(e.target.value)}
                  placeholder="IELTS & Writing Mentor"
                  className={inputCls}
                />
              </div>
            </div>
            <div>
              <label htmlFor="pf-bio" className={labelCls}>Qisqa ma&apos;lumot (bio)</label>
              <textarea id="pf-bio" rows={3} value={bio} onChange={(e) => setBio(e.target.value)} className={inputCls} />
            </div>

            {saveMessage && <p className="text-xs text-[#10B981]">{saveMessage}</p>}

            <button
              type="submit"
              disabled={saving}
              className="w-fit rounded-[10px] bg-[#5B6CFA] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#4A5BE8] disabled:opacity-60"
            >
              {saving ? "Saqlanmoqda..." : "O'zgarishlarni saqlash"}
            </button>
          </form>
        </section>

        <section className="rounded-[16px] border border-[#232B3E] bg-[#121722] p-6">
          <h2 className="text-base font-semibold text-[#EDF0F7]">Sertifikatlarim</h2>
          <p className="mt-1 text-xs text-[#8F9BB3]">
            Bu ballar universitetlar mosligini va AI tavsiyalarini aniqlaydi.
          </p>

          <form onSubmit={handleAddCert} className="mt-4 flex flex-col gap-2.5 border-b border-[#232B3E] pb-4">
            <div className="grid grid-cols-2 gap-2">
              <select
                aria-label="Sertifikat turi"
                value={certKind}
                onChange={(e) => setCertKind(e.target.value)}
                className={inputCls}
              >
                {CERT_KINDS.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
              <input
                aria-label="Sertifikat bali"
                required
                value={certScore}
                onChange={(e) => setCertScore(e.target.value)}
                placeholder="Ball (7.5 / A+)"
                className={inputCls}
              />
            </div>
            <input
              aria-label="Sertifikat fani yoki nomi"
              value={certTitle}
              onChange={(e) => setCertTitle(e.target.value)}
              placeholder="Fan (masalan: Matematika)"
              className={inputCls}
            />
            {certError && <p className="text-xs text-rose-300">{certError}</p>}
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 rounded-[10px] border border-[#2D374E] bg-[#181F2E] py-2 text-xs font-semibold text-[#EDF0F7] hover:border-[#5B6CFA]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Sertifikat qo&apos;shish</span>
            </button>
          </form>

          <div className="mt-4 flex flex-col gap-2">
            {user.certificates.length === 0 ? (
              <p className="text-xs text-[#8F9BB3]">Hozircha sertifikat kiritilmagan.</p>
            ) : (
              user.certificates.map((c) => (
                <div key={c.id} className="flex items-center justify-between gap-2 rounded-[10px] bg-[#0E121A] px-3.5 py-2.5">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-[#EDF0F7]">
                      {c.kind} {c.title}
                    </div>
                    <div className="font-mono text-xs tabular-nums text-[#10B981]">{c.score}</div>
                  </div>
                  <button
                    type="button"
                    aria-label={`${c.kind} sertifikatini o'chirish`}
                    onClick={() => handleDeleteCert(c.id)}
                    className="rounded-[6px] p-1.5 text-[#8F9BB3] hover:bg-rose-500/15 hover:text-rose-300"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      <section className="rounded-[16px] border border-[#232B3E] bg-[#121722] p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#10B981]" />
            <div>
              <h2 className="text-base font-semibold text-[#EDF0F7]">
                Ustozlik tasdig&apos;i (sertifikat tekshiruvi)
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#98A4BC]">
                Dars e&apos;lon qilish uchun sertifikatingiz va ID raqamingiz admin tekshiruvidan o&apos;tishi shart.
              </p>
            </div>
          </div>

          {tv?.status === "approved" && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#10B981]">
              <CheckCircle2 className="h-4 w-4" /> Tasdiqlangan
            </span>
          )}
          {tv?.status === "pending" && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-400">
              <Clock className="h-4 w-4" /> Tekshirilmoqda
            </span>
          )}
          {tv?.status === "rejected" && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-400">
              <XCircle className="h-4 w-4" /> Rad etilgan
            </span>
          )}
        </div>

        {tv?.status === "approved" ? (
          <div className="mt-4 grid gap-3 rounded-[12px] border border-[#10B981]/30 bg-[#0E1816] p-4 text-xs sm:grid-cols-4">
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
              <div className="text-[#8F9BB3]">Mutaxassislik</div>
              <div className="mt-1 text-[#EDF0F7]">{tv.specialization}</div>
            </div>
          </div>
        ) : tv?.status === "pending" ? (
          <div className="mt-4 rounded-[12px] border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-100">
            <div className="font-semibold">Arizangiz admin tekshiruvida.</div>
            <p className="mt-1 text-amber-200/80">
              Yuborilgan sertifikat: {tv.certificateKind} {tv.certificateTitle} ({tv.certificateScore}) · ID:{" "}
              {tv.credentialId} · Fan: {tv.specialization}
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmitVerification} className="mt-5 flex flex-col gap-4">
            {tv?.status === "rejected" && tv.reviewNote && (
              <div className="rounded-[10px] border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200">
                Rad etilish sababi: {tv.reviewNote}. Ma&apos;lumotlarni to&apos;g&apos;rilab qayta yuborishingiz mumkin.
              </div>
            )}
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label htmlFor="pf-tv-kind" className={labelCls}>Sertifikat turi *</label>
                <select id="pf-tv-kind" value={tvKind} onChange={(e) => setTvKind(e.target.value)} className={inputCls}>
                  {CERT_KINDS.map((k) => (
                    <option key={k} value={k}>
                      {k}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="pf-tv-title" className={labelCls}>Sertifikat nomi / fani *</label>
                <input
                  id="pf-tv-title"
                  required
                  value={tvTitle}
                  onChange={(e) => setTvTitle(e.target.value)}
                  placeholder="IELTS Academic / Milliy Matematika"
                  className={inputCls}
                />
              </div>
              <div>
                <label htmlFor="pf-tv-score" className={labelCls}>Ball / daraja *</label>
                <input
                  id="pf-tv-score"
                  required
                  value={tvScore}
                  onChange={(e) => setTvScore(e.target.value)}
                  placeholder="8.0 / 1520 / A+"
                  className={inputCls}
                />
              </div>
              <div>
                <label htmlFor="pf-tv-cred" className={labelCls}>Seriya / ID raqami *</label>
                <input
                  id="pf-tv-cred"
                  required
                  value={tvCredId}
                  onChange={(e) => setTvCredId(e.target.value)}
                  placeholder="TRF-2025-88412"
                  className={inputCls}
                />
              </div>
              <div>
                <label htmlFor="pf-tv-spec" className={labelCls}>Dars beradigan fan *</label>
                <input
                  id="pf-tv-spec"
                  required
                  value={tvSpec}
                  onChange={(e) => setTvSpec(e.target.value)}
                  placeholder="Matematika / Python / IELTS"
                  className={inputCls}
                />
              </div>
              <div>
                <label htmlFor="pf-tv-exp" className={labelCls}>Tajriba</label>
                <input
                  id="pf-tv-exp"
                  value={tvExp}
                  onChange={(e) => setTvExp(e.target.value)}
                  placeholder="3 yil"
                  className={inputCls}
                />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="pf-tv-url" className={labelCls}>Tekshiruv havolasi (ixtiyoriy)</label>
                <input
                  id="pf-tv-url"
                  type="url"
                  value={tvCredUrl}
                  onChange={(e) => setTvCredUrl(e.target.value)}
                  placeholder="https://verify.example.com/..."
                  className={inputCls}
                />
              </div>
              <div>
                <label htmlFor="pf-tv-notes" className={labelCls}>Qo&apos;shimcha izoh</label>
                <input
                  id="pf-tv-notes"
                  value={tvNotes}
                  onChange={(e) => setTvNotes(e.target.value)}
                  placeholder="Ta'lim va o'quvchilar natijalari"
                  className={inputCls}
                />
              </div>
            </div>
            {tvError && <p className="text-xs text-rose-300">{tvError}</p>}
            {tvMsg && <p className="text-xs text-[#10B981]">{tvMsg}</p>}
            <button
              type="submit"
              disabled={tvBusy}
              className="w-fit rounded-[10px] bg-[#10B981] px-5 py-2.5 text-sm font-semibold text-[#052E20] hover:bg-[#0FA976] disabled:opacity-60"
            >
              {tvBusy ? "Yuborilmoqda..." : "Tasdiqlashga yuborish"}
            </button>
          </form>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-[16px] border border-[#232B3E] bg-[#121722] p-6">
          <h2 className="text-base font-semibold text-[#EDF0F7]">Saqlangan universitetlar</h2>
          <div className="mt-4 divide-y divide-[#232B3E]">
            {savedUnis.length === 0 ? (
              <p className="text-sm text-[#8F9BB3]">Hali universitet saqlanmagan.</p>
            ) : (
              savedUnis.map((u) => (
                <div key={u.id} className="flex items-center justify-between py-3 first:pt-0 last:pb-0">
                  <div>
                    <div className="text-sm font-semibold text-[#EDF0F7]">{u.name}</div>
                    <div className="text-xs text-[#8F9BB3]">
                      {u.city}, {u.country}
                    </div>
                  </div>
                  <span className="font-mono text-xs tabular-nums text-[#10B981]">
                    {u.internationalGrant ? "Grant bor" : "Kontrakt"}
                  </span>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="rounded-[16px] border border-[#232B3E] bg-[#121722] p-6">
          <h2 className="text-base font-semibold text-[#EDF0F7]">Yozilgan darslarim</h2>
          <div className="mt-4 divide-y divide-[#232B3E]">
            {enrolledLessons.length === 0 ? (
              <p className="text-sm text-[#8F9BB3]">Hali hech qanday darsga yozilmagansiz.</p>
            ) : (
              enrolledLessons.map((l) => (
                <div key={l.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="text-sm font-semibold text-[#EDF0F7]">{l.title}</div>
                  <div className="text-xs text-[#8F9BB3]">
                    {l.teacherName} · {l.schedule}
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}