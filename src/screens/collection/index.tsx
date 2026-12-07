import { useTranslation } from 'react-i18next'

import { EmptyState } from '../../components/common/empty-state'
import { Layout } from '../../components/layouts'
import { openEditor } from '../../navigation/overlays'
import { useCardsStore } from '../../stores/cards'
import { Box } from '../../ui'
import { CardTable } from './card-table'

export function CollectionScreen() {
  const { t } = useTranslation('screens')
  const order = useCardsStore((state) => state.order)

  const handleNew = () => {
    const id = useCardsStore.getState().createCard()
    openEditor(id)
  }

  return (
    <Layout.Canvas tone="stage">
      {order.length === 0 ? (
        <Box flex={1} justify="center">
          <EmptyState
            action={{ label: t('home.newCard'), onPress: handleNew }}
            message={t('collection.empty')}
            title={t('collection.emptyTitle')}
            tone="themed"
          />
        </Box>
      ) : (
        <CardTable order={order} />
      )}
    </Layout.Canvas>
  )
}
