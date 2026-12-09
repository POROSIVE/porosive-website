"use client";
import { useMemo, useState } from "react";
import { createClient } from "@/utils/lib/supabase/client";
import { useSettings } from "@/components/settings_provider";
import Image from "next/image";
import Link from "next/link";

type Props = { userEmail: string };
export default function ResetPassUI({userEmail}: Props) {
  const { settings } = useSettings();
  const theme = settings.appearance.theme;
  const supabase = useMemo(() => createClient(), []);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{type: "ok" | "err"; text: string} | null>(null);
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null);
    if (newPassword.length < 8) {
      setNotice({ type: "err", text: "New password must be at least 8 characters." });
      return;
    }
    if (newPassword !== confirmPassword) {
      setNotice({ type: "err", text: "New and confirm password did not match." });
      return;
    }
    if (newPassword === currentPassword) {
      setNotice({ type: "err", text: "New password must be different that the current ones." });
      return;
    }
    setSaving(true);
    if (userEmail) {
      const {error: verify_error} = await supabase.auth.signInWithPassword({
        email: userEmail,
        password: currentPassword,
      });
      if (verify_error) {
      setNotice({ type: "err", text: "Incorrect current password." });
      setSaving(false);
      return;
      }
    }
    const {error} = await supabase.auth.updateUser({password: newPassword});
    if (error) {
      setNotice({ type: "err", text: error.message });
    } else {
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setNotice({ type: "ok", text: "Password Updated!" });
    }
    setSaving(false);
  }
  return (
    <main className="py-2 w-full portrait:max-w-[100vh] h-screen flex flex-col items-center gap-1 overflow-hidden">
      <div className="px-6 py-4 w-[75%] portrait:w-full flex flex-wrap items-end justify-between gap-4 bg-(--surface-card) border border-solid border-(--borders) rounded-xl z-10">
        <div className="flex flex-col gap-1">
          <h1 className="text-lg sm:text-xl font-semibold tracking-tight text-(--foreground)">
            Resetting as
          </h1>
          <p className="text-sm text-(--foreground-2)">
            {userEmail || "your account"}.
          </p>
        </div>
        <Link
          href="/settings"
          className="px-5 h-10 flex items-center justify-center text-xs font-semibold text-(--foreground-2) bg-(--background) border border-solid border-(--borders-soft) rounded-full hover:invert"
        >
          Back to Settings
        </Link>
      </div>
      {notice && (
        <div className={`w-[75%] portrait:w-full px-5 py-3 rounded-xl border text-xs font-medium ${notice.type === "err" ? "border-(--danger) bg-(--danger-soft) text-(--danger)" : "border-(--success) bg-(--success-soft) text-(--success)"}`}>
          {notice.text}
        </div>
      )}
      <section className="p-2 w-[75%] portrait:w-full h-full flex portrait:flex-col items-center justify-center gap-2 overflow-x-hidden bg-(--surface-card) border border-solid border-(--borders) rounded-xl">
        <form onSubmit={handleSubmit} className="my-auto px-5 w-full flex flex-col gap-3 text-base font-medium z-10">
          <h2 className="w-full text-4xl font-semibold tracking-tight text-(--foreground)">
            Reset Password
          </h2>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="current-password" className="text-xs font-medium text-(--foreground-2)">
              Current Password
            </label>
            <input
              id="current-password"
              type="password"
              required
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Enter current password"
              className="h-10 px-3.5 rounded-lg bg-(--background) border border-(--borders-soft) text-sm text-(--foreground) focus:outline-none focus:border-(--accent-strong)"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="current-password" className="text-xs font-medium text-(--foreground-2)">
              New Password
            </label>
            <input
              id="new-password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              className="h-10 px-3.5 rounded-lg bg-(--background) border border-(--borders-soft) text-sm text-(--foreground) focus:outline-none focus:border-(--accent-strong)"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="confirm-password" className="text-xs font-medium text-(--foreground-2)">
              Confirm New Password
            </label>
            <input
              id="confirm-password"
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Input the same new password"
              className="h-10 px-3.5 rounded-lg bg-(--background) border border-(--borders-soft) text-sm text-(--foreground) focus:outline-none focus:border-(--accent-strong)"
            />
          </div>
          <div className="pt-1 flex items-center gap-3">
            <button
              type="submit"
              disabled={saving}
              className="relative px-6 h-10 rounded-full text-xs font-semibold text-(--foreground) bg-(--background) border border-solid border-(--borders) overflow-hidden hover:invert cursor-pointer disabled:opacity-50"
            >
              {saving ? "Updating..." : "Save New Password"}
            </button>
          </div>
        </form>
        <div className="portrait:absolute portrait:inset-0 my-auto px-4 w-full h-full flex items-center justify-between gap-6 bg-cyan-200 border border-solid rounded-2xl portrait:rounded-none z-0">
          <Image
            className="w-full h-full object-cover"
            src="/prsvlogo.png"
            alt="prsv logo"
            width={1000}
            height={1000}
            priority
          />
        </div>
      </section>
    </main>
  );
}