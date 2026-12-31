// Standalone demo pages. The homepage is plain HTML, so it embeds these as iframes.

import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import DemoFrame from './DemoFrame'
import { DEMO_NAMES, isDemoName } from './names'
import './demo-page.css'

export const dynamicParams = false

export const metadata: Metadata = {
  robots: { index: false, follow: false },
}

export function generateStaticParams() {
  return DEMO_NAMES.map((name) => ({ name }))
}

export default async function DemoPage({ params }: { params: Promise<{ name: string }> }) {
  const { name } = await params
  if (!isDemoName(name)) notFound()
  return <DemoFrame name={name} />
}
