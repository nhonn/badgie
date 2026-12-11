internal import Foundation
internal import NitroModules
internal import UIKit

final class HybridNativeApp: HybridNativeAppSpec {
  private static var observers: [NSObjectProtocol] = []
  private static var appStateListener: (any Callback<AppStateStatus, Void>)?
  private static var reduceMotionListener: (any Callback<Bool, Void>)?

  static var version: String {
    Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String ?? ""
  }

  static var buildNumber: String {
    Bundle.main.object(forInfoDictionaryKey: "CFBundleVersion") as? String ?? ""
  }

  static var languageCode: String {
    let identifier = Locale.preferredLanguages.first ?? "en"
    return Locale(identifier: identifier).language.languageCode?.identifier ?? "en"
  }

  static func randomUUID() throws -> String {
    UUID().uuidString.lowercased()
  }

  static var appState: AppStateStatus {
    switch UIApplication.shared.applicationState {
    case .active: .active
    case .background: .background
    default: .inactive
    }
  }

  static func setAppStateListener(listener: (any Callback<AppStateStatus, Void>)?) throws {
    appStateListener = listener
    observeIfNeeded()
  }

  static var isReduceMotionEnabled: Bool { UIAccessibility.isReduceMotionEnabled }

  static func setReduceMotionListener(listener: (any Callback<Bool, Void>)?) throws {
    reduceMotionListener = listener
    observeIfNeeded()
  }

  static func takeInitialURL() throws -> String? {
    IncomingLinks.takeInitial()
  }

  static func setURLListener(listener: (any Callback<String, Void>)?) throws {
    IncomingLinks.setListener(listener.map { listener in { url in listener.callAndForget(url) } })
  }

  static func openURL(url: String) throws -> any Promise<Void> {
    guard let target = URL(string: url) else { throw RuntimeError("\(url) is not a valid URL.") }
    let promise: any Promise<Void> = .pending()
    UIApplication.shared.open(target) { opened in
      if opened { promise.resolve() } else { promise.reject(error: RuntimeError("No app could open \(url).")) }
    }
    return promise
  }

  private static func observeIfNeeded() {
    guard observers.isEmpty else { return }
    let center = NotificationCenter.default
    let states: [(Notification.Name, AppStateStatus)] = [
      (UIApplication.didBecomeActiveNotification, .active),
      (UIApplication.willResignActiveNotification, .inactive),
      (UIApplication.didEnterBackgroundNotification, .background),
    ]
    for (name, state) in states {
      observers.append(center.addObserver(forName: name, object: nil, queue: .main) { _ in
        appStateListener?.callAndForget(state)
      })
    }
    observers.append(
      center.addObserver(forName: UIAccessibility.reduceMotionStatusDidChangeNotification, object: nil, queue: .main) {
        _ in
        reduceMotionListener?.callAndForget(UIAccessibility.isReduceMotionEnabled)
      })
  }
}

/// Deep links handed over by the app's scene delegate, which cannot import this C++-interop module:
/// it stores the launch URL in `UserDefaults` (`badgie.initialURL`) and posts later ones as `BadgieIncomingURL`
/// notifications whose object is the URL string.
enum IncomingLinks {
  private static let initialKey = "badgie.initialURL"
  private static let notification = Notification.Name("BadgieIncomingURL")
  private static var observer: NSObjectProtocol?

  static func takeInitial() -> String? {
    let defaults = UserDefaults.standard
    let value = defaults.string(forKey: initialKey)
    defaults.removeObject(forKey: initialKey)
    return value
  }

  static func setListener(_ listener: ((String) -> Void)?) {
    if let observer { NotificationCenter.default.removeObserver(observer) }
    observer = listener.map { listener in
      NotificationCenter.default.addObserver(forName: notification, object: nil, queue: .main) { note in
        if let url = note.object as? String { listener(url) }
      }
    }
  }
}
