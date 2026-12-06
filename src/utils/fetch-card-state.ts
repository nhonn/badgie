export type CardState = 'loading' | 'ready' | 'gone' | 'missing'

export async function fetchCardState(imageUrl: string, signal: AbortSignal): Promise<CardState> {
  try {
    const response = await fetch(imageUrl, { signal })
    if (response.status === 410) {
      return 'gone'
    }
    return response.ok ? 'ready' : 'missing'
  } catch {
    return 'missing'
  }
}
