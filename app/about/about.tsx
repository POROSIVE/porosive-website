"use client";
import Image from "next/image";
import Fades from "@/components/FadeIn";
import Link from "next/link";
import { useSettings } from "@/components/settings_provider";

const things = [
  {
    index: "01",
    title: "Tesserarius",
    detail: "Open distribution client & community hub for independent releases.",
  },
  {
    index: "02",
    title: "Signifer",
    detail: "Open source distribution infrastructure for developer publishing their software with Tesserarius",
  },
];

export default function AboutPage() {
  const { settings } = useSettings();
  const theme = settings.appearance.theme;

  return (
    <main className="p-3.5 w-full portrait:max-w-[100vh] min-h-lvh flex flex-col items-center justify-center gap-16 pb-24 overflow-x-hidden">
      <section className="mt-[12vh] px-4 w-[75%] portrait:w-full min-h-[70vh] portrait:min-h-fit flex portrait:flex-col items-center justify-between gap-10">
        <div className="max-w-[56%] portrait:max-w-full flex flex-col gap-6 text-base font-medium">
          <Fades delay={60}>
            <h1 className="w-full text-7xl portrait:text-5xl font-semibold leading-tight tracking-tight text-(--foreground)">
              In Between passage of spaces
            </h1>
          </Fades>
          <Fades delay={120}>
            <p className="w-full text-xl font-bold text-(--foreground-2)">
              Creating paradoxes.
            </p>
          </Fades>
          <Fades delay={180}>
            <p className="max-w-xl text-base leading-relaxed text-(--foreground-3)">
              POROSIVE is an independent software studio focusing on open-source software, from distribution platforms, utility tools and experimental games.
            </p>
          </Fades>
          <Fades delay={240}>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                className="relative px-8 w-fit h-12 flex items-center justify-center text-(--foreground) bg-(--background) border border-solid border-(--borders) rounded-full transition-colors overflow-hidden hoverable"
                href="/"
              >
                home
              </Link>
              <Link
                className="relative px-8 w-fit h-12 flex items-center justify-center text-(--foreground-3) bg-(--background) border border-solid border-(--borders-soft) rounded-full transition-colors hover:text-(--foreground) overflow-hidden hoverable"
                href="/projects"
              >
                projects
              </Link>
              <Link
                className="relative px-8 w-fit h-12 flex items-center justify-center text-(--foreground-3) bg-(--background) border border-solid border-(--borders-soft) rounded-full transition-colors hover:text-(--foreground) overflow-hidden hoverable"
                href="/portal"
              >
                help forum
              </Link>
            </div>
          </Fades>
        </div>
        <Fades
          delay={280}
          className="max-w-[40%] portrait:max-w-full w-80 h-80 aspect-square flex rounded-xl border border-(--borders) overflow-hidden"
        >
          <Image
            className={`${theme === "dark" ? "" : "invert"} w-full h-full aspect-square object-cover`}
            src="/contoour.png"
            alt="POROSIVE contour mark"
            width={320}
            height={320}
            priority
          />
        </Fades>
      </section>

      <Fades delay={300} className="px-4 w-[75%] portrait:w-full">
        <div className="py-12 border-y border-(--borders-soft) grid grid-cols-1 md:grid-cols-2 gap-12">
          <div className="flex flex-col gap-4">
            <h2 className="text-5xl portrait:text-4xl font-semibold tracking-tight text-(--foreground)">
              Mission
            </h2>
            <p className="text-lg font-medium leading-relaxed text-(--foreground-2)">
              Deliver usable, dependable software for both our audience and the developers
              who build alongside us.
            </p>
          </div>
          <div className="flex flex-col gap-4">
            <h2 className="text-5xl portrait:text-4xl font-semibold tracking-tight text-(--foreground)">
              Values
            </h2>
            <p className="text-lg font-medium leading-relaxed text-(--foreground-2)">
              Consistenct, transparent, and open for changes. Focusing on the best experiences
              that respect the people's time.
            </p>
          </div>
        </div>
      </Fades>

      <Fades delay={360} className="px-4 w-[75%] portrait:w-full flex flex-col gap-8">
        <div className="flex portrait:flex-col items-baseline justify-between gap-2">
          <h2 className="text-4xl font-semibold tracking-tight text-(--foreground)">
            Our best tool
          </h2>
          <p className="text-sm text-(--foreground-3)">
            The infrastructure that enable us creating games for everyone
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {things.map((item) => (
            <div
              key={item.index}
              className="relative p-6 flex flex-col gap-4 bg-(--surface-card) border border-solid border-(--borders) rounded-xl shadow-(--drop) hover:-translate-1.5 hover:shadow-(--drop-h) transition duration-150 ease-in-out"
            >
              <h3 className="text-2xl font-semibold tracking-tight text-(--foreground)">
                {item.title}
              </h3>
              <p className="text-sm leading-relaxed text-(--foreground-2)">
                {item.detail}
              </p>
            </div>
          ))}
        </div>
      </Fades>

      <Fades delay={420} className="px-4 w-[75%] portrait:w-full">
        <div className="p-8 flex portrait:flex-col items-center portrait:items-start justify-between gap-6 bg-(--surface-card) border border-solid border-(--borders) rounded-xl shadow-(--drop)">
          <div className="flex flex-col gap-2">
            <h2 className="text-2xl font-semibold tracking-tight text-(--foreground)">
              Need support or documentation?
            </h2>
            <p className="text-sm text-(--foreground-3)">
              Browse product guides or join the discussion in the Help Portal.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/help"
              className="relative px-6 h-11 flex items-center justify-center text-sm font-medium text-(--foreground-2) bg-(--background) border border-solid border-(--borders) rounded-full overflow-hidden hoverable"
            >
              Documentation
            </Link>
            <Link
              href="/forum"
              className="relative px-6 h-11 flex items-center justify-center text-sm font-medium text-(--foreground) bg-(--background) border border-solid border-(--borders) rounded-full overflow-hidden hoverable"
            >
              Help Forum
            </Link>
          </div>
        </div>
      </Fades>
    </main>
  );
}
