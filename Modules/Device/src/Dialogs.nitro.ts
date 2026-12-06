import { Android, iOS, type HybridObject } from 'nitro-core'

export * from '#nitro/NativeDialogs'

export type AlertButtonStyle = 'default' | 'cancel' | 'destructive'

export interface AlertButton {
  text: string
  style?: AlertButtonStyle
}

@iOS({ language: 'swift', implementation: { className: 'HybridNativeDialogs' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridNativeDialogs' } })
export declare class NativeDialogs extends HybridObject {
  /** Resolves the pressed button's index, or -1 when dismissed without one. */
  static alert(title: string, message: string | undefined, buttons: AlertButton[], cancelable: boolean): Promise<number>
}
