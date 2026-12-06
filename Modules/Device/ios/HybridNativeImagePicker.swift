internal import AVFoundation
internal import Foundation
internal import NitroModules
internal import UIKit

final class HybridNativeImagePicker: HybridNativeImagePickerSpec {
  /// Keeps the delegate alive while the picker is on screen.
  private static var session: PickerSession?

  static func pick(options: PickOptions) throws -> any Promise<PickResult> {
    let promise: any Promise<PickResult> = .pending()
    switch options.source {
    case .library:
      present(options, promise)
    case .camera:
      guard UIImagePickerController.isSourceTypeAvailable(.camera) else {
        promise.resolve(result: PickResult(status: .denied, path: nil))
        return promise
      }
      AVCaptureDevice.requestAccess(for: .video) { granted in
        DispatchQueue.main.async {
          if granted {
            present(options, promise)
          } else {
            promise.resolve(result: PickResult(status: .denied, path: nil))
          }
        }
      }
    }
    return promise
  }

  private static func present(_ options: PickOptions, _ promise: any Promise<PickResult>) {
    guard let presenter = topViewController() else {
      promise.reject(error: RuntimeError("No view controller can present the image picker."))
      return
    }
    let picker = UIImagePickerController()
    picker.sourceType = options.source == .camera ? .camera : .photoLibrary
    picker.mediaTypes = ["public.image"]
    picker.allowsEditing = true
    let session = PickerSession(options: options) { result in
      self.session = nil
      promise.resolve(result: result)
    }
    self.session = session
    picker.delegate = session
    picker.presentationController?.delegate = session
    presenter.present(picker, animated: true)
  }
}

private final class PickerSession: NSObject, UIImagePickerControllerDelegate, UINavigationControllerDelegate,
  UIAdaptivePresentationControllerDelegate
{
  private let options: PickOptions
  private var finish: ((PickResult) -> Void)?

  init(options: PickOptions, finish: @escaping (PickResult) -> Void) {
    self.options = options
    self.finish = finish
  }

  func imagePickerController(
    _ picker: UIImagePickerController, didFinishPickingMediaWithInfo info: [UIImagePickerController.InfoKey: Any]
  ) {
    let image = (info[.editedImage] as? UIImage) ?? (info[.originalImage] as? UIImage)
    let options = options
    picker.dismiss(animated: true)
    guard let image else {
      complete(PickResult(status: .cancelled, path: nil))
      return
    }
    DispatchQueue.global(qos: .userInitiated).async {
      let path = Self.write(image, options)
      DispatchQueue.main.async {
        self.complete(PickResult(status: path == nil ? .cancelled : .picked, path: path))
      }
    }
  }

  func imagePickerControllerDidCancel(_ picker: UIImagePickerController) {
    picker.dismiss(animated: true)
    complete(PickResult(status: .cancelled, path: nil))
  }

  func presentationControllerDidDismiss(_ presentationController: UIPresentationController) {
    complete(PickResult(status: .cancelled, path: nil))
  }

  private func complete(_ result: PickResult) {
    finish?(result)
    finish = nil
  }

  private static func write(_ image: UIImage, _ options: PickOptions) -> String? {
    let longest = max(image.size.width, image.size.height)
    let factor = min(1, CGFloat(options.maxSide) / max(longest, 1))
    let size = CGSize(width: (image.size.width * factor).rounded(), height: (image.size.height * factor).rounded())
    let format = UIGraphicsImageRendererFormat.default()
    format.scale = 1
    let scaled = UIGraphicsImageRenderer(size: size, format: format).image { _ in
      image.draw(in: CGRect(origin: .zero, size: size))
    }
    guard let data = scaled.jpegData(compressionQuality: CGFloat(options.quality)) else { return nil }
    let url = URL(fileURLWithPath: NSTemporaryDirectory()).appendingPathComponent("\(UUID().uuidString).jpg")
    do {
      try data.write(to: url)
      return url.path
    } catch {
      return nil
    }
  }
}
