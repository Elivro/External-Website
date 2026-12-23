'use client'

import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'
import { clearOldTracking, onAnswer, readAnswer } from '@/lib/visit/consent'
import { recordStep, rememberInternal, startRecording, stopRecording } from '@/lib/visit/recorder'

/** Starts and stops the visit statistics with the visitor's answer, and notes page changes (#5200). */
export default function VisitRecorder(): null {
  const pathname = usePathname()
  const shown = useRef(pathname)

  useEffect(() => {
    rememberInternal()
    clearOldTracking()
    if (readAnswer() === 'ja') startRecording()
    return onAnswer((answer) => (answer === 'ja' ? startRecording() : stopRecording()))
  }, [])

  useEffect(() => {
    if (shown.current === pathname) return
    shown.current = pathname
    recordStep('page')
  }, [pathname])

  return null
}
