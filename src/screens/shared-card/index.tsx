import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Linking } from 'nitro-ui-core'
import { useNavigation, useRoute } from 'nitro-ui-navigation'
import { Image, StyleSheet } from 'unistyles'

import { EmptyState } from '../../components/common/empty-state'
import { Heading } from '../../components/common/heading'
import { Icon } from '../../components/common/icon'
import { IconButton } from '../../components/common/icon-button'
import { PillButton } from '../../components/common/pill-button'
import { Reveal } from '../../components/common/reveal'
import { Layout } from '../../components/layouts'
import type { RootParamList } from '../../navigation/routes'
import { CanvasColors } from '../../theme/constants/colors'
import { Box } from '../../ui'
import { type CardState, fetchCardState } from '../../utils/fetch-card-state'
import { fileImage } from '../../utils/image-loaders'
import { cardLinkUrl } from '../../utils/links'
import { logger } from '../../utils/logger'
import { reportMailto } from '../../utils/report-link'

export function SharedCardScreen() {
  const { t } = useTranslation('screens')
  const navigation = useNavigation()
  const { shareId } = useRoute().params as RootParamList['SharedCard']
  const [state, setState] = useState<CardState>(shareId.length === 0 ? 'missing' : 'loading')
  const url = shareId.length > 0 ? cardLinkUrl(shareId) : ''

  useEffect(() => {
    if (shareId.length === 0) {
      return
    }

    const controller = new AbortController()

    void fetchCardState(`${url}.png`, controller.signal).then((next) => {
      if (!controller.signal.aborted) {
        setState(next)
      }
    })

    return () => controller.abort()
  }, [shareId, url])

  const handleBack = () => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate('Tabs' as never))
  const report = () =>
    Linking.openURL(reportMailto(shareId, url)).catch((error: unknown) => logger.error('Failed to open report:', error))

  return (
    <Layout.Canvas>
      <Box justify="center" style={styles.header}>
        <IconButton onPress={handleBack}>
          <Icon color={CanvasColors.text} name="chevron-left" size={20} />
        </IconButton>
      </Box>
      <Box flex={1} gap={6}>
        <Heading>{t('shared.title')}</Heading>
        {state === 'ready' ? (
          <Reveal>
            <Box style={styles.frame} radius="lg">
              <Image image={fileImage(`${url}.png`)} resizeMode="contain" style={styles.image} />
            </Box>
          </Reveal>
        ) : null}
        {state === 'gone' ? <EmptyState title={t('shared.gone')} /> : null}
        {state === 'missing' ? <EmptyState title={t('shared.missing')} /> : null}

        <Box gap={3}>
          <PillButton label={t('shared.report')} onPress={report} variant="quiet" />
          <PillButton label={t('shared.done')} onPress={handleBack} variant="canvas" />
        </Box>
      </Box>
    </Layout.Canvas>
  )
}

const styles = StyleSheet.create({
  header: { height: 56 },
  frame: { width: '100%', aspectRatio: 1.6, overflow: 'hidden' },
  image: { width: '100%', height: '100%' },
})
