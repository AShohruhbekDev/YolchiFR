import { useState } from "react";
import { ArrowLeft, Plus, ShieldCheck, Trash2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { apiRequest } from "./lib/api";

const CERT_KINDS = [
  { value: "IELTS", label: "IELTS" },
  { value: "SAT", label: "SAT" },
  { value: "TOEFL", label: "TOEFL" },
  { value: "MILLIY", label: "Milliy sertifikat" },
  { value: "DTM", label: "DTM" },
  { value: "ACT", label: "ACT" },
  { value: "OTHER", label: "Boshqa" },
];

const inputCls =
  "w-full rounded-[10px] border border-[#232B3E] bg-[#0B0E14] px-3.5 py-2.5 text-sm text-[#EDF0F7] placeholder-[#5F6B85] outline-none transition-colors focus:border-[#5B6CFA]";
const labelCls = "mb-1.5 block text-xs font-medium text-[#98A4BC]";

export default function RegisterPage({ onSuccess }) {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("student");
  const [interestField, setInterestField] = useState("");
  const [specialization, setSpecialization] = useState("");
  const [certKind, setCertKind] = useState("IELTS");
  const [certTitle, setCertTitle] = useState("");
  const [certScore, setCertScore] = useState("");
  const [credentialId, setCredentialId] = useState("");
  const [credentialUrl, setCredentialUrl] = useState("");
  const [experienceYears, setExperienceYears] = useState("");
  const [teacherNotes, setTeacherNotes] = useState("");
  const [certs, setCerts] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (role === "teacher") {
      if (!specialization.trim() || !certTitle.trim() || !certScore.trim() || !credentialId.trim()) {
        setError(
          "Ustoz sifatida ro'yxatdan o'tish uchun dars beradigan fan, sertifikat nomi, ball/daraja va seriya/ID raqamini to'liq kiriting."
        );
        return;
      }
    }
    setLoading(true);
    try {
      const data = await apiRequest("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({
          username: username.trim(),
          password,
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          email: email.trim(),
          role,
          profile: {
            interestField: interestField.trim(),
            specialization: role === "teacher" ? specialization.trim() : "",
            experienceYears: role === "teacher" ? experienceYears.trim() : "",
            country: "O'zbekiston",
          },
          teacherVerification:
            role === "teacher"
              ? {
                  certificateKind: certKind,
                  certificateTitle: certTitle.trim(),
                  certificateScore: certScore.trim(),
                  credentialId: credentialId.trim(),
                  credentialUrl: credentialUrl.trim(),
                  specialization: specialization.trim(),
                  experienceYears: experienceYears.trim(),
                  notes: teacherNotes.trim(),
                }
              : null,
          certificates: certs
            .filter((c) => c.score.trim())
            .map((c) => ({ kind: c.kind, title: c.title.trim(), score: c.score.trim() })),
        }),
      });
      onSuccess(data.token, data.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ro'yxatdan o'tishda xatolik.");
    } finally {
      setLoading(false);
    }
  };

  const addCert = () =>
    setCerts((prev) => [...prev, { id: Date.now() + Math.random(), kind: "IELTS", title: "", score: "" }]);

  return (
    <div className="flex min-h-screen flex-col bg-[#0B0E14] text-[#EDF0F7]">
      <header className="border-b border-[#232B3E] px-6 py-4">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => navigate("/")}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#98A4BC] transition-colors hover:text-[#EDF0F7]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Bosh sahifaga</span>
          </button>
          <div className="flex items-center gap-2.5 text-base font-bold">
            <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] bg-[#5B6CFA] text-white" aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                <path d="M12 2L14.8 9.2L22 12L14.8 14.8L12 22L9.2 14.8L2 12L9.2 9.2L12 2Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                <circle cx="12" cy="12" r="2.2" fill="currentColor" />
              </svg>
            </span>
            <span>Yo&apos;lchi</span>
          </div>
          <div className="w-24" />
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-6 py-12">
        <div className="w-full max-w-[640px] rounded-[20px] border border-[#232B3E] bg-[#121722] p-7 sm:p-9">
          <h1 className="text-2xl font-bold tracking-tight">Yangi hisob yarating</h1>
          <p className="mt-1.5 text-sm text-[#8F9BB3]">O&apos;quvchi yoki ustoz sifatida qo&apos;shiling.</p>

          <form onSubmit={handleRegisterSubmit} className="mt-6 flex flex-col gap-5">
            <div className="grid grid-cols-2 gap-1 rounded-[10px] bg-[#0B0E14] p-1">
              <button
                type="button"
                onClick={() => setRole("student")}
                className={`rounded-[8px] py-2 text-xs font-semibold transition-colors ${
                  role === "student" ? "bg-[#5B6CFA] text-white" : "text-[#98A4BC] hover:text-[#EDF0F7]"
                }`}
              >
                O&apos;quvchi sifatida
              </button>
              <button
                type="button"
                onClick={() => setRole("teacher")}
                className={`rounded-[8px] py-2 text-xs font-semibold transition-colors ${
                  role === "teacher" ? "bg-[#10B981] text-[#052E20]" : "text-[#98A4BC] hover:text-[#EDF0F7]"
                }`}
              >
                Ustoz sifatida
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="reg-first" className={labelCls}>Ism</label>
                <input id="reg-first" value={firstName} onChange={(e) => setFirstName(e.target.value)} required placeholder="Masalan: Aziz" className={inputCls} />
              </div>
              <div>
                <label htmlFor="reg-last" className={labelCls}>Familiya</label>
                <input id="reg-last" value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="Ixtiyoriy" className={inputCls} />
              </div>
              <div>
                <label htmlFor="reg-username" className={labelCls}>Login (lotin harflarida)</label>
                <input id="reg-username" value={username} onChange={(e) => setUsername(e.target.value)} required placeholder="aziz2027" className={inputCls} />
              </div>
              <div>
                <label htmlFor="reg-password" className={labelCls}>Parol (kamida 6 belgi)</label>
                <input id="reg-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} className={inputCls} />
              </div>
              <div>
                <label htmlFor="reg-email" className={labelCls}>Email</label>
                <input id="reg-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="aziz@example.com" className={inputCls} />
              </div>
              <div>
                <label htmlFor="reg-field" className={labelCls}>{role === "teacher" ? "Dars beradigan fan" : "Qiziqqan yo'nalish"}</label>
                <input
                  id="reg-field"
                  value={role === "teacher" ? specialization : interestField}
                  onChange={(e) => (role === "teacher" ? setSpecialization(e.target.value) : setInterestField(e.target.value))}
                  required={role === "teacher"}
                  placeholder={role === "teacher" ? "Masalan: IELTS / Matematika" : "Masalan: Dasturlash"}
                  className={inputCls}
                />
              </div>
            </div>

            {role === "teacher" && (
              <div className="rounded-[12px] border border-[#10B981]/35 bg-[#0E1816] p-4">
                <div className="flex items-start gap-2.5">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#10B981]" />
                  <div>
                    <h2 className="text-sm font-semibold text-[#EDF0F7]">Ustozlik sertifikati tekshiruvi (majburiy)</h2>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#98A4BC]">Admin tekshiruvidan so&apos;ng dars e&apos;lon qilish ochiladi.</p>
                  </div>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="tv-kind" className={labelCls}>Sertifikat turi *</label>
                    <select id="tv-kind" value={certKind} onChange={(e) => setCertKind(e.target.value)} className={inputCls}>
                      {CERT_KINDS.map((k) => (
                        <option key={k.value} value={k.value}>{k.label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="tv-score" className={labelCls}>Ball yoki daraja *</label>
                    <input id="tv-score" required value={certScore} onChange={(e) => setCertScore(e.target.value)} placeholder="Masalan: 8.0 / 1520 / A+" className={inputCls} />
                  </div>
                  <div>
                    <label htmlFor="tv-title" className={labelCls}>Sertifikat nomi / fani *</label>
                    <input id="tv-title" required value={certTitle} onChange={(e) => setCertTitle(e.target.value)} placeholder="IELTS Academic / Milliy Matematika" className={inputCls} />
                  </div>
                  <div>
                    <label htmlFor="tv-cred" className={labelCls}>Seriya yoki ID raqami *</label>
                    <input id="tv-cred" required value={credentialId} onChange={(e) => setCredentialId(e.target.value)} placeholder="Masalan: TRF-2025-88412" className={inputCls} />
                  </div>
                  <div>
                    <label htmlFor="tv-exp" className={labelCls}>Tajriba (ixtiyoriy)</label>
                    <input id="tv-exp" value={experienceYears} onChange={(e) => setExperienceYears(e.target.value)} placeholder="Masalan: 3 yil" className={inputCls} />
                  </div>
                  <div>
                    <label htmlFor="tv-url" className={labelCls}>Tekshiruv havolasi (ixtiyoriy)</label>
                    <input id="tv-url" type="url" value={credentialUrl} onChange={(e) => setCredentialUrl(e.target.value)} placeholder="https://verify.example.com/..." className={inputCls} />
                  </div>
                </div>
                <div className="mt-3">
                  <label htmlFor="tv-notes" className={labelCls}>Qo&apos;shimcha izoh (ixtiyoriy)</label>
                  <textarea id="tv-notes" rows={2} value={teacherNotes} onChange={(e) => setTeacherNotes(e.target.value)} placeholder="Qayerda ishlagansiz, o'quvchilaringiz natijalari..." className={inputCls} />
                </div>
              </div>
            )}

            <div className="border-t border-[#232B3E] pt-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-[#EDF0F7]">Sertifikatlar (ixtiyoriy)</h2>
                  <p className="text-xs text-[#8F9BB3]">Universitet mosligini aniqroq hisoblash uchun.</p>
                </div>
                <button
                  type="button"
                  onClick={addCert}
                  className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#2D374E] bg-[#181F2E] px-3 py-1.5 text-xs font-semibold text-[#EDF0F7] hover:bg-[#222B3F]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Qo&apos;shish</span>
                </button>
              </div>

              {certs.length > 0 && (
                <div className="mt-3 flex flex-col gap-2.5">
                  {certs.map((c) => (
                    <div key={c.id} className="grid grid-cols-1 items-center gap-2 sm:grid-cols-[1fr_1fr_1fr_auto]">
                      <select
                        aria-label="Sertifikat turi"
                        value={c.kind}
                        onChange={(e) => setCerts((prev) => prev.map((item) => (item.id === c.id ? { ...item, kind: e.target.value } : item)))}
                        className={inputCls}
                      >
                        {CERT_KINDS.map((k) => (
                          <option key={k.value} value={k.value}>{k.label}</option>
                        ))}
                      </select>
                      <input
                        aria-label="Sertifikat fani yoki nomi"
                        value={c.title}
                        onChange={(e) => setCerts((prev) => prev.map((item) => (item.id === c.id ? { ...item, title: e.target.value } : item)))}
                        placeholder="Fan / nomi"
                        className={inputCls}
                      />
                      <input
                        aria-label="Ball yoki daraja"
                        value={c.score}
                        onChange={(e) => setCerts((prev) => prev.map((item) => (item.id === c.id ? { ...item, score: e.target.value } : item)))}
                        placeholder="7.5 / A+"
                        className={inputCls}
                      />
                      <button
                        type="button"
                        aria-label="Sertifikatni o'chirish"
                        onClick={() => setCerts((prev) => prev.filter((item) => item.id !== c.id))}
                        className="rounded-[8px] p-2 text-[#8F9BB3] hover:bg-rose-500/15 hover:text-rose-300"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {error && (
              <p className="rounded-[10px] border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="rounded-[10px] bg-[#5B6CFA] py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#4A5BE8] disabled:opacity-60"
            >
              {loading ? "Yaratilmoqda..." : "Ro'yxatdan o'tish"}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-[#98A4BC]">
            Hisobingiz bormi?{" "}
            <button type="button" onClick={() => navigate("/login")} className="font-semibold text-[#5B6CFA] hover:underline">
              Kirish
            </button>
          </p>
        </div>
      </main>
    </div>
  );
}