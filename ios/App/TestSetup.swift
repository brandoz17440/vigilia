#if DEBUG
import SwiftUI
import UIKit
import WidgetKit

/// Test builds only; none of this is in the App Store build.
/// `-fresh` starts with nothing saved. `-demo one|two` starts with an example roster, `-withpictures` with pictures on its notes. `-lookjson <json>` sets a style. `-withfilm` lets the opening film play. `-withtips` leaves the first-visit tips to be seen. `-widgets` draws every widget, `-plain` in the Simple look. `-at HHmm` sets the page’s clock.
/// `-withplus` pretends Vigilia Plus is bought. `-hash <screen>` opens a screen, `-js <code>` runs a script once it's open.
enum TestSetup {
    static var plus: Bool { ProcessInfo.processInfo.arguments.contains("-withplus") }
    /// Read by hand: UserDefaults also reads launch arguments, and would mix up options that take no value
    static func value(_ name: String) -> String? {
        let a = ProcessInfo.processInfo.arguments
        guard let i = a.firstIndex(of: "-" + name), i + 1 < a.count else { return nil }
        return a[i + 1]
    }
    /// Moves the page's clock to a time of day, so a photograph can have the sky it needs
    static var clock: String? {
        guard let t = value("at"), t.count == 4, let h = Int(t.prefix(2)), let m = Int(t.suffix(2)) else { return nil }
        return "(()=>{const D=Date,n=new D(),t=new D(n);t.setHours(\(h),\(m),0,0);const by=t-n;window.Date=class extends D{constructor(...a){if(a.length)super(...a);else super(D.now()+by)}static now(){return D.now()+by}}})();"
    }
    static func prepare() {
        let args = ProcessInfo.processInfo.arguments, d = UserDefaults.standard
        if args.contains("-fresh") { SavedItems.shared.replaceAll(args.contains("-withfilm") ? [:] : ["ui": "{\"film\":true}"]); d.removeObject(forKey: "plus"); BackgroundPhoto.clear(); NotePictures.clear(); if args.contains("-widgets") { SkyArt.clear() } }
        if let n = value("demo") {
            var s = ["roster": demo(two: n == "two", pictures: args.contains("-withpictures"))]
            if let l = value("lookjson") { s["look"] = l }
            var ui: [String: Any] = args.contains("-withtips") ? [:] : ["payAsked": true, "tips": ["calendar2", "notes", "compare", "setup", "look2"]]
            if !args.contains("-withfilm") { ui["film"] = true }
            if let u = value("uijson"), let o = try? JSONSerialization.jsonObject(with: Data(u.utf8)) as? [String: Any] { ui.merge(o) { $1 } }
            s["ui"] = String(data: try! JSONSerialization.data(withJSONObject: ui), encoding: .utf8)!
            SavedItems.shared.replaceAll(s)
        }
        if args.contains("-withphoto") { _ = BackgroundPhoto.save(sky()) }
    }
    /// Invented people, and dates that follow today so the pictures always look current
    static func demo(two: Bool, pictures: Bool = false) -> String {
        let cal = Roster.calendar, today = cal.startOfDay(for: .now)
        func key(_ n: Int) -> String { let c = cal.dateComponents([.year, .month, .day], from: cal.date(byAdding: .day, value: n, to: today)!); return String(format: "%04d-%02d-%02d", c.year!, c.month!, c.day!) }
        func type(_ id: String, _ name: String, _ label: String, _ color: String, _ start: String, _ len: Any, off: Bool = false) -> [String: Any] { ["id": id, "name": name, "label": label, "color": color, "start": start, "len": len, "off": off, "leave": off, "rules": [[String: Any]]()] }
        let cycle = ["D", "D", "A", "A", "N", "N", "off", "off", "off", "off"]
        var mine: [String: String] = [:], theirs: [String: String] = [:]
        for n in 19...26 { mine[key(n)] = "AL" }; for n in 22...30 { theirs[key(n)] = "AL" }
        mine[key(2)] = "T"
        var s: [String: Any] = [
            "v": 1, "people": [["id": "a", "name": "Alex"]] + (two ? [["id": "j", "name": "Jordan"]] : []),
            "types": [type("D", "Day", "D", "#2563c9", "07:00", 8), type("A", "Afternoon", "A", "#d9911a", "14:00", 10), type("N", "Night", "N", "#6b42b8", "21:00", 10), type("T", "Training", "T", "#0f8b8d", "08:00", 8), type("AL", "Annual Leave", "AL", "#1f8a52", "", NSNull(), off: true)],
            "patterns": ["a": [["id": "p", "start": key(-41), "slots": cycle]]], "overrides": ["a": mine],
            "notes": [key(3): "Swap with Sam, start 0800", key(8): "Dinner with Jordan"], "settings": ["weekStart": 1, "pay": ["every": 14, "date": key(9), "icon": "💰", "rain": true] as [String: Any]] as [String: Any]
        ]
        if two { s["patterns"] = ["a": [["id": "p", "start": key(-41), "slots": cycle]], "j": [["id": "q", "start": key(-39), "slots": cycle]]]; s["overrides"] = ["a": mine, "j": theirs] }
        if pictures { s["pics"] = [key(3): [sky(), sky(true)].compactMap(NotePictures.save), key(12): [sky(true)].compactMap(NotePictures.save)] }
        return String(data: try! JSONSerialization.data(withJSONObject: s), encoding: .utf8)!
    }
    private static func sky(_ green: Bool = false) -> UIImage {
        UIGraphicsImageRenderer(size: CGSize(width: 1200, height: 2600)).image { c in
            let g = CGGradient(colorsSpace: nil, colors: (green ? ["#0e3b3f", "#3f8a78", "#e9e3b4"] : ["#1b2654", "#c4577a", "#f6b26b"]).map { UIColor(hex: $0)!.cgColor } as CFArray, locations: [0, 0.6, 1])!
            c.cgContext.drawLinearGradient(g, start: .zero, end: CGPoint(x: 0, y: 2600), options: [])
            UIColor(hex: "#fff0d2")!.setFill(); c.cgContext.fillEllipse(in: CGRect(x: 720, y: 1040, width: 260, height: 260))
            let shades = green ? ["#2c6a62", "#174a4c", "#0b2f35"] : ["#8d4a78", "#4c2f68", "#1c1f48"]
            for i in 0..<3 {
                let n = CGFloat(i), y: CGFloat = 1390 + n * 150, p = UIBezierPath()
                p.move(to: CGPoint(x: 0, y: y))
                p.addCurve(to: CGPoint(x: 1200, y: y - 60), controlPoint1: CGPoint(x: 380, y: y - 230 + n * 190), controlPoint2: CGPoint(x: 780, y: y + 170 - n * 200))
                p.addLine(to: CGPoint(x: 1200, y: 2600)); p.addLine(to: CGPoint(x: 0, y: 2600))
                UIColor(hex: shades[i])!.setFill(); p.fill()
            }
        }
    }
    static func root() -> UIViewController? {
        guard ProcessInfo.processInfo.arguments.contains("-widgets") else { return nil }
        return UIHostingController(rootView: Sheet())
    }
    /// Every widget on one sheet, for looking over and for the App Store pictures (ci/store.py cuts them out)
    private struct Sheet: View {
        private var roster: Roster { var r = Roster.example; r.plain = ProcessInfo.processInfo.arguments.contains("-plain"); r.font = TestSetup.value("lettering"); return r }
        func at(_ h: Int, _ m: Int) -> Moment { Moment(date: Roster.calendar.date(bySettingHour: h, minute: m, second: 0, of: .now) ?? .now, roster: roster) }
        func box(_ e: Moment, _ f: WidgetFamily, _ w: CGFloat, _ h: CGFloat) -> some View { RosterView(entry: e, family: f).padding(16).frame(width: w, height: h).background { Backdrop(entry: e, family: f) }.clipShape(RoundedRectangle(cornerRadius: 24, style: .continuous)) }
        var body: some View {
            VStack(spacing: 14) {
                box(at(9, 41), .systemLarge, 364, 382)
                box(at(18, 10), .systemMedium, 364, 170)
                HStack(spacing: 24) { box(at(6, 20), .systemSmall, 170, 170); box(at(22, 40), .systemSmall, 170, 170) }
                HStack(spacing: 18) {
                    RosterView(entry: at(9, 41), family: .accessoryRectangular).frame(width: 160, height: 66)
                    RosterView(entry: at(9, 41), family: .accessoryCircular).frame(width: 66, height: 66)
                    RosterView(entry: at(9, 41), family: .accessoryInline).font(.footnote)
                }.environment(\.colorScheme, .dark).foregroundStyle(.white)
            }.frame(maxWidth: .infinity, maxHeight: .infinity).background(Color(white: 0.4)).ignoresSafeArea()
        }
    }
}
#endif
