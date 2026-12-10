"use client";
import { useMemo, type CSSProperties, type ReactNode } from "react";
// why Ichors? because lava naming is boring and also, the sift 
type IchorFrameProps = {
  children: ReactNode;
  className?: string;
  xCount?: number;
  yCount?: number;
  cornerCount?: number;
  greyscale?: boolean;
};
type Droplet = {
  id: string;
  style: CSSProperties;
};

// I can't believe that i'd still remember about this while thinking about "Seeding the random number generator"(see references.md for more info)
// this is basically deterministic PRNG(Mulberry32) so that SSR and client hydration will always match
function createRng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// for matching the color gradient based on horizontal position (0..1)
function colorAtX(t: number, greyscale = false): string {
  const lerp = (a: number, b: number, p: number) => Math.round(a + (b - a) * p);
  const c1 = [34, 211, 238];  // #22d3ee
  const c2 = [139, 92, 246];  // #8b5cf6
  const c3 = [251, 113, 133]; // #fb7185
  const clamped = Math.max(0, Math.min(1, t));
  const [from, to, p] =
    clamped < 0.5 ? [c1, c2, clamped * 2] : [c2, c3, (clamped - 0.5) * 2];
  let [r,g,b] = [
    lerp(from[0], to[0], p),
    lerp(from[1], to[1], p),
    lerp(from[2], to[2], p),
  ];
  if (greyscale) {
    const grayed = Math.round(0.2126 * r + 0.7152 * g + 0.0722 * b);
    r = g = b = grayed;
  }
  return `rgb(${r}, ${g}, ${b})`;
}

export function IchorFrame({children, className = "", xCount = 25, yCount = 15, cornerCount = 2, greyscale = false,}: IchorFrameProps) {
  const droplets = useMemo<Droplet[]>(() => {
    const rand = createRng(42071);
    const range = (min: number, max: number) => min + rand() * (max - min);
    const items: Droplet[] = [];
    const makeDroplet = (id: string, left: string, top: string, colorT: number, normalRad: number, isCorner: boolean) => {
      const size = range(15, 23);
      const midDist = range(11, 16);
      const popDist = range(26, 36);
      const driftDist = range(14, 26);
      // Edge droplets drift gently around 30 degs but corner droplets drifted more from 30degs to 85degs, still restrited to 89degs though
      const veerDeg = isCorner
        ? (rand() < 0.5 ? -1 : 1) * range(30, 85)
        : range(-30, 30);
      const driftRad = normalRad + (veerDeg * Math.PI) / 180;
      const midX = Math.cos(normalRad) * midDist;
      const midY = Math.sin(normalRad) * midDist;
      const popX = Math.cos(normalRad) * popDist;
      const popY = Math.sin(normalRad) * popDist;
      const driftX = popX + Math.cos(driftRad) * driftDist;
      const driftY = popY + Math.sin(driftRad) * driftDist;
      const dur = range(4.2, 8.6);
      // Negative delay to starts animation that already in motion
      const delay = -range(0, dur);
      items.push({
        id,
        style: {
          left,
          top,
          backgroundColor: colorAtX(colorT, greyscale),
          ["--size" as string]: `${size.toFixed(1)}px`,
          ["--s" as string]: range(1.05, 1.32).toFixed(2),
          ["--mid-x" as string]: `${midX.toFixed(1)}px`,
          ["--mid-y" as string]: `${midY.toFixed(1)}px`,
          ["--pop-x" as string]: `${popX.toFixed(1)}px`,
          ["--pop-y" as string]: `${popY.toFixed(1)}px`,
          ["--drift-x" as string]: `${driftX.toFixed(1)}px`,
          ["--drift-y" as string]: `${driftY.toFixed(1)}px`,
          ["--dur" as string]: `${dur.toFixed(2)}s`,
          ["--delay" as string]: `${delay.toFixed(2)}s`,
        },
      });
    };

    const topCount = Math.ceil(xCount / 2);
    const bottomCount = xCount - topCount;
    for (let i = 0; i < topCount; i++) {
      const pct = 6 + ((i + range(0.15, 0.85)) / topCount) * 88;
      makeDroplet(`top-${i}`, `${pct.toFixed(2)}%`, "0%", pct / 100, -Math.PI / 2, false);
    }
    for (let i = 0; i < bottomCount; i++) {
      const pct = 6 + ((i + range(0.15, 0.85)) / bottomCount) * 88;
      makeDroplet(`bot-${i}`, `${pct.toFixed(2)}%`, "100%", pct / 100, Math.PI / 2, false);
    }
    const leftCount = Math.ceil(yCount / 2);
    const rightCount = yCount - leftCount;
    for (let i = 0; i < leftCount; i++) {
      const pct = 10 + ((i + range(0.15, 0.85)) / leftCount) * 80;
      makeDroplet(`left-${i}`, "0%", `${pct.toFixed(2)}%`, 0, Math.PI, false);
    }
    for (let i = 0; i < rightCount; i++) {
      const pct = 10 + ((i + range(0.15, 0.85)) / rightCount) * 80;
      makeDroplet(`right-${i}`, "100%", `${pct.toFixed(2)}%`, 1, 0, false);
    }
    const corners = [
      { name: "tl", left: "8px", top: "8px", colorT: 0.04, normal: (-3 * Math.PI) / 4 },
      { name: "tr", left: "calc(100% - 8px)", top: "8px", colorT: 0.96, normal: -Math.PI / 4 },
      { name: "br", left: "calc(100% - 8px)", top: "calc(100% - 8px)", colorT: 0.96, normal: Math.PI / 4 },
      { name: "bl", left: "8px", top: "calc(100% - 8px)", colorT: 0.04, normal: (3 * Math.PI) / 4 },
    ];
    for (const c of corners) {
      for (let i = 0; i < cornerCount; i++) {
        makeDroplet(`corner-${c.name}-${i}`, c.left, c.top, c.colorT, c.normal, true);
      }
    }

    return items;
  }, [xCount, yCount, cornerCount, greyscale]);

  return (
    <div className={`relative isolate ${className}`}>
      {/* SVG metaball/raymarch threshold */}
      <svg aria-hidden="true" className="pointer-events-none fixed h-0 w-0">
        <defs>
          <filter
            id="ichor-goo"
            x="-30%"
            y="-30%"
            width="160%"
            height="160%"
            colorInterpolationFilters="sRGB"
          >
            <feGaussianBlur in="SourceGraphic" stdDeviation="8" result="blur" />
            <feColorMatrix
              in="blur"
              mode="matrix"
              values="1 0 0 0 0
                      0 1 0 0 0
                      0 0 1 0 0
                      0 0 0 22 -9"
            />
          </filter>
        </defs>
      </svg>
      {/* that overflowing gooey layer... don't take it any other way */}
      <div aria-hidden="true" className="pointer-events-none absolute -inset-20 -z-10 ichor-goo">
        <div className={`ichor-center ${greyscale && ("ichor-center-greyed")}`} />
        <div className="ichor-anchors">
          {droplets.map((d) => (
            <span key={d.id} className="ichor-pinch" style={d.style} />
          ))}
        </div>
      </div>
      <div className="relative z-10 w-full rounded-[20px] bg-(--background) invert">
        {children}
      </div>
    </div>
  );
}
// export function IchorFrame({children, className = "", xCount = 25, yCount = 15, cornerCount = 2,}: IchorFrameProps) {
//   const droplets = useMemo<Droplet[]>(() => {
//     const rand = createRng(42071);
//     const range = (min: number, max: number) => min + rand() * (max - min);
//     const items: Droplet[] = [];
//     const makeDroplet = (id: string, left: string, top: string, colorT: number, normalRad: number, isCorner: boolean) => {
//       const size = range(15, 23);
//       const midDist = range(11, 16);
//       const popDist = range(26, 36);
//       const driftDist = range(14, 26);
//       // Edge droplets drift gently around 30 degs but corner droplets drifted more from 30degs to 85degs, still restrited to 89degs though
//       const veerDeg = isCorner
//         ? (rand() < 0.5 ? -1 : 1) * range(30, 85)
//         : range(-30, 30);
//       const driftRad = normalRad + (veerDeg * Math.PI) / 180;
//       const midX = Math.cos(normalRad) * midDist;
//       const midY = Math.sin(normalRad) * midDist;
//       const popX = Math.cos(normalRad) * popDist;
//       const popY = Math.sin(normalRad) * popDist;
//       const driftX = popX + Math.cos(driftRad) * driftDist;
//       const driftY = popY + Math.sin(driftRad) * driftDist;
//       const dur = range(4.2, 8.6);
//       // Negative delay to starts animation that already in motion
//       const delay = -range(0, dur);
//       items.push({
//         id,
//         style: {
//           left,
//           top,
//           backgroundColor: colorAtX(colorT),
//           ["--size" as string]: `${size.toFixed(1)}px`,
//           ["--s" as string]: range(1.05, 1.32).toFixed(2),
//           ["--mid-x" as string]: `${midX.toFixed(1)}px`,
//           ["--mid-y" as string]: `${midY.toFixed(1)}px`,
//           ["--pop-x" as string]: `${popX.toFixed(1)}px`,
//           ["--pop-y" as string]: `${popY.toFixed(1)}px`,
//           ["--drift-x" as string]: `${driftX.toFixed(1)}px`,
//           ["--drift-y" as string]: `${driftY.toFixed(1)}px`,
//           ["--dur" as string]: `${dur.toFixed(2)}s`,
//           ["--delay" as string]: `${delay.toFixed(2)}s`,
//         },
//       });
//     };

//     const topCount = Math.ceil(xCount / 2);
//     const bottomCount = xCount - topCount;
//     for (let i = 0; i < topCount; i++) {
//       const pct = 6 + ((i + range(0.15, 0.85)) / topCount) * 88;
//       makeDroplet(`top-${i}`, `${pct.toFixed(2)}%`, "0%", pct / 100, -Math.PI / 2, false);
//     }
//     for (let i = 0; i < bottomCount; i++) {
//       const pct = 6 + ((i + range(0.15, 0.85)) / bottomCount) * 88;
//       makeDroplet(`bot-${i}`, `${pct.toFixed(2)}%`, "100%", pct / 100, Math.PI / 2, false);
//     }
//     const leftCount = Math.ceil(yCount / 2);
//     const rightCount = yCount - leftCount;
//     for (let i = 0; i < leftCount; i++) {
//       const pct = 10 + ((i + range(0.15, 0.85)) / leftCount) * 80;
//       makeDroplet(`left-${i}`, "0%", `${pct.toFixed(2)}%`, 0, Math.PI, false);
//     }
//     for (let i = 0; i < rightCount; i++) {
//       const pct = 10 + ((i + range(0.15, 0.85)) / rightCount) * 80;
//       makeDroplet(`right-${i}`, "100%", `${pct.toFixed(2)}%`, 1, 0, false);
//     }
//     const corners = [
//       { name: "tl", left: "8px", top: "8px", colorT: 0.04, normal: (-3 * Math.PI) / 4 },
//       { name: "tr", left: "calc(100% - 8px)", top: "8px", colorT: 0.96, normal: -Math.PI / 4 },
//       { name: "br", left: "calc(100% - 8px)", top: "calc(100% - 8px)", colorT: 0.96, normal: Math.PI / 4 },
//       { name: "bl", left: "8px", top: "calc(100% - 8px)", colorT: 0.04, normal: (3 * Math.PI) / 4 },
//     ];
//     for (const c of corners) {
//       for (let i = 0; i < cornerCount; i++) {
//         makeDroplet(`corner-${c.name}-${i}`, c.left, c.top, c.colorT, c.normal, true);
//       }
//     }

//     return items;
//   }, [xCount, yCount, cornerCount]);

//   return (
//     <div className={`relative isolate ${className}`}>
//       {/* SVG metaball/raymarch threshold */}
//       <svg aria-hidden="true" className="pointer-events-none fixed h-0 w-0">
//         <defs>
//           <filter
//             id="ichor-goo"
//             x="-30%"
//             y="-30%"
//             width="160%"
//             height="160%"
//             colorInterpolationFilters="sRGB"
//           >
//             <feGaussianBlur in="SourceGraphic" stdDeviation="8" result="blur" />
//             <feColorMatrix
//               in="blur"
//               mode="matrix"
//               values="1 0 0 0 0
//                       0 1 0 0 0
//                       0 0 1 0 0
//                       0 0 0 22 -9"
//             />
//           </filter>
//         </defs>
//       </svg>
//       {/* that overflowing gooey layer... don't take it any other way */}
//       <div aria-hidden="true" className="pointer-events-none absolute -inset-20 -z-10 ichor-goo">
//         <div className="ichor-center" />
//         <div className="ichor-anchors">
//           {droplets.map((d) => (
//             <span key={d.id} className="ichor-pinch" style={d.style} />
//           ))}
//         </div>
//       </div>
//       <div className="relative z-10 w-full rounded-[20px] bg-(--background) invert">
//         {children}
//       </div>
//     </div>
//   );
// }