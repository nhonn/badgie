internal import UIKit

/// The view controller that should present modal UI: the key window's root, followed through its presentations.
func topViewController() -> UIViewController? {
  let scenes = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
  let window =
    scenes.flatMap(\.windows).first(where: \.isKeyWindow)
    ?? scenes.first?.windows.first
  var controller = window?.rootViewController
  while let presented = controller?.presentedViewController, !presented.isBeingDismissed {
    controller = presented
  }
  return controller
}
