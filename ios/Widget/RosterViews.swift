import SwiftUI
import WidgetKit

struct Moment: TimelineEntry { let date: Date; let roster: Roster? }

extension Color {
    init(css: String) {
        let v = Int(css.dropFirst(), radix: 16) ?? 0
        self.init(.sRGB, red: Double(v >> 16 & 255) / 255, green: Double(v >> 8 & 255) / 255, blue: Double(v & 255) / 255)
    }
}

/// A shift in its own colour. A day off is only its number, as on the calendar. When the Home Screen is tinted, colour gives way to a light fill so the words stay readable.
private struct Tile: ViewModifier {
    @Environment(\.widgetRenderingMode) private var mode
    let kind: Roster.Kind?
    var radius: CGFloat = 8
    func body(content: Content) -> some View {
        let shape = RoundedRectangle(cornerRadius: radius, style: .continuous)
        if let k = kind, !k.color.isEmpty {
            if mode == .fullColor { content.foregroundStyle(Color(css: k.ink)).background(Color(css: k.color), in: shape) }
            else { content.foregroundStyle(.primary).background(.primary.opacity(0.22), in: shape) }
        } else { content.foregroundStyle(.primary) }
    }
}

/// What sits behind a widget: the app's sky, and under it a page with a rounded top for the wider two. The Simple look has neither.
struct Backdrop: View {
    static let band: CGFloat = 92, page: CGFloat = 74
    let entry: Moment
    let family: WidgetFamily
    var body: some View {
        if entry.roster?.plain == true { Rectangle().fill(.background) }
        else if family == .systemMedium || family == .systemLarge {
            ZStack(alignment: .top) {
                Rectangle().fill(.background)
                sky(wide: true).frame(maxWidth: .infinity, alignment: .trailing).frame(height: Self.band).clipped()
                UnevenRoundedRectangle(topLeadingRadius: 20, topTrailingRadius: 20, style: .continuous).fill(.background).padding(.top, Self.page)
            }
        } else { sky(wide: false).frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .trailing).clipped() }
    }
    @ViewBuilder private func sky(wide: Bool) -> some View {
        if let i = SkyArt.image(at: entry.date, wide: wide) { Image(uiImage: i).resizable().aspectRatio(contentMode: .fill) }
        else { LinearGradient(colors: [Color(css: "#1c4a86"), Color(css: "#356fa8")], startPoint: .top, endPoint: .bottom) }
    }
}

struct RosterView: View {
    @Environment(\.showsWidgetContainerBackground) private var hasBackdrop
    let entry: Moment
    let family: WidgetFamily
    private var cal: Calendar { Roster.calendar }
    /// White over the sky, and the system's own colour where iOS takes the sky away, as in StandBy and on a tinted Home Screen
    private var over: Color { hasBackdrop && entry.roster?.plain != true ? .white : .primary }

    var body: some View {
        if let r = entry.roster, !r.who.isEmpty, r.days.contains(where: { $0 >= 0 }) {
            switch family {
            case .systemMedium: week(r)
            case .systemLarge: month(r)
            case .accessoryRectangular: lockWide(r)
            case .accessoryCircular: lockRound(r)
            case .accessoryInline: Text(headline(r))
            default: today(r)
            }
        } else if family == .accessoryInline { Text("Set up Vigilia") }
        else {
            let home = family == .systemSmall || family == .systemMedium || family == .systemLarge
            VStack(alignment: home ? .leading : .center, spacing: 3) {
                Text("Vigilia").font(home ? display(26) : .headline)
                if family != .accessoryCircular { Text("Open the app to set up your roster.").font(.caption).multilineTextAlignment(home ? .leading : .center) }
            }
            .foregroundStyle(home ? AnyShapeStyle(over) : AnyShapeStyle(.primary))
            .frame(maxWidth: home ? .infinity : nil, maxHeight: home ? .infinity : nil, alignment: .topLeading)
        }
    }

    /// The lettering picked in the app
    private func display(_ size: CGFloat) -> Font {
        switch entry.roster?.font ?? "signal" {
        case "signal": .custom("BarlowCondensed-Bold", fixedSize: size)
        case "sage", "serif": .system(size: size * 0.84, weight: .semibold, design: .serif)
        case "rounded": .system(size: size * 0.8, weight: .bold, design: .rounded)
        case "mono": .system(size: size * 0.74, weight: .bold, design: .monospaced)
        default: .system(size: size * 0.8, weight: .bold)
        }
    }
    private func dayName(_ d: Date) -> String {
        if cal.isDate(d, inSameDayAs: entry.date) { return "Today" }
        if let t = cal.date(byAdding: .day, value: 1, to: entry.date), cal.isDate(d, inSameDayAs: t) { return "Tomorrow" }
        return d.formatted(.dateTime.weekday(.abbreviated).day())
    }
    private func next(_ r: Roster) -> Roster.Shift? { r.upcoming(after: entry.date, limit: 1).first }
    /// One line for the Lock Screen: what's on now, or what's next
    private func headline(_ r: Roster) -> String {
        if let c = r.current(at: entry.date) { return "\(c.kind.name) until \(c.kind.times.suffix(4))" }
        if let n = next(r) { return "\(n.kind.name) \(n.kind.starts) \(dayName(n.day).lowercased() == "today" ? "today" : dayName(n.day))" }
        return r.kind(on: entry.date)?.name ?? "No roster"
    }
    /// The words at the top, the same as the app's: what you're on, or what today holds, then what's next
    private func words(_ r: Roster) -> (label: String, title: String, detail: String, more: String) {
        let k = r.kind(on: entry.date), n = next(r)
        let then = n.map { "Next: \($0.kind.name), \(low(dayName($0.day))) \($0.kind.starts)" } ?? "Nothing rostered after this"
        if let c = r.current(at: entry.date), c.end != nil { return ("On now", c.kind.shiftName, "Until \(c.kind.times.suffix(4))", then) }
        if let n, cal.isDate(n.day, inSameDayAs: entry.date) { return ("Later today", n.kind.shiftName, n.kind.times, "") }
        guard let k else { return ("Today", "Nothing set", then, "") }
        if k.off { return ("Today", k.name == "Off" ? "Day off" : k.name, then, "") }
        if k.start.isEmpty { return ("Today", k.shiftName, then, "") }
        return n.map { ("Next up", $0.kind.shiftName, "\(dayName($0.day)) \($0.kind.starts)", "") } ?? ("Today", "Done for today", "", "")
    }
    private func low(_ s: String) -> String { ["Today", "Tomorrow"].contains(s) ? s.lowercased() : s }

    // MARK: small

    private func today(_ r: Roster) -> some View {
        let w = words(r)
        return VStack(alignment: .leading, spacing: 1) {
            HStack(spacing: 5) {
                if r.plain == true, let c = (r.current(at: entry.date)?.kind ?? r.kind(on: entry.date))?.color, !c.isEmpty { RoundedRectangle(cornerRadius: 3).fill(Color(css: c)).frame(width: 10, height: 10) }
                Text(w.label).font(.system(size: 12, weight: .semibold)).opacity(0.92)
            }
            Text(w.title).font(display(28)).lineLimit(1).minimumScaleFactor(0.55).widgetAccentable()
            Text(w.detail).font(.system(size: 13, weight: .medium)).monospacedDigit().lineLimit(2).frame(maxWidth: w.more.isEmpty ? 104 : .infinity, alignment: .leading)
            if !w.more.isEmpty { Text(w.more).font(.system(size: 11.5)).monospacedDigit().lineLimit(2).opacity(0.92).frame(maxWidth: 88, alignment: .leading).padding(.top, 2) }
        }
        .minimumScaleFactor(0.8).foregroundStyle(over)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }

    /// The top of the medium and large widgets
    private func top(_ r: Roster) -> some View {
        let w = words(r)
        return VStack(alignment: .leading, spacing: 0) {
            HStack(spacing: 5) {
                Text(w.label).fontWeight(.semibold)
                Text(w.detail).monospacedDigit().lineLimit(1).minimumScaleFactor(0.8)
            }.font(.system(size: 12)).opacity(0.94)
            Text(w.title).font(display(27)).lineLimit(1).minimumScaleFactor(0.6).widgetAccentable()
        }
        .foregroundStyle(over).padding(.trailing, 84)
        .frame(maxWidth: .infinity, alignment: .leading).frame(height: 46, alignment: .top)
    }

    // MARK: medium

    private func week(_ r: Roster) -> some View {
        VStack(spacing: 0) {
            top(r)
            Spacer(minLength: 20)
            HStack(spacing: 4) {
                ForEach(0..<7, id: \.self) { i in
                    let d = cal.date(byAdding: .day, value: i, to: entry.date) ?? entry.date, k = r.kind(on: d)
                    VStack(spacing: 3) {
                        Text(d.formatted(.dateTime.weekday(.abbreviated))).font(.system(size: 10.5, weight: i == 0 ? .bold : .medium)).foregroundStyle(i == 0 ? .primary : .secondary)
                        cell(d, k, 17, start: true).frame(height: 52).modifier(Tile(kind: k, radius: 11))
                    }
                }
            }
        }
    }
    private func cell(_ d: Date, _ k: Roster.Kind?, _ size: CGFloat, start: Bool) -> some View {
        let day = d.formatted(.dateTime.day()), shift = k.map { !$0.color.isEmpty } ?? false
        return VStack(spacing: -1) {
            Text(day).font(.system(size: shift ? 10.5 : 14, weight: .medium)).opacity(k == nil ? 0.5 : 1)
            if shift {
                Text(k?.label ?? "").font(display(size)).lineLimit(1).minimumScaleFactor(0.45)
                if start { Text(k?.starts ?? "").font(.system(size: 9.5)).monospacedDigit().lineLimit(1).minimumScaleFactor(0.7) }
            }
        }
        .padding(.horizontal, 1).frame(maxWidth: .infinity, maxHeight: .infinity)
    }

    // MARK: large

    private func month(_ r: Roster) -> some View {
        let first = cal.date(from: cal.dateComponents([.year, .month], from: entry.date)) ?? entry.date
        let count = cal.range(of: .day, in: .month, for: first)?.count ?? 30
        let lead = (cal.component(.weekday, from: first) - 1 - r.weekStart + 7) % 7, rows = (lead + count + 6) / 7
        let names = ["S", "M", "T", "W", "T", "F", "S"]
        return VStack(spacing: 0) {
            top(r)
            HStack(alignment: .firstTextBaseline, spacing: 5) {
                Text(first.formatted(.dateTime.month(.wide))).font(display(20))
                Text(first.formatted(.dateTime.year())).font(display(20)).foregroundStyle(.secondary)
                Spacer()
            }.padding(.top, 26).padding(.bottom, 5)
            HStack(spacing: 4) { ForEach(0..<7, id: \.self) { i in Text(names[(r.weekStart + i) % 7]).font(.system(size: 10.5, weight: .semibold)).foregroundStyle(.secondary).frame(maxWidth: .infinity) } }.padding(.bottom, 4)
            VStack(spacing: 4) {
                ForEach(0..<rows, id: \.self) { w in
                    HStack(spacing: 4) {
                        ForEach(0..<7, id: \.self) { i in
                            let n = w * 7 + i - lead
                            if n >= 0, n < count, let d = cal.date(byAdding: .day, value: n, to: first) {
                                let k = r.kind(on: d), now = cal.isDate(d, inSameDayAs: entry.date)
                                cell(d, k, 16, start: false).modifier(Tile(kind: k, radius: 9))
                                    .overlay { if now { RoundedRectangle(cornerRadius: 11, style: .continuous).strokeBorder(.primary, lineWidth: 1.8).padding(-2.5) } }
                            } else { Color.clear.frame(maxWidth: .infinity, maxHeight: .infinity) }
                        }
                    }
                }
            }
        }
    }

    // MARK: Lock Screen

    private func lockWide(_ r: Roster) -> some View {
        let c = r.current(at: entry.date), n = next(r)
        return VStack(alignment: .leading, spacing: 1) {
            Text(c != nil ? "On now" : n.map { "Next shift · " + dayName($0.day) } ?? "Vigilia").font(.caption2.weight(.semibold)).foregroundStyle(.secondary)
            Text((c ?? n)?.kind.name ?? "No shifts ahead").font(.headline).lineLimit(1).minimumScaleFactor(0.7).widgetAccentable()
            Text((c ?? n)?.kind.times ?? "").font(.subheadline).monospacedDigit().lineLimit(1)
        }.frame(maxWidth: .infinity, alignment: .leading)
    }
    private func lockRound(_ r: Roster) -> some View {
        let k = r.kind(on: entry.date)
        return ZStack {
            AccessoryWidgetBackground()
            VStack(spacing: -1) {
                Text(k?.label ?? "–").font(.system(size: 20, weight: .bold)).lineLimit(1).minimumScaleFactor(0.5).widgetAccentable()
                if let s = k?.starts, !s.isEmpty { Text(s).font(.system(size: 11, weight: .medium)).monospacedDigit() }
            }.padding(4)
        }
    }
}
