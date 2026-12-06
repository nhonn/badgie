import { View } from 'nitro-ui-renderer'
import { Canvas } from 'nitro-ui-tgfx'

import { CARD_DESIGN_WIDTH } from '../../components/cards/card-face'
import { renderQrPlate } from '../../components/cards/qr-plate'
import { setTransform2D, useViewDriver, type SharedValue } from '../../motion'
import { ENTER_RISE } from '../../theme/constants/motion'
import { qrModules } from '../../utils/qr-modules'

/** The plate in design units, where CardFace puts its own code: over the photo. */
const PLATE = 200
const PLATE_TOP = 70

const fillLayout = { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 } as const
const canvasLayout = { flex: 1 } as const

/** The card's link as a code that rises onto its photo, so it can be scanned without the card turning away. */
export function CardCode({
  link,
  width,
  shown,
}: {
  link: string
  width: number
  /** 0 hidden, 1 on the card. */
  shown: SharedValue<number>
}) {
  const k = width / CARD_DESIGN_WIDTH
  const qr = qrModules(link)
  const ref = useViewDriver((view) => {
    view.opacity = shown.get()
    setTransform2D(view, { translateY: (1 - shown.get()) * ENTER_RISE })
  })

  return (
    <View isUserInteractionEnabled={false} layout={fillLayout} ref={ref}>
      <Canvas composite="texture" layout={canvasLayout}>
        {renderQrPlate(qr, ((CARD_DESIGN_WIDTH - PLATE) * k) / 2, PLATE_TOP * k, PLATE * k)}
      </Canvas>
    </View>
  )
}
