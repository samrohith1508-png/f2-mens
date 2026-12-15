import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { Footer } from '../components/layout/Footer'
import { Header } from '../components/layout/Header'
import { MobileTabBar } from '../components/layout/MobileTabBar'
import { BackButton } from '../components/layout/BackButton'

export function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
  }, [pathname])
  return null
}

export function StoreLayout() {
  const { pathname } = useLocation()
  const hideTabBar = pathname.startsWith('/product/') || pathname.startsWith('/checkout')
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-gold focus:p-3">Skip to content</a>
      {/* announcement moved into header */}
      <Header />
      <main id="main" key={pathname} className="flex-1 animate-fade-in pb-16 md:pb-0">
        {pathname !== '/' && !pathname.startsWith('/checkout') && (
          <div className="container-x pt-3"><BackButton /></div>
        )}
        <Outlet />
      </main>
      <Footer />
      {!hideTabBar && <MobileTabBar />}
      {hideTabBar && <div className="h-0" />}
    </div>
  )
}
