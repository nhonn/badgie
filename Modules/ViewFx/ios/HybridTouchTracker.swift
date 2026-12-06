import NitroModules
import NitroUIRenderer
import UIKit
import UIKit.UIGestureRecognizerSubclass

/// Lets the observers run next to every other recognizer without ever winning a touch.
private final class PassiveDelegate: NSObject, UIGestureRecognizerDelegate {
  static let shared = PassiveDelegate()

  func gestureRecognizer(
    _ gestureRecognizer: UIGestureRecognizer,
    shouldRecognizeSimultaneouslyWith otherGestureRecognizer: UIGestureRecognizer
  ) -> Bool {
    true
  }
}

/// Reports touches but stays `.possible`, then fails, so it never claims or cancels them.
private final class TouchObserver: UIGestureRecognizer {
  var onEvent: ((TouchPhase, UIEvent?) -> Void)?
  private var active = Set<UITouch>()

  override init(target: Any?, action: Selector?) {
    super.init(target: target, action: action)
    cancelsTouchesInView = false
    delaysTouchesBegan = false
    delaysTouchesEnded = false
    delegate = PassiveDelegate.shared
  }

  var pointerCount: Int { active.count }

  override func touchesBegan(_ touches: Set<UITouch>, with event: UIEvent) {
    let first = active.isEmpty
    active.formUnion(touches)
    onEvent?(first ? .began : .moved, event)
  }

  override func touchesMoved(_ touches: Set<UITouch>, with event: UIEvent) {
    onEvent?(.moved, event)
  }

  override func touchesEnded(_ touches: Set<UITouch>, with event: UIEvent) {
    active.subtract(touches)
    if active.isEmpty {
      onEvent?(.ended, event)
      state = .failed
    } else {
      onEvent?(.moved, event)
    }
  }

  override func touchesCancelled(_ touches: Set<UITouch>, with event: UIEvent) {
    active.subtract(touches)
    if active.isEmpty {
      onEvent?(.cancelled, event)
      state = .failed
    }
  }

  override func reset() {
    active.removeAll()
    super.reset()
  }
}

final class HybridTouchTracker: HybridTouchTrackerSpec {
  private let observer = TouchObserver(target: nil, action: nil)
  private weak var attached: UIView?
  var onTouch: (any Callback<TouchEvent, Void>)?

  var isEnabled: Bool {
    get { observer.isEnabled }
    set { observer.isEnabled = newValue }
  }

  override init() throws {
    try super.init()
    observer.onEvent = { [weak self] phase, event in self?.emit(phase, event) }
  }

  func attach(view: any HybridViewSpec) throws {
    try detach()
    let target = view.view
    target.addGestureRecognizer(observer)
    attached = target
  }

  func detach() throws {
    attached?.removeGestureRecognizer(observer)
    attached = nil
  }

  private func emit(_ phase: TouchPhase, _ event: UIEvent?) {
    guard let onTouch, let view = attached else { return }
    let local = observer.location(in: view)
    let window = observer.location(in: nil)
    onTouch.callAndForget(
      TouchEvent(
        phase: phase,
        x: Double(local.x),
        y: Double(local.y),
        windowX: Double(window.x),
        windowY: Double(window.y),
        timestamp: (event?.timestamp ?? ProcessInfo.processInfo.systemUptime) * 1000,
        pointerCount: Double(max(observer.pointerCount, phase == .ended || phase == .cancelled ? 0 : 1))))
  }

  deinit {
    attached?.removeGestureRecognizer(observer)
  }
}

/// UIKit target-action needs an Objective-C object; hybrid objects are pure Swift.
private final class ActionTarget: NSObject {
  var block: (() -> Void)?
  @objc func fire() { block?() }
}

final class HybridPinchTracker: HybridPinchTrackerSpec {
  private let recognizer = UIPinchGestureRecognizer()
  private let target = ActionTarget()
  private weak var attached: UIView?
  var onPinch: (any Callback<PinchEvent, Void>)?

  var isEnabled: Bool {
    get { recognizer.isEnabled }
    set { recognizer.isEnabled = newValue }
  }

  override init() throws {
    try super.init()
    recognizer.cancelsTouchesInView = false
    recognizer.delaysTouchesEnded = false
    recognizer.delegate = PassiveDelegate.shared
    target.block = { [weak self] in self?.handle() }
    recognizer.addTarget(target, action: #selector(ActionTarget.fire))
  }

  func attach(view: any HybridViewSpec) throws {
    try detach()
    let target = view.view
    target.addGestureRecognizer(recognizer)
    attached = target
  }

  func detach() throws {
    attached?.removeGestureRecognizer(recognizer)
    attached = nil
  }

  private func handle() {
    guard let onPinch, let view = attached else { return }
    let phase: TouchPhase
    switch recognizer.state {
    case .began: phase = .began
    case .changed: phase = .moved
    case .ended: phase = .ended
    case .cancelled, .failed: phase = .cancelled
    default: return
    }
    let focal = recognizer.numberOfTouches > 0 ? recognizer.location(in: view) : .zero
    onPinch.callAndForget(
      PinchEvent(phase: phase, scale: Double(recognizer.scale), focalX: Double(focal.x), focalY: Double(focal.y)))
  }

  deinit {
    attached?.removeGestureRecognizer(recognizer)
  }
}
