internal import CoreMotion
internal import Foundation
internal import NitroModules

final class HybridNativeMotion: HybridNativeMotionSpec {
  private static let manager = CMMotionManager()

  static var isDeviceMotionAvailable: Bool { manager.isDeviceMotionAvailable }
  static var isAccelerometerAvailable: Bool { manager.isAccelerometerAvailable }

  /// Matches expo-sensors' DeviceMotion `rotation`: beta = pitch, gamma = roll, in radians.
  static func setDeviceMotionListener(
    intervalMs: Double, listener: (any Callback<(Double, Double), Void>)?
  ) throws {
    manager.stopDeviceMotionUpdates()
    guard let listener, manager.isDeviceMotionAvailable else { return }
    manager.deviceMotionUpdateInterval = intervalMs / 1000
    manager.startDeviceMotionUpdates(to: .main) { motion, _ in
      guard let attitude = motion?.attitude else { return }
      listener.callAndForget(attitude.pitch, attitude.roll)
    }
  }

  /// Acceleration in g, as expo-sensors' Accelerometer on iOS.
  static func setAccelerometerListener(
    intervalMs: Double, listener: (any Callback<(Double, Double), Void>)?
  ) throws {
    manager.stopAccelerometerUpdates()
    guard let listener, manager.isAccelerometerAvailable else { return }
    manager.accelerometerUpdateInterval = intervalMs / 1000
    manager.startAccelerometerUpdates(to: .main) { data, _ in
      guard let acceleration = data?.acceleration else { return }
      listener.callAndForget(acceleration.x, acceleration.y)
    }
  }
}
