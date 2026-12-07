import { useTranslation } from 'react-i18next'
import { useSafeAreaInsets, View } from 'nitro-ui-renderer'

import { Heading } from '../../components/common/heading'
import { openShow } from '../../navigation/overlays'
import { boardActions } from '../../stores/board'
import { BOARD_HALF } from '../../stores/board-layout'
import { Box, Text } from '../../ui'
import { ArrangeDock } from './arrange-dock'
import { BoardCard } from './board-card'
import { EdgeScrim } from './edge-scrim'
import { useBoardCamera } from './useBoardCamera'

/** Height of the header band and of the dock's band; fitted cards keep clear of both. */
const CHROME = { top: 104, bottom: 80 }
/** How far the scrim fades into the table past the header. */
const SCRIM_FADE = 48

const fillLayout = { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 } as const
// The viewport is the screen's safe area; the table is far larger and is drawn past it on every side.
const tableLayout = {
  position: 'absolute',
  left: '50%',
  top: '50%',
  width: BOARD_HALF * 2,
  height: BOARD_HALF * 2,
  marginLeft: -BOARD_HALF,
  marginTop: -BOARD_HALF,
} as const
const edgeLayout = { ...fillLayout, borderWidth: 1 } as const

/** Every card on one large table that can be panned and zoomed, with the cards free to rearrange. */
export function CardTable({ order }: { order: string[] }) {
  const { t } = useTranslation('screens')
  const insets = useSafeAreaInsets()
  const camera = useBoardCamera(CHROME)

  const handleTidy = () => {
    boardActions.tidy(order)
    camera.fit()
  }

  const handleScatter = () => {
    boardActions.scatter(order)
    camera.fit()
  }

  return (
    <Box align="center" flex={1}>
      <View gestureRecognizers={camera.viewport.gestureRecognizers} layout={fillLayout} ref={camera.viewport.ref}>
        <View layout={tableLayout} ref={camera.tableRef}>
          {/* The edge of the table: cards stop just inside it. */}
          <Box borderColor="borderChrome" layout={edgeLayout} style={{ cornerRadius: 48 }} />
          {order.map((id, index) => (
            <BoardCard id={id} index={index} key={id} onOpen={openShow} zoom={camera.zoom} />
          ))}
        </View>
      </View>

      <EdgeScrim bleed={insets.top} height={insets.top + CHROME.top + SCRIM_FADE} />

      {/* Header and dock sit on their own over the table, so touches between them reach it. */}
      <Box gap={2} isUserInteractionEnabled={false} layout={{ position: 'absolute', top: 0, left: 0, right: 0 }}>
        <Box align="center" direction="row" layout={{ height: 56 }}>
          <Heading tone="themed">{t('collection.title')}</Heading>
        </Box>
        <Text color="textSecondary" variant="caption">
          {t('collection.summary', { count: order.length })}
        </Text>
      </Box>

      <Box layout={{ position: 'absolute', bottom: 16 }}>
        <ArrangeDock
          onScatter={handleScatter}
          onTidy={handleTidy}
          scatterLabel={t('collection.scatter')}
          tidyLabel={t('collection.tidy')}
        />
      </Box>
    </Box>
  )
}
