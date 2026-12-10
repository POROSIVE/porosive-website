import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from '@supabase/ssr';
async function handleLogout(request: NextRequest) {
  const response = NextResponse.redirect(new URL('/', request.url), {status: 303});
  response.headers.set('Cache-Control', 'no-store');
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  await supabase.auth.signOut();
  return response;
}
export async function GET(request: NextRequest) {
  return handleLogout(request);
}
export async function POST(request: NextRequest) {
  return handleLogout(request);
}