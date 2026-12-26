import { useEffect, useState } from "react";
import { ArrowRight, Building2, Compass, GraduationCap, Layers, Map, MessageSquare, Users } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { ROADMAPS } from "./data/roadmaps";
import { SEED_UNIVERSITIES } from "./data/seedUniversities";

const CURRENT_YEAR = new Date().getFullYear();

const HIGHLIGHTS = [
  {
    id: "ai",
    label: "AI test",
    icon: Compass,
    title: "5 savol — 3 ta mos soha",
    note: "Qiziqish va ballaringizga qarab O'zbekiston va xorij OTMlari.",
    accent: "#5B6CFA",
  },
  {
    id: "roadmap",
    label: "Yo'l xaritasi",
    icon: Map,
    title: "16 yo'nalish × 100 mavzu",
    note: "Bosqichma-bosqich belgilab, natijangizni kuzating.",
    accent: "#10B981",
  },
  {
    id: "teachers",
    label: "Ustozlar",
    icon: GraduationCap,
    title: "Tasdiqlangan jonli darslar",
    note: "Sertifikatli ustozlardan guruh va 1-ga-1 ta'lim.",
    accent: "#F59E0B",
  },
];

function BrandLogo({ size = 30 }) {
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-[10px] bg-[#5B6CFA] text-white"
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

export default function LandingPage({ isAuthenticated }) {
  const navigate = useNavigate();
  const skipSplash = (() => {
    if (typeof window === "undefined") return false;
    try {
      return (
        new URLSearchParams(window.location.search).get("autostart") === "1" ||
        window.sessionStorage.getItem("yolchi_splash_done") === "1"
      );
    } catch {
      return new URLSearchParams(window.location.search).get("autostart") === "1";
    }
  })();

  const [showSplash, setShowSplash] = useState(!skipSplash);
  const [progress, setProgress] = useState(8);
  const [activeIdx, setActiveIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  const finishSplash = () => {
    try {
      window.sessionStorage.setItem("yolchi_splash_done", "1");
    } catch {
      // The splash can still be dismissed when browser storage is unavailable.
    }
    setShowSplash(false);
  };

  useEffect(() => {
    if (!showSplash || paused) return;
    const start = Date.now();
    const duration = 2200;
    const timer = window.setInterval(() => {
      const elapsed = Date.now() - start;
      const pct = Math.min(100, Math.round(8 + (elapsed / duration) * 92));
      setProgress(pct);
      const nextTab = Math.min(HIGHLIGHTS.length - 1, Math.floor((elapsed / duration) * HIGHLIGHTS.length));
      setActiveIdx(nextTab);
      if (elapsed >= duration) {
        window.clearInterval(timer);
        window.setTimeout(finishSplash, 160);
      }
    }, 35);
    return () => window.clearInterval(timer);
  }, [showSplash, paused]);

  if (showSplash) {
    const active = HIGHLIGHTS[activeIdx];
    const ActiveIcon = active.icon;
    return (
      <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0B0E14] px-6 text-[#EDF0F7]" data-screen="splash">
        <div className="flex w-full max-w-md flex-col items-center text-center">
          <button
            type="button"
            onClick={finishSplash}
            className="group mb-5 rounded-[18px] transition-transform duration-200 hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#5B6CFA]"
            aria-label="Platformani ochish"
          >
            <BrandLogo size={58} />
          </button>

          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Yo&apos;lchi</h1>
          <p className="mt-2 text-sm text-[#98A4BC]">Yo&apos;nalish. Yo&apos;l xaritasi. Universitet.</p>

          <div className="mt-8 w-full rounded-[16px] border border-[#232B3E] bg-[#121722] p-2" role="tablist" aria-label="Asosiy bo'limlar">
            <div className="grid grid-cols-3 gap-1">
              {HIGHLIGHTS.map((item, idx) => {
                const Icon = item.icon;
                const isSelected = idx === activeIdx;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => {
                      setPaused(true);
                      setActiveIdx(idx);
                      setProgress(100);
                    }}
                    className={`flex items-center justify-center gap-1.5 rounded-[10px] px-2.5 py-2 text-xs font-semibold transition-colors ${
                      isSelected ? "bg-[#1A2233] text-[#EDF0F7]" : "text-[#8F9BB3] hover:text-[#EDF0F7]"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" style={{ color: isSelected ? item.accent : undefined }} />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="mt-2 flex items-start gap-3 rounded-[12px] bg-[#0B0E14] px-4 py-3.5 text-left">
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px]" style={{ backgroundColor: `${active.accent}1F` }}>
                <ActiveIcon className="h-4 w-4" style={{ color: active.accent }} />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-[#EDF0F7]">{active.title}</div>
                <div className="mt-0.5 text-xs leading-relaxed text-[#8F9BB3]">{active.note}</div>
              </div>
            </div>
          </div>

          <div className="mt-6 h-1 w-full overflow-hidden rounded-full bg-[#181F2E]">
            <div className="h-full origin-left rounded-full bg-[#5B6CFA] transition-transform duration-150 ease-out" style={{ transform: `scaleX(${progress / 100})` }} />
          </div>

          <div className="mt-6 flex w-full items-center justify-between gap-4">
            <span className="font-mono text-xs tabular-nums text-[#6B768E]">{paused ? "Tayyor" : `${progress}%`}</span>
            <div className="flex items-center gap-4">
              <button type="button" onClick={finishSplash} className="text-xs font-medium text-[#8F9BB3] transition-colors hover:text-[#EDF0F7]">
                O&apos;tkazib yuborish
              </button>
              <button
                type="button"
                onClick={finishSplash}
                className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#5B6CFA] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#4A5BE8]"
              >
                <span>Boshlash</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const featuredUnis = SEED_UNIVERSITIES.filter((u) =>
    ["mit", "eth-zurich", "westminster-international-university-in-tashkent", "inha-university-in-tashkent"].includes(u.slug)
  );

  return (
    <div className="min-h-screen bg-[#0B0E14] text-[#EDF0F7]">
      <header className="sticky top-0 z-30 border-b border-[#232B3E] bg-[#0B0E14]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-8 px-6">
          <a href="#top" className="flex shrink-0 items-center gap-2.5 text-lg font-bold tracking-tight whitespace-nowrap">
            <BrandLogo size={30} />
            <span>Yo&apos;lchi</span>
          </a>

          <nav className="hidden items-center gap-7 text-sm font-medium text-[#98A4BC] md:flex" aria-label="Asosiy navigatsiya">
            <a href="#imkoniyatlar" className="shrink-0 whitespace-nowrap transition-colors hover:text-[#EDF0F7]">AI yo&apos;nalish</a>
            <a href="#roadmap" className="shrink-0 whitespace-nowrap transition-colors hover:text-[#EDF0F7]">Yo&apos;l xaritasi</a>
            <a href="#universitetlar" className="shrink-0 whitespace-nowrap transition-colors hover:text-[#EDF0F7]">Universitetlar</a>
            <a href="#tariflar" className="shrink-0 whitespace-nowrap transition-colors hover:text-[#EDF0F7]">Tariflar</a>
          </nav>

          <button
            type="button"
            onClick={() => navigate(isAuthenticated ? "/overview" : "/login")}
            className="shrink-0 rounded-[10px] bg-[#5B6CFA] px-4 py-2 text-sm font-semibold text-white whitespace-nowrap transition-colors hover:bg-[#4A5BE8]"
          >
            {isAuthenticated ? "Boshqaruv" : "Kirish"}
          </button>
        </div>
      </header>

      <main id="top">
        <section className="mx-auto max-w-[1200px] px-6 pb-20 pt-14 lg:pb-24 lg:pt-20">
          <div className="grid items-stretch gap-12 lg:grid-cols-[1.05fr_0.95fr]">
            <div className="flex flex-col justify-center">
              <p className="text-sm font-medium text-[#10B981]">O&apos;quvchi, abituriyent va ustozlar uchun</p>
              <h1 className="mt-4 max-w-xl text-4xl font-extrabold leading-[1.12] tracking-tight sm:text-5xl">
                To&apos;g&apos;ri yo&apos;nalish tanlang va maqsadga tezroq yeting
              </h1>
              <p className="mt-4 max-w-md text-base leading-relaxed text-[#98A4BC]">
                AI test bilan 3 ta mos sohani toping, 100 mavzuli yo&apos;l xaritasi bilan tayyorlaning va tasdiqlangan ustozlardan dars oling.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => navigate(isAuthenticated ? "/overview" : "/register")}
                  className="inline-flex items-center gap-2 rounded-[10px] bg-[#5B6CFA] px-6 py-3 text-sm font-semibold text-white whitespace-nowrap transition-colors hover:bg-[#4A5BE8]"
                >
                  <span>{isAuthenticated ? "Boshqaruvga o'tish" : "Bepul boshlash"}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate(isAuthenticated ? "/overview" : "/login")}
                  className="inline-flex items-center rounded-[10px] border border-[#232B3E] bg-[#121722] px-5 py-3 text-sm font-semibold text-[#EDF0F7] whitespace-nowrap transition-colors hover:border-[#3A4663] hover:bg-[#181F2E]"
                >
                  Kirish
                </button>
              </div>
            </div>

            <div className="relative overflow-hidden rounded-[20px] border border-[#232B3E] bg-[#121722]">
              <CampusImage
                src="/assets/images/campus.svg"
                alt="Zamonaviy xalqaro universitet hovlisi tongda"
                fallbackLabel="Xalqaro universitet kampusi"
                className="h-[320px] w-full object-cover lg:h-full lg:min-h-[420px]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0B0E14]/85 via-[#0B0E14]/20 to-transparent" />
              <div className="absolute bottom-5 left-5 right-5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#E4E9F4]">
                <span className="font-semibold">O&apos;zbekiston va xorij OTMlari</span>
                <span className="font-mono tabular-nums text-[#C3CCE0]">1 600 mavzu</span>
              </div>
            </div>
          </div>

          <div className="mt-14 grid grid-cols-2 gap-4 border-t border-[#232B3E] pt-10 md:grid-cols-4">
            {[
              ["5 savol", "AI tahlil"],
              ["16 × 100", "O'quv mavzulari"],
              ["14 OTM", "Mahalliy va xorijiy"],
              ["1-ga-1", "Ustoz darslari"],
            ].map(([val, label]) => (
              <div key={label}>
                <div className="font-mono text-2xl font-semibold tabular-nums text-[#EDF0F7]">{val}</div>
                <div className="mt-1 text-sm text-[#8F9BB3]">{label}</div>
              </div>
            ))}
          </div>
        </section>

        <section id="imkoniyatlar" className="border-t border-[#232B3E] bg-[#0E121A] py-20">
          <div className="mx-auto max-w-[1200px] px-6">
            <div className="max-w-2xl">
              <p className="text-sm font-medium text-[#5B6CFA]">Asosiy bo&apos;limlar</p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Bir joyda barcha kerakli vosita</h2>
            </div>

            <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
              {[
                { icon: Compass, title: "AI yo'nalish testi", desc: "5 savol asosida 3 ta mos soha va universitetlarni tavsiya qiladi." },
                { icon: Layers, title: "100 mavzuli yo'l xaritasi", desc: "Dasturlash, fanlar va sertifikatlar bo'yicha aniq reja." },
                { icon: Users, title: "Ustozlar darslari", desc: "Sertifikati tekshirilgan ustozlardan jonli va 1-ga-1 darslar." },
                { icon: MessageSquare, title: "Muhokama va chat", desc: "Fan xonalarida savol bering va masalalarni birga yeching." },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.title} className="flex flex-col rounded-[16px] border border-[#232B3E] bg-[#121722] p-6">
                    <Icon className="h-5 w-5 text-[#5B6CFA]" />
                    <h3 className="mt-5 text-base font-semibold text-[#EDF0F7]">{item.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#98A4BC]">{item.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section id="roadmap" className="mx-auto max-w-[1200px] px-6 py-20">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div className="max-w-xl">
              <p className="text-sm font-medium text-[#10B981]">Yo&apos;l xaritalari</p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight">Har bir sohada 100 ta mavzu</h2>
            </div>
            <button
              type="button"
              onClick={() => navigate(isAuthenticated ? "/roadmap" : "/register")}
              className="w-fit text-sm font-semibold text-[#5B6CFA] transition-colors hover:text-[#7D8BFF]"
            >
              Hammasini ko&apos;rish →
            </button>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {ROADMAPS.slice(0, 6).map((track, idx) => (
              <div key={track.id} className="flex flex-col justify-between rounded-[16px] border border-[#232B3E] bg-[#121722] p-6 transition-colors hover:border-[#34405A]">
                <div>
                  <div className="flex items-center justify-between text-xs text-[#8F9BB3]">
                    <span>0{idx + 1}. {track.category}</span>
                    <span className="font-mono tabular-nums">100 mavzu · {track.totalHours} soat</span>
                  </div>
                  <h3 className="mt-3 text-lg font-semibold text-[#EDF0F7]">{track.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#98A4BC]">{track.subtitle}</p>
                </div>
                <div className="mt-5 border-t border-[#232B3E] pt-3 text-xs text-[#8F9BB3]">Maqsad: {track.targetOutcome}</div>
              </div>
            ))}
          </div>
        </section>

        <section id="universitetlar" className="border-t border-[#232B3E] bg-[#0E121A] py-20">
          <div className="mx-auto max-w-[1200px] px-6">
            <div className="max-w-xl">
              <p className="text-sm font-medium text-[#5B6CFA]">Universitetlar katalogi</p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight">O&apos;zbekiston va chet el top universitetlari</h2>
            </div>

            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {featuredUnis.map((u) => (
                <article key={u.id} className="flex flex-col overflow-hidden rounded-[16px] border border-[#232B3E] bg-[#121722]">
                  <CampusImage src={u.image} alt={u.name} fallbackLabel={u.name} className="h-40 w-full object-cover" />
                  <div className="flex flex-1 flex-col p-5">
                    <div className="text-xs text-[#8F9BB3]">
                      {u.country} · {u.internationalGrant ? "Grant mavjud" : "Kontrakt"}
                    </div>
                    <h3 className="mt-1.5 text-base font-semibold leading-snug text-[#EDF0F7]">{u.name}</h3>
                    <div className="mt-auto grid grid-cols-2 gap-2 pt-4 text-xs">
                      <div>
                        <span className="text-[#6B768E]">IELTS</span>
                        <div className="font-mono font-medium tabular-nums text-[#EDF0F7]">{u.ieltsRequirement}</div>
                      </div>
                      <div>
                        <span className="text-[#6B768E]">SAT</span>
                        <div className="font-mono font-medium tabular-nums text-[#EDF0F7]">{u.avgSat}</div>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="tariflar" className="mx-auto max-w-[1200px] px-6 py-20">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-[#10B981]">Tariflar</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight">O&apos;zingizga mos reja</h2>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              {
                audience: "Boshlovchilar uchun",
                name: "Bepul",
                price: "0 so'm",
                note: "Doimiy",
                features: ["AI 5-savolli yo'nalish testi", "16 ta 100 mavzuli yo'l xaritasi", "OTMlar mosligi (Yuqori maqsad / Mos / Ishonchli)", "Jonli xonalar va chat"],
                cta: "Boshlash",
                primary: false,
              },
              {
                audience: "Maqsadli tayyorlanuvchilar uchun",
                name: "Kengaytirilgan",
                price: "79 000 so'm",
                note: "Oyiga",
                features: ["Cheksiz AI tahlil va reja", "Darslarga 15% chegirma", "1-ga-1 ustoz konsultatsiyasi", "Hujjat bo'yicha yordam"],
                cta: "Tanlash",
                primary: true,
              },
              {
                audience: "O'qituvchilar uchun",
                name: "Ustozlar uchun",
                price: "10% komissiya",
                note: "Sotilgan darsdan",
                features: ["Onlayn guruh va 1-ga-1 darslar", "O'rinlar va jadval nazorati", "90% sof daromad ustozga", "O'quvchilar bilan chat"],
                cta: "Ustoz bo'lish",
                primary: false,
              },
            ].map((plan) => (
              <div key={plan.name} className={`flex flex-col rounded-[16px] border p-6 ${plan.primary ? "border-[#5B6CFA] bg-[#151B2B]" : "border-[#232B3E] bg-[#121722]"}`}>
                <div className="text-xs text-[#8F9BB3]">{plan.audience}</div>
                <h3 className="mt-2 text-xl font-bold text-[#EDF0F7]">{plan.name}</h3>
                <div className="mt-4 flex items-baseline gap-2">
                  <span className="font-mono text-2xl font-semibold tabular-nums text-[#EDF0F7]">{plan.price}</span>
                  <span className="text-xs text-[#8F9BB3]">{plan.note}</span>
                </div>
                <ul className="mt-6 flex flex-1 flex-col gap-3 text-sm text-[#B3BDD1]">
                  {plan.features.map((f) => (
                    <li key={f} className="border-b border-[#232B3E]/70 pb-2.5 last:border-b-0">{f}</li>
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={() => navigate(isAuthenticated ? "/overview" : "/register")}
                  className={`mt-6 w-full rounded-[10px] py-2.5 text-sm font-semibold transition-colors ${
                    plan.primary ? "bg-[#5B6CFA] text-white hover:bg-[#4A5BE8]" : "border border-[#2D374E] bg-[#181F2E] text-[#EDF0F7] hover:bg-[#222B3F]"
                  }`}
                >
                  {plan.cta}
                </button>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-[#232B3E] bg-[#0B0E14] py-10">
        <div className="mx-auto flex max-w-[1200px] flex-col items-center justify-between gap-4 px-6 text-sm text-[#8F9BB3] sm:flex-row">
          <div className="flex items-center gap-2.5">
            <BrandLogo size={24} />
            <span className="font-semibold text-[#EDF0F7]">Yo&apos;lchi</span>
          </div>
          <div>© {CURRENT_YEAR} Yo&apos;lchi. Barcha huquqlar himoyalangan.</div>
          <div className="flex items-center gap-6">
            <button type="button" onClick={() => navigate("/login")} className="hover:text-[#EDF0F7]">Kirish</button>
            <button type="button" onClick={() => navigate("/register")} className="hover:text-[#EDF0F7]">Ro&apos;yxatdan o&apos;tish</button>
          </div>
        </div>
      </footer>
    </div>
  );
}