import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

// Guests can use the student portal (with limits). These still need an account.
const accountOnlyRoutes = ['/teacher', '/lobby', '/classroom/assignment']

function hasSessionCookie(request: NextRequest) {
  return request.cookies.getAll().some(({ name }) => name.startsWith('sb-') && name.includes('-auth-token'))
}

function redirectTo(request: NextRequest, pathname: string, keepReturnPath = false) {
  const url = request.nextUrl.clone()
  const returnPath = request.nextUrl.pathname + request.nextUrl.search
  url.pathname = pathname
  url.search = ''
  if (keepReturnPath) url.searchParams.set('next', returnPath)
  return NextResponse.redirect(url)
}

export async function updateSession(request: NextRequest) {
  const path = request.nextUrl.pathname

  // Visitors who have never signed in: no Supabase call at all, so pages open instantly.
  if (!hasSessionCookie(request)) {
    if (path === '/') return redirectTo(request, '/dashboard')
    if (accountOnlyRoutes.some(route => path.startsWith(route))) return redirectTo(request, '/login', true)
    return NextResponse.next({ request })
  }

  let supabaseResponse = NextResponse.next({
    request,
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({
            request,
          })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const {
    data: { user },
  } = await supabase.auth.getUser()

  const isAccountOnlyRoute = accountOnlyRoutes.some(route => path.startsWith(route))
  const isAuthPage = path.startsWith('/login')
  const home = user?.user_metadata?.role === 'teacher' ? '/teacher' : '/dashboard'

  if (path === '/') return redirectTo(request, user ? home : '/dashboard')

  if (!user && isAccountOnlyRoute) return redirectTo(request, '/login', true)

  if (user && isAuthPage) {
    const next = request.nextUrl.searchParams.get('next')
    if (next && next.startsWith('/') && !next.startsWith('//')) return redirectTo(request, next)
    return redirectTo(request, home)
  }

  return supabaseResponse
}
