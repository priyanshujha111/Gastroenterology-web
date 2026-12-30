import { useEffect, useRef } from 'react'
import { Outlet, useLocation, useNavigationType } from 'react-router-dom'
import Navbar from '../components/Navbar.jsx'
import Footer from '../components/Footer.jsx'
import { isCourseListPath } from '../data/courseTypes.js'

export default function Layout() {
  const { pathname, key, state } = useLocation()
  const navigationType = useNavigationType()

  // Start each new page at the top. Moving between /courses and its type pages is a filter change,
  // not a new page, so the effect below decides about scrolling there.
  const previousPath = useRef(null)
  useEffect(() => {
    const from = previousPath.current
    previousPath.current = pathname
    if (from && isCourseListPath(from) && isCourseListPath(pathname)) return
    window.scrollTo(0, 0)
  }, [pathname])

  // Same page or another course type (e.g. a footer "Courses types" link clicked on /courses): also go to the top.
  // The Courses page's own filter tabs set `fromTab`, so they keep the scroll position;
  // back/forward and in-page # links (POP) are left to the browser.
  useEffect(() => {
    if (navigationType === 'POP' || state?.fromTab) return
    window.scrollTo(0, 0)
  }, [key, navigationType, state])

  return (
    // overflow-x-clip: last-resort guard against sideways scrolling on phones (unlike
    // overflow-hidden it does not create a scroll container, so the sticky navbar still works).
    <div className="flex min-h-screen flex-col overflow-x-clip">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-white"
      >
        Skip to content
      </a>
      <Navbar />
      <main id="main" className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}
