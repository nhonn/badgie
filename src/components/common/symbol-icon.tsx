import { Platform } from 'nitro-ui-core'
import { Image, StyleSheet } from 'unistyles'
import { ImageFactory, ImageLoader } from 'nitro-ui-renderer/hybrids'

const sfSymbols = new Map<string, ImageLoader>()

/** A platform symbol: an SF Symbol on iOS, a bundled Material Symbol (outlined, weight 400) on Android. */
export type SymbolName = ImageLoader

/** `@expo/ui`'s `Icon.select({ ios, android })`. */
export function symbol(ios: string, android: ImageLoader): SymbolName {
  if (Platform.OS !== 'ios') return android
  let loader = sfSymbols.get(ios)
  if (!loader) {
    loader = new ImageLoader(async () => ImageFactory.loadFromSymbol(ios))
    sfSymbols.set(ios, loader)
  }
  return loader
}

/** A native symbol that can sit inside layout. */
export function SymbolIcon({ name, color, size = 17 }: { name: SymbolName; color: string; size?: number }) {
  return (
    <Image image={name} isUserInteractionEnabled={false} resizeMode="contain" style={styles.icon(size, color)} />
  )
}

const styles = StyleSheet.create({
  icon: (size: number, color: string) => ({ width: size, height: size, tintColor: color }),
})
