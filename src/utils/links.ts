export const CARD_LINK_BASE_URL = 'https://badgie.otterspark.xyz'
export const REPORT_EMAIL = 'support@otterspark.xyz'
export const PRIVACY_POLICY_URL = `${CARD_LINK_BASE_URL}/privacy`
export const TERMS_OF_SERVICE_URL = `${CARD_LINK_BASE_URL}/terms`

export function cardLinkUrl(shareId: string): string {
  return `${CARD_LINK_BASE_URL}/c/${shareId}`
}

export function feedbackMailto(version: string, build: string, platform: string): string {
  const subject = encodeURIComponent(`Badgie feedback (v${version})`)
  const body = encodeURIComponent(`\n\n---\nBadgie v${version} (${build}) · ${platform}`)
  return `mailto:${REPORT_EMAIL}?subject=${subject}&body=${body}`
}
