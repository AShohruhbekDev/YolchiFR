import { useCallback, useEffect, useState } from "react";
import {
  Building2,
  Compass,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Map,
  Menu,
  MessageSquare,
  MessagesSquare,
  UserCircle,
  X,
} from "lucide-react";
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { apiRequest } from "./lib/api";
import LandingPage from "./LandingPage.jsx";
import LoginPage from "./LoginPage.jsx";
import RegisterPage from "./RegisterPage.jsx";
import OverviewPage from "./OverviewPage.jsx";
import AiPage from "./AiPage.jsx";
import RoadmapPage from "./RoadmapPage.jsx";
import UniversitiesPage from "./UniversitiesPage.jsx";
import LessonsPage from "./LessonsPage.jsx";
import DiscussionsPage from "./DiscussionsPage.jsx";
import MessagesPage from "./MessagesPage.jsx";
import ProfilePage from "./ProfilePage.jsx";
import AdminPage from "./AdminPage.jsx";
import { SEED_FIELDS, SEED_UNIVERSITIES } from "./data/seedUniversities.js";

const NAV_ITEMS = [
  { id: "overview", path: "/overview", label: "Umumiy", icon: LayoutDashboard },
  { id: "ai", path: "/ai", label: "AI yo'nalish", icon: Compass },
  { id: "roadmap", path: "/roadmap", label: "Yo'l xaritasi", icon: Map },
  { id: "universities", path: "/universities", label: "Universitetlar", icon: Building2 },
  { id: "lessons", path: "/lessons", label: "Ustozlar va darslar", icon: GraduationCap },
  { id: "community", path: "/community", label: "Muhokama", icon: MessagesSquare },
  { id: "messages", path: "/messages", label: "Xabarlar", icon: MessageSquare },
  { id: "profile", path: "/profile", label: "Profil", icon: UserCircle },
];

const PATH_TITLES = {
  "/overview": "Umumiy",
  "/ai": "AI yo'nalish",
  "/roadmap": "Yo'l xaritasi",
  "/universities": "Universitetlar",
  "/lessons": "Ustozlar va darslar",
  "/community": "Muhokama",
  "/messages": "Xabarlar",
  "/profile": "Profil",
};

function readStorage(key) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key, value) {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    return false;
  }
  return true;
}

function normalizeRecommendation(value, answers = []) {
  if (!value || typeof value !== "object" || Object.keys(value).length === 0) return null;
  const careers = Array.isArray(value.fields)
    ? value.fields
    : Array.isArray(value.topCareers)
    ? value.topCareers
    : Array.isArray(value.recommendations)
    ? value.recommendations
    : [];
  if (careers.length === 0 && Array.isArray(value.topFields)) return null;
  const universities = Array.isArray(value.universities)
    ? value.universities
    : [
        ...(Array.isArray(value.recommendedUzUniversities)
          ? value.recommendedUzUniversities.map((university) => ({
              ...university,
              region: "uzbekistan",
              country: university.country || "O'zbekiston",
              fitReason: university.fitReason || university.grantOutlook || "",
            }))
          : []),
        ...(Array.isArray(value.recommendedInternationalUniversities)
          ? value.recommendedInternationalUniversities.map((university) => ({
              ...university,
              region: "global",
              country: university.country || "Xorij",
              fitReason: university.fitReason || university.grantOutlook || "",
            }))
          : []),
      ];

  return {
    ...value,
    summary: value.summary || value.overallSummary || "",
    answers: value.answers || answers,
    fields: careers.map((career) => ({
      ...career,
      slug: career.slug || career.roadmapTrackId || career.track || career.name,
      name: career.name || career.track || "Tavsiya etilgan yo'nalish",
      matchPercent: Number(career.matchPercent ?? career.matchPercentage) || 0,
      reason: career.reason || career.reasoning || "",
      roadmapId: career.roadmapId || career.roadmapTrackId || "",
      skills: Array.isArray(career.skills) ? career.skills : [],
      careerPaths: Array.isArray(career.careerPaths)
        ? career.careerPaths
        : Array.isArray(career.skills)
        ? career.skills
        : [],
      recommendedExams: Array.isArray(career.recommendedExams) ? career.recommendedExams : [],
    })),
    universities: universities.map((university) => ({
      ...university,
      slug: university.slug || university.id || university.name,
      fitReason: university.fitReason || university.grantOutlook || "",
    })),
    actionPlan: Array.isArray(value.actionPlan) ? value.actionPlan : [],
  };
}

function normalizeUser(value) {
  if (!value || typeof value !== "object") return null;
  const fullName = String(value.fullName || `${value.firstName || ""} ${value.lastName || ""}`).trim();
  const nameParts = fullName.split(/\s+/);
  const profile = value.profile && typeof value.profile === "object" ? value.profile : {};
  const answers = Array.isArray(value.aiAnswers) ? value.aiAnswers : [];
  const recommendation = normalizeRecommendation(
    value.aiRecommendation || value.latestAiRecommendation,
    answers
  );
  return {
    ...value,
    firstName: value.firstName || nameParts[0] || "",
    lastName: value.lastName || nameParts.slice(1).join(" "),
    username: value.username || "",
    email: value.email || "",
    role: value.role || "student",
    plan: value.plan || "free",
    profile: {
      phone: profile.phone || "",
      country: profile.country || "O'zbekiston",
      city: value.city ?? profile.city ?? "",
      school: value.school ?? profile.school ?? "",
      grade: value.grade ?? profile.grade ?? "",
      interestField: Array.isArray(value.interests)
        ? value.interests.join(", ")
        : profile.interestField || "",
      specialization: value.teacherVerification?.subject || profile.specialization || "",
      bio: value.bio ?? profile.bio ?? "",
      headline: value.headline ?? profile.headline ?? "",
      gpa: value.gpa ?? profile.gpa ?? "",
      budgetUsd: value.budgetUsd ?? profile.budgetUsd ?? "",
    },
    certificates: Array.isArray(value.certificates)
      ? value.certificates.map((certificate) => {
          const signature = `${certificate.title || ""} ${certificate.issuer || ""}`.toLowerCase();
          const kind =
            certificate.kind ||
            (signature.includes("ielts")
              ? "IELTS"
              : signature.includes("sat")
              ? "SAT"
              : signature.includes("toefl")
              ? "TOEFL"
              : signature.includes("milliy")
              ? "MILLIY"
              : "OTHER");
          return { ...certificate, kind, title: certificate.title || "", score: certificate.score || "" };
        })
      : [],
    roadmapProgress:
      value.roadmapProgress && typeof value.roadmapProgress === "object" ? value.roadmapProgress : {},
    savedUniversitySlugs: Array.isArray(value.savedUniversitySlugs)
      ? value.savedUniversitySlugs
      : Array.isArray(value.savedUniversities)
      ? value.savedUniversities
      : [],
    aiAnswers: answers,
    teacherVerification: value.teacherVerification
      ? {
          ...value.teacherVerification,
          specialization: value.teacherVerification.specialization || value.teacherVerification.subject || "",
          certificateTitle: value.teacherVerification.certificateTitle || value.teacherVerification.certificateName || "",
          certificateKind: value.teacherVerification.certificateKind || value.teacherVerification.certificateIssuer || "",
          credentialUrl: value.teacherVerification.credentialUrl || value.teacherVerification.fileUrl || "",
          notes: value.teacherVerification.notes || value.teacherVerification.note || "",
        }
      : null,
    aiRecommendation: recommendation,
  };
}

function asList(value, key) {
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.results)) return value.results;
  if (key && Array.isArray(value?.[key])) return value[key];
  return [];
}

function BrandLogo({ size = 28 }) {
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

function DashboardShell({ user, unreadMessages, syncError, onLogout, children }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const fullName = `${user.firstName || ""} ${user.lastName || ""}`.trim() || user.username;
  const roleLabel =
    user.role === "teacher" && user.teacherVerification?.status === "approved"
      ? "Tasdiqlangan ustoz"
      : user.role === "admin"
      ? "Admin"
      : user.teacherVerification?.status === "pending"
      ? "Tekshiruvda"
      : "O'quvchi";

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#0E121A] text-[#EDF0F7]">
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-[#232B3E] px-5">
        <button
          type="button"
          onClick={() => navigate("/")}
          className="flex items-center gap-2.5 text-base font-bold tracking-tight whitespace-nowrap"
        >
          <BrandLogo size={28} />
          <span>Yo&apos;lchi</span>
        </button>
        <button
          type="button"
          aria-label="Menyuni yopish"
          onClick={() => setMobileMenuOpen(false)}
          className="rounded-[8px] p-1.5 text-[#8F9BB3] hover:bg-[#181F2E] hover:text-white lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Boshqaruv paneli navigatsiyasi">
        <div className="flex flex-col gap-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  navigate(item.path);
                  setMobileMenuOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-[10px] px-3 py-2.5 text-left text-sm font-medium whitespace-nowrap transition-colors ${
                  isActive
                    ? "bg-[#5B6CFA]/15 text-[#EDF0F7]"
                    : "text-[#98A4BC] hover:bg-[#181F2E] hover:text-[#EDF0F7]"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className={`h-4 w-4 shrink-0 ${isActive ? "text-[#5B6CFA]" : ""}`} />
                  <span>{item.label}</span>
                </span>
                {item.id === "messages" && unreadMessages > 0 && (
                  <span className="font-mono text-xs font-semibold tabular-nums text-[#10B981]">
                    {unreadMessages}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      <div className="shrink-0 border-t border-[#232B3E] p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold text-[#EDF0F7]">{fullName}</div>
            <div className="text-xs text-[#8F9BB3]">
              {roleLabel} · {user.plan === "pro" ? "Kengaytirilgan" : "Bepul"}
            </div>
          </div>
          <button
            type="button"
            onClick={onLogout}
            aria-label="Hisobdan chiqish"
            title="Chiqish"
            className="shrink-0 rounded-[8px] p-2 text-[#8F9BB3] transition-colors hover:bg-rose-500/15 hover:text-rose-300"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#0B0E14] text-[#EDF0F7]">
      <aside className="hidden w-[256px] shrink-0 border-r border-[#232B3E] lg:sticky lg:top-0 lg:block lg:h-screen">
        {sidebarContent}
      </aside>

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full w-[264px] border-r border-[#232B3E]">
            {sidebarContent}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-[#232B3E] bg-[#0B0E14]/90 px-4 backdrop-blur-md sm:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Menyuni ochish"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-[8px] border border-[#232B3E] p-2 text-[#C2CBE0] hover:bg-[#181F2E] lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="text-sm font-medium text-[#8F9BB3]">
              Boshqaruv / <span className="text-[#EDF0F7]">{PATH_TITLES[location.pathname] || "Umumiy"}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs text-[#8F9BB3]">
            <span className="hidden sm:inline">
              {user.role === "teacher" && user.teacherVerification?.status === "approved"
                ? "Tasdiqlangan ustoz"
                : user.teacherVerification?.status === "pending"
                ? "O'quvchi (ustozlik tekshiruvida)"
                : "O'quvchi"}{" "}
              · {user.plan === "pro" ? "Kengaytirilgan" : "Bepul"}
            </span>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1160px] flex-1 px-4 py-6 sm:px-8 sm:py-8">
          {syncError && (
            <p className="mb-5 rounded-[10px] border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200" role="status">
              {syncError}
            </p>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}

function AppRoutes() {
  const navigate = useNavigate();

  const [token, setToken] = useState(() => readStorage("yolchi_token"));
  const [adminToken, setAdminToken] = useState(() => readStorage("yolchi_admin_token"));
  const [user, setUser] = useState(() => {
    try {
      const raw = readStorage("yolchi_user");
      return raw ? normalizeUser(JSON.parse(raw)) : null;
    } catch {
      return null;
    }
  });

  const [universities, setUniversities] = useState(SEED_UNIVERSITIES);
  const [fields, setFields] = useState(SEED_FIELDS);
  const [lessons, setLessons] = useState([]);
  const [messages, setMessages] = useState([]);
  const [catalogError, setCatalogError] = useState("");
  const [messagesError, setMessagesError] = useState("");
  const [profileError, setProfileError] = useState("");
  const [activeRoomId, setActiveRoomId] = useState("dasturlash");
  const [roomMessages, setRoomMessages] = useState([]);
  const [roadmapTrackHint, setRoadmapTrackHint] = useState(undefined);
  const [lessonFilterHint, setLessonFilterHint] = useState(undefined);
  const [chatPeerHint, setChatPeerHint] = useState(null);

  const updateUser = useCallback((updater) => {
    setUser((prev) => {
      const next = normalizeUser(typeof updater === "function" ? updater(prev) : updater);
      writeStorage("yolchi_user", next ? JSON.stringify(next) : null);
      return next;
    });
  }, []);

  const updateAdminToken = useCallback((nextTok) => {
    setAdminToken(nextTok);
    writeStorage("yolchi_admin_token", nextTok);
  }, []);

  const fetchCatalog = useCallback(async (activeToken = token) => {
    try {
      const [unis, flds] = await Promise.all([
        apiRequest("/api/universities"),
        apiRequest("/api/fields"),
      ]);
      const lessonsResponse = activeToken ? await apiRequest("/api/lessons", {}, activeToken) : { lessons: [] };
      const universityList = asList(unis, "universities");
      const fieldList = asList(flds, "fields");
      setUniversities(universityList.length > 0 ? universityList : SEED_UNIVERSITIES);
      setFields(fieldList.length > 0 ? fieldList : SEED_FIELDS);
      setLessons(
        asList(lessonsResponse, "lessons").map((lesson) => ({
          ...lesson,
          enrolledUserIds: Array.isArray(lesson.enrolledUserIds) ? lesson.enrolledUserIds : [],
          ratings: Array.isArray(lesson.ratings) ? lesson.ratings : [],
        }))
      );
      setCatalogError("");
    } catch (error) {
      setCatalogError(error instanceof Error ? error.message : "Katalog ma'lumotlari yangilanmadi.");
    }
  }, [token]);

  const fetchMessages = useCallback(async (activeToken) => {
    try {
      const data = await apiRequest("/api/messages", {}, activeToken);
      setMessages(
        asList(data, "messages").map((message) => ({
          ...message,
          recipientId: message.recipientId ?? message.receiverId,
        }))
      );
      setMessagesError("");
    } catch (error) {
      setMessagesError(error instanceof Error ? error.message : "Xabarlar yangilanmadi.");
    }
  }, []);

  useEffect(() => {
    fetchCatalog();
  }, [fetchCatalog]);

  useEffect(() => {
    if (!token) return;
    apiRequest("/api/auth/profile", {}, token)
      .then((res) => {
        if (res?.user) updateUser(res.user);
      })
      .catch((error) => {
        if (error?.status === 401 || error?.status === 403) {
          writeStorage("yolchi_token", null);
          writeStorage("yolchi_user", null);
          setToken(null);
          setUser(null);
          setMessages([]);
          setRoomMessages([]);
          setProfileError("");
          return;
        }
        setProfileError(error instanceof Error ? error.message : "Profil ma'lumotlari yuklanmadi.");
      });
    fetchMessages(token);
  }, [token, fetchMessages, updateUser]);

  useEffect(() => {
    if (!token) return;
    const timer = window.setInterval(() => {
      fetchCatalog();
      fetchMessages(token);
    }, 8000);
    return () => window.clearInterval(timer);
  }, [token, fetchCatalog, fetchMessages]);

  const handleAuthSuccess = (newToken, authUser) => {
    writeStorage("yolchi_token", newToken);
    setToken(newToken);
    updateUser(authUser);
    setProfileError("");
    fetchCatalog(newToken);
    navigate("/overview");
  };

  const handleLogout = async () => {
    if (token) {
      apiRequest("/api/auth/logout", { method: "POST" }, token).catch((error) => {
        console.error("Chiqish so'rovi serverda bajarilmadi.", error);
      });
    }
    writeStorage("yolchi_token", null);
    writeStorage("yolchi_user", null);
    setToken(null);
    setUser(null);
    setMessages([]);
    setRoomMessages([]);
    setMessagesError("");
    setProfileError("");
    navigate("/");
  };

  const handleTogglePro = async () => {
    if (!token || !user) return;
    const nextPlan = user.plan === "pro" ? "free" : "pro";
    const data = await apiRequest(
      "/api/auth/upgrade-plan",
      {
        method: "POST",
        body: JSON.stringify({ plan: nextPlan }),
      },
      token
    );
    updateUser(data.user);
  };

  const handleNavigate = (next, trackId) => {
    if (next === "roadmap" && trackId) setRoadmapTrackHint(trackId);
    if (next === "lessons" && trackId) setLessonFilterHint(trackId);
    else if (next === "lessons") setLessonFilterHint(undefined);
    navigate(`/${next}`);
  };

  const handleMessageUser = (peerId) => {
    setChatPeerHint(peerId);
    navigate("/messages");
  };

  const unreadMessages = user ? messages.filter((m) => m.recipientId === user.id && !m.read).length : 0;
  const syncError = [catalogError, messagesError, profileError].filter(Boolean).join(" ");

  const requireAuth = (element) => {
    if (!token || !user) {
      return <Navigate to="/login" replace />;
    }
    return (
      <DashboardShell user={user} unreadMessages={unreadMessages} syncError={syncError} onLogout={handleLogout}>
        {element}
      </DashboardShell>
    );
  };

  return (
    <Routes>
      <Route path="/" element={<LandingPage isAuthenticated={Boolean(token && user)} />} />
      <Route
        path="/login"
        element={
          token && user ? (
            <Navigate to="/overview" replace />
          ) : (
            <LoginPage onSuccess={handleAuthSuccess} />
          )
        }
      />
      <Route
        path="/register"
        element={
          token && user ? (
            <Navigate to="/overview" replace />
          ) : (
            <RegisterPage onSuccess={handleAuthSuccess} />
          )
        }
      />
      <Route
        path="/overview"
        element={requireAuth(
          <OverviewPage
            user={user}
            lessons={lessons}
            unreadMessages={unreadMessages}
            onNavigate={handleNavigate}
            onTogglePro={handleTogglePro}
          />
        )}
      />
      <Route
        path="/ai"
        element={requireAuth(
          <AiPage
            token={token}
            user={user}
            onUserUpdated={updateUser}
            onOpenRoadmap={(trackId) => handleNavigate("roadmap", trackId)}
            onOpenUniversities={() => navigate("/universities")}
          />
        )}
      />
      <Route
        path="/roadmap"
        element={requireAuth(
          <RoadmapPage
            key={roadmapTrackHint || "default"}
            token={token}
            user={user}
            initialTrackId={roadmapTrackHint}
            onProgressUpdated={(roadmapProgress) =>
              updateUser((prev) => (prev ? { ...prev, roadmapProgress } : prev))
            }
            onFindTeacher={(trackId) => handleNavigate("lessons", trackId)}
          />
        )}
      />
      <Route
        path="/universities"
        element={requireAuth(
          <UniversitiesPage
            token={token}
            user={user}
            universities={universities}
            fields={fields}
            onSavedChanged={(savedUniversitySlugs) =>
              updateUser((prev) => (prev ? { ...prev, savedUniversitySlugs } : prev))
            }
          />
        )}
      />
      <Route
        path="/lessons"
        element={requireAuth(
          <LessonsPage
            key={lessonFilterHint || "all"}
            token={token}
            user={user}
            lessons={lessons}
            initialRoadmapFilter={lessonFilterHint}
            onLessonsChanged={setLessons}
            onMessageUser={handleMessageUser}
            onOpenProfile={() => navigate("/profile")}
          />
        )}
      />
      <Route
        path="/community"
        element={requireAuth(
          <DiscussionsPage
            token={token}
            user={user}
            onMessageUser={handleMessageUser}
            activeRoomId={activeRoomId}
            onSelectRoom={setActiveRoomId}
            roomMessages={roomMessages}
            onRoomMessagesChange={setRoomMessages}
          />
        )}
      />
      <Route
        path="/messages"
        element={requireAuth(
          <MessagesPage
            token={token}
            user={user}
            initialPeerId={chatPeerHint}
            messages={messages}
            onMessagesChanged={setMessages}
          />
        )}
      />
      <Route
        path="/profile"
        element={requireAuth(
          <ProfilePage
            token={token}
            user={user}
            universities={universities}
            lessons={lessons}
            onUserUpdated={updateUser}
          />
        )}
      />
      <Route
        path="/admin"
        element={
          <AdminPage
            adminToken={adminToken}
            onAdminTokenChange={updateAdminToken}
            onCatalogChanged={fetchCatalog}
          />
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}