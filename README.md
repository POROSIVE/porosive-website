# POROSIVE Website
## About
Official website repository for POROSIVE portofolio with Help Portal, Support forum, projects documentation hub, and organization studio.

### Stacks
Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4 & Supabase

## documentation
- [references.md](references.md) listed research references for this project development <br>
- `supabase/migrations/` SQL migrations for the Help Portal forum, project documentation, approvals, and role-based studio/admin RPCs

## Running the project locally
### Prerequisites
On your target machine it is recommended to have:
- Node.js 20+,
- npm (or yarn / pnpm / bun)
Additionally, a supabase project is required to run the websites.

### Setup
1. Download the [project in zip file](https://github.com/POROSIVE/porosive-website/archive/refs/heads/master.zip) and extract, or clone the repository:<br>
```bash
git clone [https://github.com/POROSIVE/porosive-website.git](https://github.com/POROSIVE/porosive-website.git)
cd porosive-website
```
2. Create and edit `.env.local` in the project root with your Supabase credentials:
```ini
NEXT_PUBLIC_SUPABASE_URL="your_supabase_url"
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY="your_supabase_publishable_key"
```
3. Install dependencies and start the development server:
```bash
npm install
npm run dev
```
4. Open [http://localhost:3000](http://localhost:3000) in your browser. For production deployment on Vercel, set the same environment variables from `.env.local` in your Vercel project settings.

## Credits
Built with [Next.js](https://nextjs.org), <br>
[Tailwind CSS](https://tailwindcss.com), <br>
and [Supabase](https://supabase.com) 

## License
Distributed under the Apache 2.0 License. See [LICENSE](https://www.google.com/search?q=./LICENSE) for details.
