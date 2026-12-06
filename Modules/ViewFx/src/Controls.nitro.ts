import { Android, iOS } from 'nitro-core'
import { View } from 'nitro-ui-renderer/hybrids'

export * from '#nitro/SwitchView'
export * from '#nitro/SpinnerView'

@iOS({ language: 'swift', implementation: { className: 'HybridSwitchView' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridSwitchView' } })
export declare class SwitchView extends View {
  public constructor()
  value: boolean
  isEnabled: boolean
  /** 0xRRGGBBAA. */
  onTintColor?: number
  onValueChange?: (value: boolean) => void
}

@iOS({ language: 'swift', implementation: { className: 'HybridSpinnerView' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridSpinnerView' } })
export declare class SpinnerView extends View {
  public constructor()
  /** 0xRRGGBBAA. */
  color?: number
  large: boolean
}
