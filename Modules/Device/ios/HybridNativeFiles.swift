internal import Foundation
internal import NitroModules

final class HybridNativeFiles: HybridNativeFilesSpec {
  private static var files: FileManager { .default }

  static var documentsDirectory: String {
    files.urls(for: .documentDirectory, in: .userDomainMask)[0].path
  }

  static func exists(path: String) throws -> Bool {
    files.fileExists(atPath: path)
  }

  static func makeDirectory(path: String) throws {
    try files.createDirectory(atPath: path, withIntermediateDirectories: true)
  }

  static func copy(from: String, to: String) throws -> any Promise<Void> {
    let promise: any Promise<Void> = .pending()
    DispatchQueue.global(qos: .userInitiated).async {
      do {
        if FileManager.default.fileExists(atPath: to) {
          try FileManager.default.removeItem(atPath: to)
        }
        try FileManager.default.copyItem(atPath: from, toPath: to)
        promise.resolve()
      } catch {
        promise.reject(error: error)
      }
    }
    return promise
  }

  static func remove(path: String) throws {
    guard files.fileExists(atPath: path) else { return }
    try files.removeItem(atPath: path)
  }

  static func list(directory: String) throws -> [String] {
    (try? files.contentsOfDirectory(atPath: directory)) ?? []
  }

  static func size(path: String) throws -> Double {
    var isDirectory: ObjCBool = false
    guard files.fileExists(atPath: path, isDirectory: &isDirectory) else { return 0 }
    if !isDirectory.boolValue {
      return Double((try? files.attributesOfItem(atPath: path)[.size] as? NSNumber)?.int64Value ?? 0)
    }
    var total: Int64 = 0
    let url = URL(fileURLWithPath: path)
    if let enumerator = files.enumerator(at: url, includingPropertiesForKeys: [.fileSizeKey]) {
      for case let item as URL in enumerator {
        total += Int64((try? item.resourceValues(forKeys: [.fileSizeKey]).fileSize) ?? 0)
      }
    }
    return Double(total)
  }
}
