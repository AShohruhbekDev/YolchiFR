import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { apiRequest } from "./lib/api";

const inputCls =
  "w-full rounded-[10px] border border-[#232B3E] bg-[#0B0E14] px-3.5 py-2.5 text-sm text-[#EDF0F7] placeholder-[#5F6B85] outline-none transition-colors focus:border-[#5B6CFA]";
const labelCls = "mb-1.5 block text-xs font-medium text-[#98A4BC]";

export default function LoginPage({ onSuccess }) {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const data = await apiRequest("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ username: username.trim(), password }),
      });
      onSuccess(data.token, data.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Kirishda xatolik yuz berdi.");
    } finally {
      setLoading(false);
    }
  };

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
        <div className="w-full max-w-[440px] rounded-[20px] border border-[#232B3E] bg-[#121722] p-7 sm:p-9">
          <h1 className="text-2xl font-bold tracking-tight">Hisobingizga kiring</h1>
          <p className="mt-1.5 text-sm text-[#8F9BB3]">Davom etish uchun ma&apos;lumotlaringizni kiriting.</p>

          <form onSubmit={handleLoginSubmit} className="mt-6 flex flex-col gap-4">
            <div>
              <label htmlFor="login-username" className={labelCls}>Login</label>
              <input
                id="login-username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Masalan: aziz2027"
                required
                className={inputCls}
              />
            </div>
            <div>
              <label htmlFor="login-password" className={labelCls}>Parol</label>
              <input
                id="login-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Kamida 6 belgi"
                required
                className={inputCls}
              />
            </div>

            {error && (
              <p className="rounded-[10px] border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="mt-1 rounded-[10px] bg-[#5B6CFA] py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#4A5BE8] disabled:opacity-60"
            >
              {loading ? "Kirilmoqda..." : "Kirish"}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-[#98A4BC]">
            Hisobingiz yo&apos;qmi?{" "}
            <button type="button" onClick={() => navigate("/register")} className="font-semibold text-[#5B6CFA] hover:underline">
              Ro&apos;yxatdan o&apos;ting
            </button>
          </p>
        </div>
      </main>
    </div>
  );
}