'use client'

import { createContext, useContext } from 'react'

/**
 * Facts about the site that client components need but can only be known on
 * the server. The root layout reads them once and hands them down.
 *
 * `hasKunskap` is true when at least one article is published. The navbar
 * uses it to decide whether to link to /kunskap: an empty hub is noindex and
 * not worth a place in the main navigation, and the link should appear by
 * itself the day the first article ships, with nothing to remember.
 */
type Site = { hasKunskap: boolean }

const SiteContext = createContext<Site>({ hasKunskap: false })

export function SiteProvider({ value, children }: { value: Site; children: React.ReactNode }) {
  return <SiteContext.Provider value={value}>{children}</SiteContext.Provider>
}

export function useSite(): Site {
  return useContext(SiteContext)
}
