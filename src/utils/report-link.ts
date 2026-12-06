import { REPORT_EMAIL } from './links'

export function reportMailto(cardId: string, pageUrl: string): string {
  const subject = encodeURIComponent(`Badgie report: ${cardId}`)
  const body = encodeURIComponent(pageUrl)
  return `mailto:${REPORT_EMAIL}?subject=${subject}&body=${body}`
}
