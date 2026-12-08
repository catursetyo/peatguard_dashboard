"use client";
/* eslint-disable @next/next/no-img-element -- static vector SVG logomark */

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import {
  DesktopPaperScene,
  MobilePaperBanner,
  RangkongPerchMascot,
} from "@/components/LoginScene";

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorTick, setErrorTick] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Gagal masuk. Periksa kembali kredensial Anda.");
        setErrorTick((n) => n + 1);
        setSubmitting(false);
        return;
      }

      router.replace("/");
      router.refresh();
    } catch {
      setError("Tidak dapat terhubung ke server autentikasi.");
      setErrorTick((n) => n + 1);
      setSubmitting(false);
    }
  }

  return (
    <main className="paper-grain relative flex min-h-screen w-full flex-col overflow-x-clip bg-[#FBF2E1] text-[#0B354E] lg:flex-row lg:overflow-hidden">
      {/* Desktop full-bleed layered paper-cut diorama + curved right cream sheet */}
      <DesktopPaperScene />

      {/* Mobile & tablet compact paper-cut peatland banner */}
      <MobilePaperBanner />

      {/* Interactive Login Column (aligned to Figma right cream sheet on desktop) */}
      <div className="relative z-10 flex flex-1 flex-col justify-between px-6 pb-0 pt-5 sm:px-10 lg:ml-[58%] lg:w-[42%] lg:justify-center lg:px-8 lg:pb-44 lg:pt-8 xl:ml-[61%] xl:w-[39%] xl:px-10 xl:pb-52">
        <section className="mx-auto w-full max-w-[424px]">
          {/* Brand Header (Logomark + PEATGUARD wordmark) */}
          <div className="anim-enter mb-6 lg:mb-7">
            <div className="flex items-center gap-3.5">
              <img
                src="/images/login/logomark.svg"
                alt="Logo PEATGUARD"
                width={39}
                height={52}
                className="h-[52px] w-[39px] shrink-0 drop-shadow-[0_4px_6px_rgba(74,24,12,0.18)]"
              />
              <h1 className="text-[32px] font-extrabold leading-none tracking-tight text-[#0B354E] sm:text-[34px]">
                PEAT<span className="text-[#DE3522]">GUARD</span>
              </h1>
            </div>
            <p className="mt-3 text-[13.5px] leading-snug text-[#556B7A] sm:text-[14px]">
              Masuk untuk memantau kondisi lahan gambut secara real-time.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="anim-enter-delay-1">
              <label
                htmlFor="username"
                className="mb-2 block text-[13px] font-bold text-[#0B354E]"
              >
                Username Operator
              </label>
              <input
                id="username"
                name="username"
                type="text"
                autoComplete="username"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="operator"
                className="h-[52px] w-full rounded-[12px] border border-[#D7BC93] bg-[#EFE0C4] px-[18px] text-[15px] font-medium text-[#0B354E] shadow-[inset_0_2px_4px_rgba(107,76,44,0.18)] transition placeholder:text-[#556B7A]/60 focus:border-[#1B6B93] focus:bg-[#F5E8CE] focus:outline-none focus:ring-2 focus:ring-[#3895BA]/35"
              />
            </div>

            <div className="anim-enter-delay-2">
              <label
                htmlFor="password"
                className="mb-2 block text-[13px] font-bold text-[#0B354E]"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="h-[52px] w-full rounded-[12px] border border-[#D7BC93] bg-[#EFE0C4] pl-[18px] pr-12 text-[15px] font-medium text-[#0B354E] shadow-[inset_0_2px_4px_rgba(107,76,44,0.18)] transition placeholder:text-[#556B7A]/60 focus:border-[#1B6B93] focus:bg-[#F5E8CE] focus:outline-none focus:ring-2 focus:ring-[#3895BA]/35"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword ? "Sembunyikan password" : "Tampilkan password"
                  }
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[#5E7382] transition hover:text-[#0B354E] focus:outline-none focus:ring-2 focus:ring-[#3895BA]/40"
                >
                  {showPassword ? (
                    <EyeOff className="h-[18px] w-[18px]" />
                  ) : (
                    <Eye className="h-[18px] w-[18px]" />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <div
                key={errorTick}
                role="alert"
                className="anim-shake rounded-xl border-l-4 border-[#B82019] bg-[#DE3522]/12 px-4 py-3 text-sm font-semibold text-[#B82019]"
              >
                {error}
              </div>
            )}

            <div className="anim-enter-delay-3 pt-1">
              <button
                type="submit"
                disabled={submitting}
                className="paper-btn h-[54px] w-full rounded-[13px] border-b-[5px] border-[#07273B] bg-gradient-to-b from-[#176188] to-[#104F73] px-4 text-[15.5px] font-bold tracking-[0.2px] text-[#FDF6E9] shadow-[0_6px_14px_rgba(7,39,59,0.22),inset_0_1px_0_rgba(126,196,220,0.55)] hover:brightness-105 focus:outline-none focus:ring-2 focus:ring-[#FFB33B] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? "Memverifikasi..." : "Masuk ke Dashboard"}
              </button>
            </div>
          </form>
        </section>

        {/* Mobile/tablet centered perched mascot anchored cleanly to bottom edge */}
        <div className="anim-enter-delay-3 pointer-events-none mx-auto mt-auto flex w-full max-w-[424px] justify-center overflow-hidden pt-4 lg:hidden">
          <RangkongPerchMascot className="w-[94%] max-w-[350px] translate-x-[2%] sm:max-w-[375px] md:max-w-[400px]" />
        </div>
      </div>

      {/* Desktop bottom-right perched Rangkong Badak mascot matching Figma 1:275 + 1:266 */}
      <div className="anim-enter-delay-3 pointer-events-none absolute -bottom-2.5 right-[4.5%] z-10 hidden lg:block">
        <RangkongPerchMascot className="w-[clamp(270px,31.5vw,455px)]" />
      </div>
    </main>
  );
}
