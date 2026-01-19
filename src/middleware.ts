import { parseBridgeSearchParams } from '@/BridgeSearchParams';
import { extractGroupsFromToken, isStoryblokEditorRequest } from '@/lib/auth';
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

 
/**
 * Next.js middleware that enriches requests with Storyblok editor state
 * and user access context derived from a JWT.
 *
 * Flow:
 * - Detect Storyblok editor requests via bridge search params.
 * - Read a JWT (demo-only: Authorization header) to resolve group memberships.
 * - Attach computed values to headers for downstream routing and access checks.
 */
export async function middleware(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams.entries().reduce((acc, [key, value]) => ({ ...acc, [key]: value }), {});

  const bridgeSearchParams = parseBridgeSearchParams(searchParams);
  const isEditorRequest = await isStoryblokEditorRequest(bridgeSearchParams);
  
  const requestHeaders = new Headers(request.headers)
  requestHeaders.set('x-storyblok-editor', isEditorRequest ? 'true' : 'false');
  // Short-term demo approach: Authorization header makes it easy to pass a JWT.
  // In real apps, use a more secure flow (cookies, sessions, edge auth, etc.).
  const authorization = request.headers.get('authorization');
  const token = authorization?.slice('Bearer '.length);

  try {
    const groups = await extractGroupsFromToken(token ?? '');
    console.log("groups", groups);
    // Enrich the request with auth context for downstream access control.
    requestHeaders.set('x-user-groups', groups.concat('allAuthenticated').join(','));
    requestHeaders.set('x-user-authenticated', 'true');
  } catch (error) {
    requestHeaders.set('x-user-groups', '[]');
    requestHeaders.set('x-user-authenticated', 'false');
    console.warn('Error extracting groups from token', error);
  }
  // console.log("requestHeaders", Array.from(requestHeaders.entries()));
  const response = NextResponse.next({
    request: {
      // New request headers
      headers: requestHeaders,
    },
  })

  return response
}

/**
 * Limit middleware execution to app routes (skip API, static, and Next assets).
 */
export const config = {
   matcher: [
     "/((?!api|static|.*\\..*|_next).*)",  // only match routes that are not api, static, or next routes
   ]
  }