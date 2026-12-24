import { isWorkspaceRestricted } from "@/lib/workspace-access-policy";

import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { authStepPath } from "@/lib/auth-flow";
import { emailSessionStatus } from "@/lib/email-session";

export async function proxy(request: NextRequest) {
  const privateResponse = { "Cache-Control": "private, no-store" };
  let response = NextResponse.next({ request, headers: privateResponse });

  function redirect(url: URL) {
    const redirected = NextResponse.redirect(url, { headers: privateResponse });
    response.cookies.getAll().forEach((cookie) => redirected.cookies.set(cookie));
    return redirected;
  }

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookieOptions: { secure: process.env.NODE_ENV === "production" },
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) => {
            request.cookies.set(name, value);
          });

          response = NextResponse.next({ request, headers: privateResponse });
          Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value));

          cookiesToSet.forEach(({ name, value, options }) => {
            response.cookies.set(name, value, options);
          });
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.searchParams.set("next", request.nextUrl.pathname);

    return redirect(loginUrl);
  }

  const status = await emailSessionStatus(supabase);
  if (status !== "verified") {
    return redirect(new URL(authStepPath(status === "profile" ? "profile" : "verify", request.nextUrl.pathname), request.url));
  }

  if (
    isWorkspaceRestricted() &&
    request.nextUrl.pathname !== "/coming-soon"
  ) {
    const comingSoonUrl = request.nextUrl.clone();
    comingSoonUrl.pathname = "/coming-soon";
    comingSoonUrl.search = "";

    return redirect(comingSoonUrl);
  }

  return response;
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/account-settings/:path*",
    "/catalog-generator/:path*",
    "/shipping-optimizer/:path*",
    "/ai-images/:path*",
    "/product-details/:path*",
    "/coming-soon",
  ],
};
