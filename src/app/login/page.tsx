"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { PaperCutBackdrop } from "@/components/PaperDiorama";

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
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
        setSubmitting(false);
        return;
      }

      router.replace("/");
      router.refresh();
    } catch {
      setError("Tidak dapat terhubung ke server autentikasi.");
      setSubmitting(false);
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-ocean-deep px-4 py-12">
      <PaperCutBackdrop />

      <section className="paper-sheet relative z-10 w-full max-w-md overflow-hidden rounded-3xl">
        <div className="h-2.5 w-full bg-vermilion" />

        <div className="p-8 sm:p-9">
          <div className="mb-7">
            <h1 className="text-3xl font-extrabold tracking-tight text-ink">
              PEATGUARD
            </h1>
            <p className="mt-1.5 text-sm text-ink-muted">
              Pemantauan Dini Kebakaran Lahan Gambut · Kelompok 6 ITS
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label
                htmlFor="username"
                className="mb-1.5 block text-xs font-semibold tracking-wide text-ink"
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
                className="paper-well w-full rounded-xl px-4 py-3 text-sm text-ink placeholder:text-ink-muted/60 focus:border-cerulean focus:outline-none focus:ring-2 focus:ring-sky-cut/35"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-1.5 block text-xs font-semibold tracking-wide text-ink"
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
                  className="paper-well w-full rounded-xl py-3 pl-4 pr-11 text-sm text-ink placeholder:text-ink-muted/60 focus:border-cerulean focus:outline-none focus:ring-2 focus:ring-sky-cut/35"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword ? "Sembunyikan password" : "Tampilkan password"
                  }
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-ink-muted hover:text-ink focus:outline-none focus:ring-2 focus:ring-sky-cut/40"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl border-l-4 border-crimson bg-vermilion/12 px-4 py-3 text-sm font-medium text-crimson"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="paper-btn mt-1 w-full rounded-xl border-b-4 border-ocean-deep bg-ocean px-4 py-3 text-sm font-bold text-cream shadow-md hover:bg-cerulean focus:outline-none focus:ring-2 focus:ring-marigold disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? "Memverifikasi..." : "Masuk ke Dashboard"}
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}
