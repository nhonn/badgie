internal import NitroModules
internal import UIKit

final class HybridNativeDialogs: HybridNativeDialogsSpec {
  static func alert(title: String, message: String?, buttons: [AlertButton], cancelable: Bool) throws
    -> any Promise<Double>
  {
    let promise: any Promise<Double> = .pending()
    guard let presenter = topViewController() else {
      throw RuntimeError("No view controller can present the alert.")
    }
    let alert = UIAlertController(title: title, message: message, preferredStyle: .alert)
    let entries = buttons.isEmpty ? [AlertButton(text: "OK", style: nil)] : buttons
    for (index, button) in entries.enumerated() {
      let style: UIAlertAction.Style =
        switch button.style {
        case .cancel: .cancel
        case .destructive: .destructive
        default: .default
        }
      alert.addAction(UIAlertAction(title: button.text, style: style) { _ in
        promise.resolve(result: Double(index))
      })
    }
    presenter.present(alert, animated: true)
    return promise
  }
}
