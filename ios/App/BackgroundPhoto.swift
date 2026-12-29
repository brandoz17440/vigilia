import UIKit

/// The photo behind the calendar: one smaller copy, kept in the app, without the original's location or other details.
enum BackgroundPhoto {
    static let file = SavedItems.folder.appendingPathComponent("photo.jpg")
    /// When the photo was chosen, or 0 for none. The page uses it to tell a new photo from the old one.
    static var stamp: Int { FileManager.default.fileExists(atPath: file.path) ? UserDefaults.standard.integer(forKey: "photo") : 0 }

    static func save(_ image: UIImage) -> Int {
        guard let d = image.smaller(most: 2000, quality: 0.82), (try? d.write(to: file, options: .atomic)) != nil else { return -1 }
        let now = Int(Date().timeIntervalSince1970)
        UserDefaults.standard.set(now, forKey: "photo")
        return now
    }
    static func clear() { try? FileManager.default.removeItem(at: file) }
}
