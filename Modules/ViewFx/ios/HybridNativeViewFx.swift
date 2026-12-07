import NitroModules
import NitroUIRenderer
import UIKit

final class HybridNativeViewFx: HybridNativeViewFxSpec {
  static func setTransform(view: any HybridViewSpec, matrix: [Double]) throws {
    guard matrix.count == 16, matrix.allSatisfy(\.isFinite) else {
      throw RuntimeError("setTransform expects 16 finite numbers.")
    }
    let m = matrix.map { CGFloat($0) }
    // Same element order as React Native's `transform: [{ matrix }]` on iOS.
    view.view.layer.transform = CATransform3D(
      m11: m[0], m12: m[1], m13: m[2], m14: m[3],
      m21: m[4], m22: m[5], m23: m[6], m24: m[7],
      m31: m[8], m32: m[9], m33: m[10], m34: m[11],
      m41: m[12], m42: m[13], m43: m[14], m44: m[15])
  }

  static func resetTransform(view: any HybridViewSpec) throws {
    view.view.layer.transform = CATransform3DIdentity
  }

  static func setZIndex(view: any HybridViewSpec, zIndex: Double) throws {
    view.view.layer.zPosition = CGFloat(zIndex)
  }

  static func setFontWeight(view: any HybridViewSpec, weight: FontWeightName) throws {
    let target = view.view
    let uiWeight = weight.uiFontWeight
    if let label = target as? UILabel {
      let size = label.font?.pointSize ?? 17
      let font = UIFont.systemFont(ofSize: size, weight: uiWeight)
      if let text = label.attributedText, text.length > 0 {
        let next = NSMutableAttributedString(attributedString: text)
        next.addAttribute(.font, value: font, range: NSRange(location: 0, length: next.length))
        label.attributedText = next
      }
      label.font = font
    } else if let field = target as? UITextField {
      field.font = UIFont.systemFont(ofSize: field.font?.pointSize ?? 17, weight: uiWeight)
    } else if let textView = target as? UITextView {
      textView.font = UIFont.systemFont(ofSize: textView.font?.pointSize ?? 17, weight: uiWeight)
    }
  }

  static func styleTextInput(input: any HybridTextInputSpec, style: TextInputStyle) throws {
    let target = input.view
    if let field = target as? UITextField {
      let size = style.fontSize.map { CGFloat($0) } ?? field.font?.pointSize ?? 17
      field.font = UIFont.systemFont(ofSize: size, weight: (style.fontWeight ?? .regular).uiFontWeight)
      if let color = style.color { field.textColor = UIColor(rgba: UInt32(color)) }
      if let color = style.selectionColor { field.tintColor = UIColor(rgba: UInt32(color)) }
      if let align = style.textAlign { field.textAlignment = align.nsTextAlignment }
      if let keyboard = style.keyboardType { field.keyboardType = keyboard == .url ? .URL : .default }
      if let capitalize = style.autoCapitalize {
        field.autocapitalizationType = capitalize == .none ? .none : .sentences
      }
      if let correct = style.autoCorrect { field.autocorrectionType = correct ? .yes : .no }
      if let color = style.placeholderColor, let placeholder = field.placeholder {
        field.attributedPlaceholder = NSAttributedString(
          string: placeholder,
          attributes: [.foregroundColor: UIColor(rgba: UInt32(color)), .font: field.font as Any])
      }
    } else if let textView = target as? UITextView {
      let size = style.fontSize.map { CGFloat($0) } ?? textView.font?.pointSize ?? 17
      textView.font = UIFont.systemFont(ofSize: size, weight: (style.fontWeight ?? .regular).uiFontWeight)
      if let color = style.color { textView.textColor = UIColor(rgba: UInt32(color)) }
      if let color = style.selectionColor { textView.tintColor = UIColor(rgba: UInt32(color)) }
      if let align = style.textAlign { textView.textAlignment = align.nsTextAlignment }
      if let keyboard = style.keyboardType { textView.keyboardType = keyboard == .url ? .URL : .default }
      if let capitalize = style.autoCapitalize {
        textView.autocapitalizationType = capitalize == .none ? .none : .sentences
      }
      if let correct = style.autoCorrect { textView.autocorrectionType = correct ? .yes : .no }
    }
  }

  static func styleTabBar(style: TabBarStyle) throws {
    guard let tabBar = findTabBarController()?.tabBar else { return }
    // The bar's material and default item colors follow its trait, which otherwise tracks the system.
    tabBar.overrideUserInterfaceStyle = style.dark ? .dark : .light
    let appearance = UITabBarAppearance()
    appearance.configureWithOpaqueBackground()
    appearance.backgroundColor = UIColor(rgba: UInt32(style.backgroundColor))
    appearance.shadowColor = .clear
    let inactive = UIColor(rgba: UInt32(style.inactiveTintColor))
    for item in [
      appearance.stackedLayoutAppearance, appearance.inlineLayoutAppearance, appearance.compactInlineLayoutAppearance,
    ] {
      item.normal.iconColor = inactive
      item.normal.titleTextAttributes = [.foregroundColor: inactive]
    }
    tabBar.standardAppearance = appearance
    tabBar.scrollEdgeAppearance = appearance
    tabBar.tintColor = UIColor(rgba: UInt32(style.tintColor))
    tabBar.unselectedItemTintColor = inactive
  }

  private static func findTabBarController() -> UITabBarController? {
    let windows = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }.flatMap(\.windows)
    for window in windows {
      if let found = window.rootViewController.flatMap(search) { return found }
    }
    return nil
  }

  private static func search(_ controller: UIViewController) -> UITabBarController? {
    if let tabs = controller as? UITabBarController { return tabs }
    for child in controller.children {
      if let found = search(child) { return found }
    }
    return nil
  }
}

extension FontWeightName {
  var uiFontWeight: UIFont.Weight {
    switch self {
    case .light: .light
    case .regular: .regular
    case .medium: .medium
    case .semibold: .semibold
    case .bold: .bold
    }
  }
}

extension InputTextAlign {
  var nsTextAlignment: NSTextAlignment {
    switch self {
    case .left: .left
    case .center: .center
    case .right: .right
    }
  }
}
