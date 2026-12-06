import NitroUIRuntime
import UIKit

/// Hands deep links (`badgie://c/<shareId>`) to the Device module's `App.takeInitialURL` / `App.addURLListener`.
final class SceneDelegate: NitroUISceneDelegate {
  override func scene(
    _ scene: UIScene,
    willConnectTo session: UISceneSession,
    options connectionOptions: UIScene.ConnectionOptions
  ) {
    // Stored before JavaScript mounts, which reads it once.
    let defaults = UserDefaults.standard
    if let url = connectionOptions.urlContexts.first?.url {
      defaults.set(url.absoluteString, forKey: "badgie.initialURL")
    } else {
      defaults.removeObject(forKey: "badgie.initialURL")
    }
    super.scene(scene, willConnectTo: session, options: connectionOptions)
  }

  @objc func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
    guard let url = URLContexts.first?.url else { return }
    NotificationCenter.default.post(name: Notification.Name("BadgieIncomingURL"), object: url.absoluteString)
  }
}
