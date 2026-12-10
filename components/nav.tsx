"use client";
import Image from "next/image";
import { User } from '@supabase/supabase-js'
import { useSettings } from "@/components/settings_provider";
import Link from "next/link";

export default function Header({ user }: { user: User | null }) {
  const { settings } = useSettings();
  const theme = settings.appearance.theme;
  return (
    <header className="fixed w-full flex backdrop-filter-[blur(20)] bg-(--nav) z-50">
        <div className="mx-auto px-5 w-[75%] hidden md:flex items-center justify-between gap-1 z-52">
            <Link
                href="/"
                className="w-25"
            >
                <Image
                    className={`${theme === "dark" ? "invert brightness-0" : ""} relative w-25 object-contain`}
                    src="/prsvlogocut.png"
                    loading="eager"
                    alt="prsv logo"
                    width={120}
                    height={60}
                    priority
                />
            </Link>
            <nav className="relative mx-auto h-full flex items-center justify-center">
                <div className="group relative py-5">
                    <button className="px-7 h-12 inline-block items-center justify-center text-(--foreground) border-solid rounded-xl hover:bg-(--background-2)">
                        Info
                    </button>
                    <div className="fixed top-20 left-1/2 -translate-x-1/2 p-5 w-[70vw] hidden flex-row gap-2 rounded-md bg-(--background) shadow-(--shad) group-hover:flex z-54 overflow-hidden">
                        <div className="relative mr-auto my-auto py-2 w-[25vh] h-[25vh] rounded-md flex flex-col gap-2 overflow-hidden">
                            <Image
                                className={`${theme === "dark" ? "invert" : ""} absolute inset-0 w-[25vh] h-[25vh] aspect-square object-cover`}
                                src="/contoour.png"
                                alt="prsv logo"
                                width={200}
                                height={200}
                                priority
                            />

                            <h2 className="px-4 block text-2xl text-(--foreground) z-100">
                                Info
                            </h2>
                            <p className="px-4 block text-(--foreground) z-100">
                                Get to know more about our studio
                            </p>
                        </div>
                        <div className="relative px-12 flex flex-col">
                            <h2 className="py-2 block text-xl text-(--foreground) z-100">
                                Forums
                            </h2>
                            <Link
                                href="/forum?category=announcement"
                                className="py-2 block text-xs text-(--foreground-2) hover:text-(--foreground)"
                            >
                                Announcements
                            </Link>
                            <Link
                                href="/forum"
                                className="py-2 block text-xs text-(--foreground-2) hover:text-(--foreground)"
                            >
                                Latest Threads
                            </Link>
                        </div>
                        <div className="relative px-12 flex flex-col">
                            <h2 className="py-2 block text-xl text-(--foreground) z-100">
                                Why POROSIVE?
                            </h2>
                            <Link
                                href="/about"
                                className="py-2 block text-xs text-(--foreground-2) hover:text-(--foreground)"
                            >
                                About
                            </Link>
                            <Link
                                href="/projects"
                                className="py-2 block text-xs text-(--foreground-2) hover:text-(--foreground)"
                            >
                                Projects
                            </Link>
                        </div>
                        <div className="relative px-12 flex flex-col">
                            <h2 className="py-2 block text-xl text-(--foreground) z-100">
                                Socials
                            </h2>
                            <a
                                href="https://www.youtube.com/@POROSIVE"
                                className="py-2 block text-xs text-(--foreground-2) hover:text-(--foreground)"
                            >
                                YouTube
                            </a>
                            <a
                                href="https://github.com/POROSIVE"
                                className="py-2 block text-xs text-(--foreground-2) hover:text-(--foreground)"
                            >
                                GitHub
                            </a>
                        </div>
                    </div>
                </div>
                <div className="group relative py-5">
                    <Link href="/projects" className="px-7 h-12 flex items-center justify-center text-(--foreground) border-solid rounded-xl hover:bg-(--background-2)">
                        Projects
                    </Link>
                    <div className="fixed top-20 left-1/2 -translate-x-1/2 p-5 w-[70vw] hidden flex-row gap-2 rounded-md bg-(--background) shadow-(--shad) group-hover:flex z-54 overflow-hidden">
                        <div className="relative mr-auto my-auto py-2 w-[25vh] h-[25vh] rounded-md flex flex-col gap-2 overflow-hidden">
                            <h2 className="px-4 block text-2xl text-(--foreground) z-100">
                                Projects
                            </h2>
                            <p className="px-4 block text-(--foreground) z-100">
                                See what we have in our bucket
                            </p>
                        </div>
                        <div className="relative px-12 flex flex-col">
                            <h2 className="py-2 block text-xl text-(--foreground) z-100">
                                Games
                            </h2>
                            <a
                                href="https://github.com/POROSIVE/Nameless-Assembly"
                                className="py-2 block text-xs text-(--foreground-2) hover:text-(--foreground)"
                            >
                                Nameless Assembly
                            </a>
                            <a
                                href="https://github.com/POROSIVE/ordered"
                                className="py-2 block text-xs text-(--foreground-2) hover:text-(--foreground)"
                            >
                                O.R.D.E.R.E.D
                            </a>
                        </div>
                        <div className="relative px-12 flex flex-col">
                            <h2 className="py-2 block text-xl text-(--foreground) z-100">
                                Platforms/Services
                            </h2>
                            <a
                                href="https://github.com/POROSIVE/Signifer"
                                className="py-2 block text-xs text-(--foreground-2) hover:text-(--foreground)"
                            >
                                Signifer
                            </a>
                            <a
                                href="https://github.com/POROSIVE/Tesserarius"
                                className="py-2 block text-xs text-(--foreground-2) hover:text-(--foreground)"
                            >
                                Tesserarius
                            </a>
                            <Link
                                href="/portal"
                                className="py-2 block text-xs text-(--foreground-2) hover:text-(--foreground)"
                            >
                                Help Portal
                            </Link>
                        </div>
                        <div className="relative px-12 flex flex-col">
                            <h2 className="py-2 block text-xl text-(--foreground) z-100">
                                Apps
                            </h2>
                            <a
                                href="https://github.com/POROSIVE/Tesserarius/releases"
                                className="py-2 block text-xs text-(--foreground-2) hover:text-(--foreground)"
                            >
                                Tesserarius Launcher
                            </a>
                        </div>
                    </div>
                </div>
                <div className="group relative py-5">
                    <Link href="/portal" className="px-7 h-12 flex items-center justify-center text-(--foreground) border-solid rounded-xl hover:bg-(--background-2)">
                        Resources
                    </Link>
                    <div className="fixed top-20 left-1/2 -translate-x-1/2 p-5 w-[70vw] hidden flex-row gap-2 rounded-md bg-(--background) shadow-(--shad) group-hover:flex z-54 overflow-hidden">
                        <div className="relative mr-auto my-auto py-2 w-[25vh] h-[25vh] rounded-md flex flex-col gap-2 overflow-hidden">
                            <h2 className="px-4 block text-2xl text-(--foreground) z-100">
                                Resources
                            </h2>
                            <p className="px-4 block text-(--foreground) z-100">
                                Everything you might need to know about our projects &amp; tools.
                            </p>
                        </div>
                        <div className="relative px-12 flex flex-col">
                            <h2 className="py-2 block text-xl text-(--foreground) z-100">
                                Documentation
                            </h2>
                            <Link
                                href="/help"
                                className="py-2 block text-xs text-(--foreground-2) hover:text-(--foreground)"
                            >
                                All Project Docs
                            </Link>
                            <Link
                                href="/help/nameless-assembly"
                                className="py-2 block text-xs text-(--foreground-2) hover:text-(--foreground)"
                            >
                                Nameless Assembly
                            </Link>
                            <Link
                                href="/help/Tesserarius"
                                className="py-2 block text-xs text-(--foreground-2) hover:text-(--foreground)"
                            >
                                Tesserarius
                            </Link>
                        </div>
                        <div className="relative px-12 flex flex-col">
                            <h2 className="py-2 block text-xl text-(--foreground) z-100">
                                Tools
                            </h2>
                            <a
                                href="#"
                                className="py-2 block text-xs text-(--foreground-2) hover:text-(--foreground)"
                            >
                                Analytics
                            </a>
                            <a
                                href="#"
                                className="py-2 block text-xs text-(--foreground-2) hover:text-(--foreground)"
                            >
                                Cloud Backup
                            </a>
                            <a
                                href="#"
                                className="py-2 block text-xs text-(--foreground-2) hover:text-(--foreground)"
                            >
                                Signifer
                            </a>
                        </div>
                        <div className="relative px-12 flex flex-col">
                            <h2 className="py-2 block text-xl text-(--foreground) z-100">
                                Help Portal
                            </h2>
                            <Link
                                href="/portal"
                                className="py-2 block text-xs text-(--foreground-2) hover:text-(--foreground)"
                            >
                                Home
                            </Link>
                            <Link
                                href="/forum"
                                className="py-2 block text-xs text-(--foreground-2) hover:text-(--foreground)"
                            >
                                Forum
                            </Link>
                        </div>
                    </div>
                </div>
            </nav>
            {user ? (
            <>
            <Link
            className="px-5 h-12 flex items-center justify-center text-(--foreground) border-solid rounded-xl hover:bg-(--background-2)"
            href="/dashboard"
            >
            Dashboard
            </Link>
            </>
            ) : (
            <Link
            className="px-5 h-12 flex items-center justify-center text-(--foreground) border-solid rounded-xl hover:bg-(--background-2)"
            href="/login"
            >
            Sign in
            </Link>
            )}
        </div>
        <div className="px-5 py-2 w-full md:hidden flex items-center justify-between gap-1 bg-(--nav) z-52">
            <Link
                href="/"
                className="mr-auto p-2 flex"
            >
                <Image
                    className={`${theme === "dark" ? "invert brightness-0" : ""} relative w-25 object-contain`}
                    src="/prsvlogocut.png"
                    loading="eager"
                    alt="prsv logo"
                    width={120}
                    height={60}
                />
            </Link>
            <button
                className="px-3 aspect-square flex items-center justify-center text-(--foreground-2) font-bold border border-solid rounded-lg borders cursor-pointer"
                onClick={() => {
                    const sidenav = document.getElementById('sidenav');
                    if (sidenav) { sidenav.style.display = 'flex'; }
                }}
            >
            ☰
            </button>
        </div>
        <div id="sidenav" className="fixed top-0 left-0 w-full h-screen hidden z-900">
            <div className="relative w-full md:w-fit min-w-[25%] h-screen flex flex-col bg-(--background) border-solid md:rounded-r-xl overflow-hidden z-999">
                <div className="w-full flex justify-between border-b border-solid border-(--borders-soft)">
                    <Link
                        href="/"
                        className="relative w-fit flex"
                    >
                        <Image
                            className={`${theme === "dark" ? "invert brightness-0" : ""} ml-5 relative w-25 object-contain`}
                            src="/prsvlogocut.png"
                            loading="eager"
                            alt="prsv logo"
                            width={200}
                            height={200}
                            priority
                        />
                    </Link>
                    <button
                        className="px-4 py-2.5 text-xl font-sans font-extralight text-(--danger) hover:bg-red-500 hover:text-white cursor-pointer"
                        onClick={() => {
                            const sidenav = document.getElementById('sidenav');
                            if (sidenav) { sidenav.style.display = 'none'; }
                        }}>
                        X
                    </button>
                </div>
                <div className="px-5 py-2 w-full flex flex-col gap-0.5 border-b border-solid border-(--borders-soft)">
                    <Link
                        href="/"
                        className="px-1.5 py-1 w-full block text-(--foreground) hover:bg-(--background-2) rounded"
                    >
                        Home
                    </Link>
                    <Link
                        href="/about"
                        className="px-1.5 py-1 w-full block text-(--foreground) hover:bg-(--background-2) rounded"
                    >
                        Abouts
                    </Link>
                    <Link
                        href="/project"
                        className="px-1.5 py-1 w-full block text-(--foreground) hover:bg-(--background-2) rounded"
                    >
                        Projects
                    </Link>
                    <Link
                        href="/portal"
                        className="px-1.5 py-1 w-full block text-(--foreground) hover:bg-(--background-2) rounded"
                    >
                        Portal
                    </Link>
                    <Link
                        href="/forum"
                        className="px-1.5 py-1 w-full block text-(--foreground) hover:bg-(--background-2) rounded"
                    >
                        Forum
                    </Link>
                    <Link
                        href="/help"
                        className="px-1.5 py-1 w-full block text-(--foreground) hover:bg-(--background-2) rounded"
                    >
                        Documentation
                    </Link>
                </div>
                {user && (
                <>
                <div className="px-5 py-2 w-full flex flex-col gap-0.5">
                    <Link
                        href="/dashboard"
                        className="px-1.5 py-1 w-full block text-(--foreground) hover:bg-(--background-2) rounded"
                    >
                        Dashboard
                    </Link>
                    <Link
                        href="/profile"
                        className="px-1.5 py-1 w-full block text-(--foreground) hover:bg-(--background-2) rounded"
                    >
                        Profile
                    </Link>
                    <Link
                        href="/settings"
                        className="px-1.5 py-1 w-full block text-(--foreground) hover:bg-(--background-2) rounded"
                    >
                        Settings
                    </Link>
                    <Link
                        href="/studio"
                        className="px-1.5 py-1 w-full block text-(--foreground) hover:bg-(--background-2) rounded"
                    >
                        Organization Studio
                    </Link>
                    <Link
                        href="/docs-editor"
                        className="px-1.5 py-1 w-full block text-(--foreground) hover:bg-(--background-2) rounded"
                    >
                        Project Docs Editor
                    </Link>
                </div>
                </>
                )}
            </div>
            <div className="relative md:w-[75%] h-screen z-999"
                onClick={() => {
                    const sidenav = document.getElementById('sidenav');
                    if (sidenav) { sidenav.style.display = 'none'; }
                }}>
            </div>
        </div>
    </header>
  );
}