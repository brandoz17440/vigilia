import UIKit

/// The skies behind the widgets. The page draws them to match the theme and figure picked in the app; until it has, the ones that come with the app are used.
enum SkyArt {
    private static let folder = Roster.file?.deletingLastPathComponent()
    private static func file(_ name: String) -> URL? { folder?.appendingPathComponent("sky-\(name).jpg") }
    private static let names = ["dawn", "day", "dusk", "night"].flatMap { [$0 + "-tall", $0 + "-wide"] }

    /// Which look the saved skies were drawn for
    static var key: String { UserDefaults.standard.string(forKey: "art") ?? "" }
    static func save(_ pictures: [String: String], key: String) -> Bool {
        let all = names.compactMap { n in pictures[n].flatMap { Data(base64Encoded: $0) }.map { (n, $0) } }
        guard all.count == names.count, all.allSatisfy({ UIImage(data: $0.1) != nil }) else { return false }
        for (n, d) in all { guard let f = file(n), (try? d.write(to: f, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])) != nil else { return false } }
        UserDefaults.standard.set(key, forKey: "art")
        return true
    }
    static func clear() {
        for n in names { if let f = file(n) { try? FileManager.default.removeItem(at: f) } }
        UserDefaults.standard.removeObject(forKey: "art")
    }

    /// The same hours the app's sky keeps
    static func phase(at date: Date) -> String {
        let c = Roster.calendar.dateComponents([.hour, .minute], from: date), h = Double(c.hour ?? 12) + Double(c.minute ?? 0) / 60
        return h < 5 || h >= 19.5 ? "night" : h < 7.5 ? "dawn" : h < 17 ? "day" : "dusk"
    }
    static func changes(on day: Date) -> [Date] {
        [(5, 0), (7, 30), (17, 0), (19, 30)].compactMap { Roster.calendar.date(bySettingHour: $0.0, minute: $0.1, second: 0, of: day) }
    }
    static func image(at date: Date, wide: Bool) -> UIImage? {
        let n = phase(at: date) + (wide ? "-wide" : "-tall")
        if let f = file(n), let i = UIImage(contentsOfFile: f.path) { return i }
        return Bundle.main.url(forResource: "sky-" + n, withExtension: "jpg").flatMap { UIImage(contentsOfFile: $0.path) }
    }
}
