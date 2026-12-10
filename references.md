# Research references
for my own self references while making this project

## next.js and the related component
- [Next.js Docs](https://nextjs.org/docs).
- [Refer to this for starting out](https://nextjs.org/docs/app/getting-started/installation#quick-start).
- [Using layouts and pages](https://nextjs.org/docs/app/getting-started/layouts-and-pages).
- [StackOverflow on dynamic page title](https://stackoverflow.com/questions/57126760/nextjs-dynamic-title).
- [the following dive on the docs](https://nextjs.org/docs/app/api-reference/functions/generate-metadata#generatemetadata-function).
- [Reading for too long](https://nextjs.org/learn/dashboard-app/setting-up-your-database).
- [only for realizing that the project are gonna be using supabase](https://nextjs.org/learn/dashboard-app/fetching-data).
- [forgot params and searchParams are async Promises now in next 15/16](https://nextjs.org/docs/app/api-reference/file-conventions/page#params-optional).

## supabase because the project seemingly not complicated enough
- [docs](https://supabase.com/docs/).
- [some transaction refs](https://stackoverflow.com/questions/77052193/ddg#77052403).
- [coll level security](https://stackoverflow.com/questions/72756376/supabase-solutions-for-column-level-security).
- ['new row violates row-level security policy for table "objects"'](https://stackoverflow.com/questions/74302341/supabase-bucket-new-row-violates-row-level-security-policy-for-table-objects).
- [security advisor screaming about security definer view and breaking anon reads right after](https://supabase.com/docs/guides/database/database-linter?lint=0010_security_definer_view).
- [postgres partial unique index refusing to work with upsert onConflict](https://www.postgresql.org/docs/current/sql-insert.html#SQL-ON-CONFLICT).
- [triggers for counting replies and votes so the db stopped scream on my notif on every page load](https://www.postgresql.org/docs/current/plpgsql-trigger.html).


## styling
- [tailwind Docs](https://tailwindcss.com/docs).
- [about sizing approach](https://tailwindcss.com/docs/height).
- [bg-[var(--x)] apparently is too long](https://tailwindcss.com/docs/theme#referencing-in-css).

## Just to get that ichor effect, worth it
### the svg gooey filter, the name can be better for real
- [the things I faced with developing on firefox](https://stackoverflow.com/questions/47531225/svg-gooey-effect-not-working-on-the-latest-version-of-firefox).
- [turns out safari is super picky just like any apple product, this time with the svg filters on html elements unless you keep things "gpu-composited"](https://stackoverflow.com/questions/39255398/using-fegaussianblur-fecolormatrix-and-feblend-in-safari).
- [for quick references](https://gist.github.com/afshin-hoseini/f6d7acaec1b4e6cd927087e9d606db71).
- [another short gooey SVG filter gist, also using "feBlend" on top of the matrix](https://gist.github.com/5aa85ec667b71ca8c9e1).
- [about that "FeGaussianBlur" and "FeColorMatrix" filter primitives](https://deepwiki.com/software-mansion/react-native-svg/5.2-filters-and-effects).

### avoiding accidental clipping
- [only on safari you get bulges/clips on the ichor blob at the edge of the default filter box](https://stackoverflow.com/questions/57742561/svg-bulge-on-ios-safari-with-filter-fegaussianblur-and-fecolormatrix)`.
- [sizing svg filter](https://stackoverflow.com/questions/54116426/proper-sizing-of-svg-filter).
- [I swear css is just trolling all the time because even when "overflow-x" set to "hidden" still secretly forces "overflow-y" clipping, setting it to clip does avoids creating a scroll container](https://stackoverflow.com/questions/63138687/overflow-x-also-hides-overflow-y).
- [but it has such a weird fallback behavior on older mobile browsers](https://stackoverflow.com/questions/67736453/why-is-overflow-xclip-not-working-on-mobile-browser).

### the mulberry32, something learned mostly for funsies but found use in this project so I'm putting it here
- [this is why I don't Math.random() because during render blows up Next.js with a hydration mismatch](https://stackoverflow.com/questions/75342446/why-using-math-random-in-usestate-causes-server-rendering-issues).
- [older React/Next.js thread on the same server-vs-client random mismatch](https://stackoverflow.com/questions/47539922/next-js-react-warning-when-generating-random-values-in-a-component).
- [at first it's about seeding random number gen, it was on the SO "related" sidebar while reading interesting post](https://stackoverflow.com/questions/521295/seeding-the-random-number-generator-in-javascript).
- [this is that interesting post](https://stackoverflow.com/questions/620921/is-it-possible-to-generate-random-numbers-through-physical-process-simulation).
- [well ofcourse went to other post related](https://stackoverflow.com/questions/17035441/looking-for-decent-quality-prng-with-only-32-bits-of-state).
- [dive too deep wikis, literally](https://deepwiki.com/pmndrs/math/7.1-prng-implementations-(mulberry32-isaac32-isaac64)).
- [This is still sometimes confusing but does help alot](https://gist.github.com/tommyettinger/46a874533244883189143505d203312c).