import UIKit

/// Pictures people add to their notes: smaller copies kept in the app, without the original's location or other details.
/// The page only knows their names. A picture that no note has used for a week is cleared out, which leaves Undo plenty of time.
enum NotePictures {
    static let folder: URL = {
        let dir = SavedItems.folder.appendingPathComponent("notes", isDirectory: true)
        try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        return dir
    }()
    static func valid(_ id: String) -> Bool { id.range(of: "^[a-z0-9]{8,40}$", options: .regularExpression) != nil }
    static func file(_ id: String) -> URL { folder.appendingPathComponent(id + ".jpg") }

    static func save(_ image: UIImage) -> String? {
        let id = UUID().uuidString.lowercased().replacingOccurrences(of: "-", with: "")
        guard let d = image.smaller(most: 1600, quality: 0.75), (try? d.write(to: file(id), options: .atomic)) != nil else { return nil }
        return id
    }
    static func keep(_ used: Set<String>, now: Date = .now) {
        for f in (try? FileManager.default.contentsOfDirectory(at: folder, includingPropertiesForKeys: [.contentModificationDateKey])) ?? [] {
            if used.contains(f.deletingPathExtension().lastPathComponent) { try? FileManager.default.setAttributes([.modificationDate: now], ofItemAtPath: f.path); continue }
            let since = (try? f.resourceValues(forKeys: [.contentModificationDateKey]))?.contentModificationDate ?? now
            if now.timeIntervalSince(since) > 7 * 86_400 { try? FileManager.default.removeItem(at: f) }
        }
    }

    // MARK: backups. The pictures ride along at the end of the backup, so one file holds everything

    private static let mark = Data(#","pictures":{"#.utf8)
    static func pack(_ json: String, _ ids: [String]) -> Data {
        var out = Data(json.utf8)
        guard out.last == UInt8(ascii: "}") else { return out }
        let found = Set(ids).filter(valid).sorted().compactMap { id in (try? Data(contentsOf: file(id))).map { (id, $0) } }
        guard !found.isEmpty else { return out }
        out.removeLast(); out.append(mark)
        for (i, (id, d)) in found.enumerated() { out.append(Data("\(i == 0 ? "" : ",")\"\(id)\":\"".utf8)); out.append(d.base64EncodedData()); out.append(UInt8(ascii: "\"")) }
        out.append(Data("}}".utf8))
        return out
    }
    /// Puts a backup's pictures away and returns the rest of it for the page to read
    static func unpack(_ data: Data) -> String? {
        guard data.range(of: mark) != nil, var o = try? JSONSerialization.jsonObject(with: data) as? [String: Any], o["app"] as? String == "vigilia", let pictures = o.removeValue(forKey: "pictures") as? [String: String] else {
            return data.count < 5_000_000 ? String(data: data, encoding: .utf8) : nil
        }
        for (id, text) in pictures.prefix(5000) where valid(id) && !FileManager.default.fileExists(atPath: file(id).path) {
            autoreleasepool {
                if let d = Data(base64Encoded: text), d.count < 8_000_000, let image = UIImage(data: d), let clean = image.smaller(most: 1600, quality: 0.8) { try? clean.write(to: file(id), options: .atomic) }
            }
        }
        return (try? JSONSerialization.data(withJSONObject: o)).flatMap { String(data: $0, encoding: .utf8) }
    }
    static func clear() { for f in (try? FileManager.default.contentsOfDirectory(at: folder, includingPropertiesForKeys: nil)) ?? [] { try? FileManager.default.removeItem(at: f) } }
}

extension UIImage {
    /// Redraws the picture no larger than it needs to be. Drawing it again also leaves behind where and when it was taken.
    func smaller(most: CGFloat, quality: CGFloat) -> Data? {
        let w = size.width * scale, h = size.height * scale
        guard w > 0, h > 0 else { return nil }
        let k = min(1, most / max(w, h)), to = CGSize(width: max(1, (w * k).rounded()), height: max(1, (h * k).rounded()))
        let f = UIGraphicsImageRendererFormat(); f.scale = 1; f.opaque = true
        return UIGraphicsImageRenderer(size: to, format: f).image { _ in draw(in: CGRect(origin: .zero, size: to)) }.jpegData(compressionQuality: quality)
    }
}
