# POROSIVE Website
## About
Official website repository for POROSIVE portofolio with Help Portal, Support forum, projects documentation hub, and organization studio.

### Stacks
This project is using Next.js 16 (App Router), Tailwind CSS v4 & Hosted Supabase

## documentation
- [references.md](references.md) listed research references for this project development. <br>
- [Hosted documentation](https://www.porosive.com/help). <br>

## Running the project locally
### Prerequisites
On your target machine it is recommended to have:
- Node.js 20+,
- npm (or yarn / pnpm / bun)
Additionally, a supabase project is required to run the websites.

### Setup
1. Download the [project in zip file](https://github.com/POROSIVE/porosive-website/archive/refs/heads/master.zip) and extract, or clone the repository:<br>
```bash
git clone https://github.com/POROSIVE/porosive-website.git
cd porosive-website
```
2. Import the [shema](https://github.com/POROSIVE/porosive-website/blob/master/schema.sql) file to your supabase.<br>
3. Create and edit `.env.local` in the project root with your Supabase credentials:<br>
```ini
NEXT_PUBLIC_SUPABASE_URL="your_supabase_url"
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY="your_supabase_publishable_key"
```
4. Install dependencies and start the development server:<br>
```bash
npm install
npm run dev
```
5. Open [http://localhost:3000](http://localhost:3000) in your browser. For production deployment on Vercel, set the same environment variables from `.env.local` in your Vercel project settings.

## Credits
Built with [Next.js](https://nextjs.org), <br>
[Tailwind CSS](https://tailwindcss.com), <br>
and [Supabase](https://supabase.com) 

## License
Distributed under the Apache 2.0 License. See [LICENSE](https://www.apache.org/licenses/LICENSE-2.0.html) for details.
