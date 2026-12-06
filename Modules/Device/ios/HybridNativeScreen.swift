internal import NitroModules
internal import UIKit

final class HybridNativeScreen: HybridNativeScreenSpec {
  static func getBrightness() throws -> Double {
    Double(UIScreen.main.brightness)
  }

  static func setBrightness(value: Double) throws {
    UIScreen.main.brightness = CGFloat(min(max(value, 0), 1))
  }

  static func setKeepAwake(enabled: Bool) throws {
    UIApplication.shared.isIdleTimerDisabled = enabled
  }

  /// Needs `UIViewControllerBasedStatusBarAppearance = NO` in Info.plist.
  static func setStatusBarStyle(style: StatusBarStyle) throws {
    let next: UIStatusBarStyle =
      switch style {
      case .auto: .default
      case .light: .lightContent
      case .dark: .darkContent
      }
    UIApplication.shared.setStatusBarStyle(next, animated: true)
  }
}
