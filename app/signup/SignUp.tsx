"use client"
import { useState } from "react"
import { createClient } from "@/utils/lib/supabase/client"
import { useRouter } from "next/navigation"
import { useSettings } from "@/components/settings_provider";
import Image from "next/image";
import Link from "next/link";

export default function SignUpForm() {
  const { settings } = useSettings();
  const theme = settings.appearance.theme;

  const router = useRouter();
  const supabase = createClient();

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { username },
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    if (error) {
      setMessage(error.message);
    } else {
      setMessage('Check your email to confirm your account.');
      router.push("/login")
      router.refresh();
    }

    setLoading(false);
  };
  return (
    <main className="pt-10vh px-3.5 w-full portrait:max-w-[100vh] min-h-lvh flex items-center justify-center gap-0.5 overflow-x-hidden">
      <div className="mx-auto pt-[4vh] px-4 w-full max-w-[30%] portrait:max-w-[100vh] h-lvh portrait:h-fit flex flex-col items-center justify-between gap-6">
        <Link
          href="/"
          className="mr-auto h-[10vh] max-w-20vw aspect-square flex"
        >
          <Image
            className={`${theme === "dark" ? "invert brightness-0" : ""}w-full h-full aspect-square object-contain`}
            src="/prsvlogocut.png"
            loading="eager"
            alt="prsv logo"
            width={500}
            height={500}
            priority
          />
        </Link>
        <form onSubmit={handleSubmit}
         className="my-auto w-full flex flex-col gap-3 text-base font-medium">
          <h1 className="w-full text-4xl font-semibold tracking-tight text-(--foreground)">
            Create New Account
          </h1>
          <div className="w-full flex flex-col text-base font-medium">
            <label
              className="py-2 w-full text-lg font-bold text-(--foreground)"
            >
              Username
            </label>
            <input 
              type="username" name="username" id="username" value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="p-2 w-full text-lg text-(--foreground-2) border border-solid border-black rounded-lg"
              placeholder="Write your username"
              required
            />
          </div>
          <div className="w-full flex flex-col text-base font-medium">
            <label
              className="py-2 w-full text-lg font-bold text-(--foreground-2)"
            >
              Email
            </label>
            <input 
              type="email" name="email" id="email" value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="p-2 w-full text-lg text-(--foreground-2) border border-solid border-black rounded-lg"
              placeholder="Use valid email to send confirmation"
              required
            />
          </div>
          <div className="w-full flex flex-col text-base font-medium">
            <label
              className="py-2 w-full text-lg font-bold text-(--foreground-2)"
            >
              Password
            </label>
            <input 
              type="password" name="password" id="password" value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="p-2 w-full text-lg text-(--foreground-2) border border-solid border-black rounded-lg"
              placeholder="Enter New..."
              required
            />
          </div>
          <div className="w-full flex justify-between text-base font-medium">
            <a
              className="py-2 text-(--muted) underline decoration-(--muted) transition-colors hover:text-(--accent) hover:decoration-(--accent)"
              href="/login">
              Already Have Account?
            </a>
            <button
              className="px-6 py-2 text-center text-(--foreground-2) font-bold border border-solid border-black rounded-lg transition-colors hover:text-(--foreground) hover:bg-(--background-2)"
              type="submit" disabled={loading}>
                {loading ? 'Creating account...' : 'Sign up'}
            </button>
          </div>
          {message && <p className="p-2 w-full text-lg hover:text-(--accent) font-semibold">{message}</p>}
        </form>
      </div>
      <div className="my-auto px-4 w-full max-w-[65%] portrait:max-w-[100vh] h-[95vh] portrait:h-fit flex items-center justify-between gap-6 bg-cyan-200 border border-solid rounded-2xl">
        <Image
          className="w-full h-full object-cover"
          src="/prsvlogo.png"
          alt="prsv logo"
          width={1000}
          height={1000}
          priority
        />
      </div>
    </main>
  );
}