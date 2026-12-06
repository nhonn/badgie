import NitroModules
import NitroUIRenderer
import UIKit

final class HybridSwitchView: HybridSwitchViewSpec {
  typealias AllowedChildrenType = Never

  let view = UISwitch()
  let layoutNode = LayoutNode()
  var parentReference: (any HybridViewSpec)?
  var gestureRecognizers: [any HybridGestureRecognizerSpec] = []
  var onValueChange: (any Callback<Bool, Void>)?

  override init() throws {
    try super.init()
    view.addAction(
      UIAction { [weak self] _ in
        guard let self else { return }
        self.onValueChange?.callAndForget(self.view.isOn)
      }, for: .valueChanged)
  }

  var value: Bool {
    get { view.isOn }
    set {
      if view.isOn != newValue { view.setOn(newValue, animated: view.window != nil) }
    }
  }

  var isEnabled: Bool {
    get { view.isEnabled }
    set { view.isEnabled = newValue }
  }

  var onTintColor: Double? {
    didSet { view.onTintColor = onTintColor.map { UIColor(rgba: UInt32($0)) } }
  }
}

final class HybridSpinnerView: HybridSpinnerViewSpec {
  typealias AllowedChildrenType = Never

  let view = UIActivityIndicatorView(style: .medium)
  let layoutNode = LayoutNode()
  var parentReference: (any HybridViewSpec)?
  var gestureRecognizers: [any HybridGestureRecognizerSpec] = []

  override init() throws {
    try super.init()
    view.hidesWhenStopped = false
    view.startAnimating()
  }

  var color: Double? {
    didSet { view.color = color.map { UIColor(rgba: UInt32($0)) } }
  }

  var large: Bool = false {
    didSet { view.style = large ? .large : .medium }
  }
}
