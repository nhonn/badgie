internal import Bugsnag
internal import Foundation
internal import NitroModules

final class HybridNativeErrorReporting: HybridNativeErrorReportingSpec {
  static var isStarted: Bool { Bugsnag.isStarted() }

  static func start(apiKey: String) throws {
    // A JS reload runs start again; Bugsnag must only start once per process.
    if Bugsnag.isStarted() { return }
    Bugsnag.start(withApiKey: apiKey)
  }

  static func notify(report: ErrorReport) throws {
    let exception = NSException(name: NSExceptionName(report.errorClass), reason: report.message)
    Bugsnag.notify(exception) { event in
      event.unhandled = report.unhandled
      event.severity = BSGSeverity(report.severity)
      if let context = report.context { event.context = context }
      if let metadata = report.metadata { event.addMetadata(metadata, section: "details") }
      // Replace the native frames of this call with the JavaScript error and its frames.
      if let error = event.errors.first {
        error.errorClass = report.errorClass
        error.errorMessage = report.message
        error.type = .reactNativeJs
        error.stacktrace = report.stacktrace.map(stackframe)
      }
      return true
    }
  }

  static func leaveBreadcrumb(message: String, type: BreadcrumbType, metadata: [String: String]?) throws {
    Bugsnag.leaveBreadcrumb(message, metadata: metadata, type: BSGBreadcrumbType(type))
  }

  static func setUser(id: String?, email: String?, name: String?) throws {
    Bugsnag.setUser(id, withEmail: email, andName: name)
  }

  static func setContext(context: String?) throws {
    Bugsnag.setContext(context)
  }
}

private func stackframe(_ frame: StackFrame) -> BugsnagStackframe {
  let stackframe = BugsnagStackframe()
  stackframe.method = frame.method
  stackframe.file = frame.file
  stackframe.lineNumber = frame.lineNumber.map { NSNumber(value: Int($0)) }
  stackframe.columnNumber = frame.columnNumber.map { NSNumber(value: Int($0)) }
  return stackframe
}

extension BSGSeverity {
  fileprivate init(_ severity: Severity) {
    self =
      switch severity {
      case .error: .error
      case .warning: .warning
      case .info: .info
      }
  }
}

extension BSGBreadcrumbType {
  fileprivate init(_ type: BreadcrumbType) {
    self =
      switch type {
      case .manual: .manual
      case .navigation: .navigation
      case .log: .log
      case .error: .error
      }
  }
}
