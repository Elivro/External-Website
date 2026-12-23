'use client'

import Link from 'next/link'
import { askAgain, saveAnswer } from '@/lib/visit/consent'

/**
 * The question about statistics (#5200). Always in the HTML; `<html data-samtycke="fraga">` shows it
 * (app/globals.css), set before the first paint by CONSENT_SCRIPT. Yes and no look the same and are
 * equally close on purpose: that is what the law asks for. One low row on phones, so "Boka demo"
 * stays in view above it.
 */
export default function ConsentBanner(): React.ReactElement {
  const button =
    'min-h-[44px] min-w-[52px] rounded-pill border border-line-strong bg-paper px-3 py-2 font-sans text-[15px] font-semibold text-ink transition-colors duration-fast ease-out hover:border-ink hover:bg-paper-soft sm:min-w-[104px]'
  return (
    <section aria-label="Statistik" data-besok="nej" tabIndex={-1} className="consent-banner">
      <p className="min-w-0 flex-1 text-[14px] leading-[1.35] text-n-700 sm:text-[15px] sm:leading-[1.45]">
        Får vi föra statistik över vad du läser och klickar på, för att göra sidan bättre?{' '}
        <Link href="/integritetspolicy#statistik" className="text-ink underline! underline-offset-2 hover:text-red">
          Läs mer
        </Link>
      </p>
      <div className="flex shrink-0 gap-2">
        <button type="button" onClick={() => saveAnswer('nej')} className={button}>
          Nej
        </button>
        <button type="button" onClick={() => saveAnswer('ja')} className={button}>
          Ja
        </button>
      </div>
    </section>
  )
}

/** Opens the question again, so a yes is as easy to take back as it was to give. */
export function ConsentLink({ className, children }: { className?: string; children: React.ReactNode }): React.ReactElement {
  return (
    <button type="button" data-besok="nej" onClick={askAgain} className={className}>
      {children}
    </button>
  )
}
