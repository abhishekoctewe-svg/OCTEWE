import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { mobileOnboardingPath, needsMobileVerification } from "@/lib/auth-flow";

export async function proxy(request: NextRequest) {
  
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => {
            request.cookies.set(name, value);
          });

          response = NextResponse.next({ request });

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

    const redirectResponse = NextResponse.redirect(loginUrl);
    response.cookies.getAll().forEach((cookie) => {
      redirectResponse.cookies.set(cookie);
    });
    return redirectResponse;
  }

  if (needsMobileVerification(user)) {
    const onboarding = NextResponse.redirect(new URL(mobileOnboardingPath(request.nextUrl.pathname), request.url));
    response.cookies.getAll().forEach((cookie) => onboarding.cookies.set(cookie));
    return onboarding;
  }

  if (
    process.env.NODE_ENV === "production" &&
    request.nextUrl.pathname !== "/coming-soon"
  ) {
    const comingSoonUrl = request.nextUrl.clone();
    comingSoonUrl.pathname = "/coming-soon";
    comingSoonUrl.search = "";

    const redirectResponse = NextResponse.redirect(comingSoonUrl);
    response.cookies.getAll().forEach((cookie) => {
      redirectResponse.cookies.set(cookie);
    });
    return redirectResponse;
  }

  return response;
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/catalog-generator/:path*",
    "/shipping-optimizer/:path*",
    "/ai-images/:path*",
    "/product-details/:path*",
    "/coming-soon",
  ],
};
