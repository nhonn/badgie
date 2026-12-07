import { Component, type ErrorInfo, type FC, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { ErrorReporting } from 'app-errorreporting'
import { ScrollView, ScrollViewContent, StyleSheet } from 'unistyles'

import { goHome } from '../../navigation/root'
import { Box } from '../../ui'
import { logger } from '../../utils/logger'
import { EmptyState } from './empty-state'
import { PillButton } from './pill-button'

interface ErrorBoundaryState {
  hasError: boolean
}

interface ErrorBoundaryProps {
  children: ReactNode
  fallback?: ReactNode
  onReset?: () => void
}

interface ErrorFallbackProps {
  onReset: () => void
  onGoHome: () => void
}

const ErrorFallback: FC<ErrorFallbackProps> = ({ onReset, onGoHome }) => {
  const { t } = useTranslation('error_boundary')

  return (
    <Box background="backgroundPrimary" flex={1}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <ScrollViewContent>
          <Box flex={1} gap={6} justify="center" paddingX={6} paddingY={8} style={styles.content}>
            <EmptyState message={t('message')} title={t('title')} tone="themed" />
            <Box direction="row" gap={2} wrap>
              <PillButton label={t('try_again')} onPress={onReset} variant="primary" />
              <PillButton label={t('go_home')} onPress={onGoHome} variant="themedQuiet" />
            </Box>
          </Box>
        </ScrollViewContent>
      </ScrollView>
    </Box>
  )
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    if (__DEV__) {
      logger.error('Error caught by ErrorBoundary:', error)
      logger.error('Error info:', errorInfo)
    }
    ErrorReporting.notify(error, {
      unhandled: true,
      metadata: errorInfo.componentStack ? { componentStack: errorInfo.componentStack } : undefined,
    })
  }

  handleReset = () => {
    this.setState({ hasError: false })
    this.props.onReset?.()
  }

  handleGoHome = () => {
    this.handleReset()
    goHome()
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback ?? <ErrorFallback onGoHome={this.handleGoHome} onReset={this.handleReset} />
    }

    return this.props.children
  }
}

const styles = StyleSheet.create({
  content: { minHeight: '100%' },
})
