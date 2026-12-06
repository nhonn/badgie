import { useTranslation } from 'react-i18next'

import { EmptyState } from '../../components/common/empty-state'
import { Reveal } from '../../components/common/reveal'
import { Layout } from '../../components/layouts'
import { goHome } from '../../navigation/root'
import { Box } from '../../ui'

export function NotFoundScreen() {
  const { t } = useTranslation('screens')

  return (
    <Layout.Canvas tone="themed">
      <Box flex={1} justify="center">
        <Reveal>
          <EmptyState
            action={{ label: t('notFound.goHome'), onPress: goHome }}
            message={t('notFound.message')}
            title={t('notFound.title')}
            tone="themed"
          />
        </Reveal>
      </Box>
    </Layout.Canvas>
  )
}
