package com.margelo.nitro.app.errorreporting

import com.bugsnag.android.Bugsnag
import com.bugsnag.android.ErrorType
import com.margelo.nitro.renderer.AndroidHost
import com.bugsnag.android.BreadcrumbType as BugsnagBreadcrumbType
import com.bugsnag.android.Severity as BugsnagSeverity

/** Carries a JavaScript error into Bugsnag; its JVM frames are replaced by the JavaScript ones. */
private class JavaScriptError(message: String) : RuntimeException(message)

class HybridNativeErrorReporting : HybridNativeErrorReportingSpec() {
  companion object : HybridNativeErrorReportingSpec.Companion {
    override val isStarted: Boolean
      get() = Bugsnag.isStarted()

    override fun start(apiKey: String) {
      // A JS reload runs start again; Bugsnag must only start once per process.
      if (Bugsnag.isStarted()) return
      Bugsnag.start(AndroidHost.context.applicationContext, apiKey)
    }

    override fun notify(report: ErrorReport) {
      Bugsnag.notify(JavaScriptError(report.message)) { event ->
        event.isUnhandled = report.unhandled
        event.severity = report.severity.toBugsnag()
        report.context?.let { event.context = it }
        report.metadata?.let { event.addMetadata("details", it) }
        event.errors.firstOrNull()?.let { error ->
          error.errorClass = report.errorClass
          error.errorMessage = report.message
          error.type = ErrorType.REACTNATIVEJS
          error.stacktrace.clear()
          for (frame in report.stacktrace) {
            error.addStackframe(frame.method, frame.file, 0).apply {
              lineNumber = frame.lineNumber?.toLong()
              columnNumber = frame.columnNumber?.toLong()
            }
          }
        }
        true
      }
    }

    override fun leaveBreadcrumb(message: String, type: BreadcrumbType, metadata: Map<String, String>?) {
      Bugsnag.leaveBreadcrumb(message, metadata, type.toBugsnag())
    }

    override fun setUser(id: String?, email: String?, name: String?) {
      Bugsnag.setUser(id, email, name)
    }

    override fun setContext(context: String?) {
      Bugsnag.setContext(context)
    }
  }
}

private fun Severity.toBugsnag() =
  when (this) {
    Severity.ERROR -> BugsnagSeverity.ERROR
    Severity.WARNING -> BugsnagSeverity.WARNING
    Severity.INFO -> BugsnagSeverity.INFO
  }

private fun BreadcrumbType.toBugsnag() =
  when (this) {
    BreadcrumbType.MANUAL -> BugsnagBreadcrumbType.MANUAL
    BreadcrumbType.NAVIGATION -> BugsnagBreadcrumbType.NAVIGATION
    BreadcrumbType.LOG -> BugsnagBreadcrumbType.LOG
    BreadcrumbType.ERROR -> BugsnagBreadcrumbType.ERROR
  }
