internal import NitroModules
internal import UIKit

final class HybridNativeHaptics: HybridNativeHapticsSpec {
  static func impactLight() throws {
    let generator = UIImpactFeedbackGenerator(style: .light)
    generator.prepare()
    generator.impactOccurred()
  }

  static func selection() throws {
    let generator = UISelectionFeedbackGenerator()
    generator.prepare()
    generator.selectionChanged()
  }

  static func notifySuccess() throws {
    let generator = UINotificationFeedbackGenerator()
    generator.prepare()
    generator.notificationOccurred(.success)
  }
}
