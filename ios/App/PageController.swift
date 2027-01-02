import SafariServices
import UIKit
import UniformTypeIdentifiers
import WebKit
import WidgetKit

/// Shows the calendar, which lives in the app's own bundle, and does for it what a web page can't: purchases, reminders, widgets, photos and sharing.
/// Nothing here talks to a server of ours. There isn't one.
final class PageController: UIViewController, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandlerWithReply {
    private static let home = URL(string: "vigilia://app/index.html")!
    static let fileType = UTType(exportedAs: "io.github.brandoz17440.vigilia.roster", conformingTo: .json)
    private(set) var web: WKWebView!
    private var ready = false
    private var waitingFile: String?
    private var waitingTheme: String?
    private var lightBar = false
    private let tick = UISelectionFeedbackGenerator()
    private var notePicker: NotePicker?
    private var picked: ((Any?, String?) -> Void)?       // the page's question that a picker is answering

    override var preferredStatusBarStyle: UIStatusBarStyle { lightBar ? .lightContent : .darkContent }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(named: "Launch")
        let c = WKWebViewConfiguration()
        c.setURLSchemeHandler(BundledFiles(), forURLScheme: "vigilia")
        c.dataDetectorTypes = []
        c.userContentController.addScriptMessageHandler(Weak(self), contentWorld: .page, name: "app")
        web = WKWebView(frame: view.bounds, configuration: c)
        web.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        web.isOpaque = false
        web.backgroundColor = .clear
        web.scrollView.backgroundColor = .clear
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.scrollView.showsHorizontalScrollIndicator = false
        web.allowsLinkPreview = false
        web.navigationDelegate = self
        web.uiDelegate = self
        #if DEBUG
        web.isInspectable = true
        #endif
        view.addSubview(web)
        NotificationCenter.default.addObserver(forName: UIContentSizeCategory.didChangeNotification, object: nil, queue: .main) { [weak self] _ in
            guard let self else { return }
            self.tell("window.Vigilia.text(n)", ["n": self.textScale])
        }
        Shop.shared.changed = { [weak self] on in self?.tell("window.Vigilia.plus(on)", ["on": on]) }
        load()
    }

    /// Loads the page with everything it needs to draw the calendar straight away.
    private func load(at screen: String? = nil, still: Bool = false) {
        ready = false
        let info = Bundle.main.infoDictionary ?? [:]
        let version = "\(info["CFBundleShortVersionString"] ?? "") (\(info["CFBundleVersion"] ?? ""))"
        var boot: [String: Any] = ["saved": SavedItems.shared.items, "plus": Shop.shared.plus, "version": version, "photo": BackgroundPhoto.stamp, "icon": UIApplication.shared.alternateIconName ?? "", "art": SkyArt.key]
        boot["tester"] = false
        boot["text"] = textScale
        boot["still"] = still
        #if TESTER
        boot["tester"] = true
        #endif
        let json = (try? JSONSerialization.data(withJSONObject: boot)).flatMap { String(data: $0, encoding: .utf8) } ?? "{}"
        let u = web.configuration.userContentController
        u.removeAllUserScripts()
        #if DEBUG
        if let c = TestSetup.clock { u.addUserScript(WKUserScript(source: c, injectionTime: .atDocumentStart, forMainFrameOnly: true)) }
        #endif
        u.addUserScript(WKUserScript(source: "window.__boot=\(json);", injectionTime: .atDocumentStart, forMainFrameOnly: true))
        var home = Self.home
        if let s = screen, let u = URL(string: Self.home.absoluteString + "#" + s) { home = u }
        #if DEBUG
        if let h = TestSetup.value("hash"), let u = URL(string: home.absoluteString + "#" + h) { home = u }
        if let js = TestSetup.value("js") { runWhenReady(js) }
        #endif
        web.load(URLRequest(url: home))
    }
    // iOS ends a web view's process when memory runs short. Start it again from what was saved, on the same screen.
    // Twice within a minute means this phone is struggling, so the second time the sky keeps still until Vigilia is next opened
    private var ended = Date.distantPast
    private var screen: String?   // which one is showing, as the page tells it
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        let again = Date().timeIntervalSince(ended) < 60
        ended = Date()
        load(at: screen, still: again)
    }

    #if DEBUG
    private func runWhenReady(_ js: String, after wait: Double = 4) {   // a slow Mac can take longer than that to draw the page
        DispatchQueue.main.asyncAfter(deadline: .now() + wait) { if self.ready { self.tell(js) } else { self.runWhenReady(js, after: 1) } }
    }
    #endif
    /// The text size picked in the iPhone's settings, where 1 is the usual one
    private var textScale: Double { Double(UIFontMetrics(forTextStyle: .body).scaledValue(for: 100) / 100) }
    private func tell(_ code: String, _ args: [String: Any] = [:]) {
        guard ready else { return }
        web.callAsyncJavaScript(code, arguments: args, in: nil, in: .page)
    }
    func resume() {
        tell("window.Vigilia.resume()")
        Task { @MainActor in
            await Shop.shared.refresh()
            // Say it again even if nothing changed: Apple's answer can arrive while the page is still loading and can't hear it
            tell("window.Vigilia.plus(on)", ["on": Shop.shared.plus])
            tell("window.Vigilia.notify(ok)", ["ok": await Reminders.allowed()])
        }
    }

    // MARK: files opened from Messages, Mail or Files

    func open(_ url: URL) {
        if url.scheme == "vigilia-theme" {   // the page checks the code and asks before using any of it
            guard let code = url.fragment, code.count < 6000 else { return }
            if ready { tell("window.Vigilia.theme(c)", ["c": code]) } else { waitingTheme = code }
            return
        }
        guard url.isFileURL else { return }
        Self.read(url) { text in if self.ready { self.tell("window.Vigilia.file(t)", ["t": text ?? ""]) } else { self.waitingFile = text ?? "" } }
    }
    /// Reads away from the screen's own thread: a backup with pictures in it can be large
    private static func read(_ url: URL, _ done: @escaping (String?) -> Void) {
        let scoped = url.startAccessingSecurityScopedResource()
        DispatchQueue.global(qos: .userInitiated).async {
            var text: String?
            if let size = try? url.resourceValues(forKeys: [.fileSizeKey]).fileSize, size < 400_000_000, let d = try? Data(contentsOf: url) { text = NotePictures.unpack(d) }
            if scoped { url.stopAccessingSecurityScopedResource() }
            DispatchQueue.main.async { done(text) }
        }
    }

    // MARK: links out

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = action.request.url, url.scheme != "vigilia" else { return decisionHandler(.allow) }
        decisionHandler(.cancel)
        if url.scheme == "https" { present(SFSafariViewController(url: url), animated: true) }
    }

    // MARK: what the page asks for

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage, replyHandler reply: @escaping (Any?, String?) -> Void) {
        guard message.frameInfo.isMainFrame, message.frameInfo.request.url?.scheme == "vigilia", let m = message.body as? [String: Any], let kind = m["t"] as? String else { return reply(nil, "Not allowed") }
        switch kind {
        case "ready":
            ready = true
            reply(true, nil)
            if let f = waitingFile { waitingFile = nil; tell("window.Vigilia.file(t)", ["t": f]) }
            if let c = waitingTheme { waitingTheme = nil; tell("window.Vigilia.theme(c)", ["c": c]) }
            resume()
        case "save":
            if let k = m["k"] as? String, let v = m["v"] as? String { SavedItems.shared.set(k, v) }
            reply(true, nil)
        case "roster": takeRoster(m); reply(true, nil)
        case "art":
            guard let k = m["key"] as? String, let p = m["pics"] as? [String: String] else { return reply(false, nil) }
            let saved = SkyArt.save(p, key: k)
            if saved { WidgetCenter.shared.reloadAllTimelines() }
            reply(saved, nil)
        case "screen": screen = m["v"] as? String; reply(true, nil)
        case "tick": tick.selectionChanged(); reply(true, nil)
        case "bar":
            lightBar = m["light"] as? Bool ?? false
            if let h = m["bg"] as? String { view.backgroundColor = UIColor(hex: h) }
            UIView.animate(withDuration: 0.2) { self.setNeedsStatusBarAppearanceUpdate() }
            reply(true, nil)
        case "price": Task { reply(await Shop.shared.price(), nil) }
        case "buy": Task { reply(await Shop.shared.buy(), nil) }
        #if TESTER
        case "tester": Task { await Shop.shared.pretend(m["on"] as? Bool ?? false); reply(Shop.shared.plus, nil) }
        #endif
        case "restore": Task { reply(await Shop.shared.restore(), nil) }
        case "notify": Task { reply(await Reminders.allow(), nil) }
        case "settings":
            if let u = URL(string: UIApplication.openNotificationSettingsURLString) { UIApplication.shared.open(u) }
            reply(true, nil)
        case "app-settings":
            if let u = URL(string: UIApplication.openSettingsURLString) { UIApplication.shared.open(u) }
            reply(true, nil)
        case "cal-on": RosterCalendar.turnOn { reply($0.rawValue, nil) }
        case "cal-off": RosterCalendar.turnOff(); reply(true, nil)
        case "cal":
            guard let list = m["events"] as? [[String: Any]] else { return reply(RosterCalendar.Answer.fail.rawValue, nil) }
            RosterCalendar.update(list.compactMap(RosterCalendar.Entry.init)) { reply($0.rawValue, nil) }
        case "icon":
            let n = m["name"] as? String ?? ""
            UIApplication.shared.setAlternateIconName(n.isEmpty ? nil : n) { e in DispatchQueue.main.async { reply(e == nil, nil) } }
        case "file":
            guard let s = m["text"] as? String, let n = m["name"] as? String else { return reply(false, nil) }
            share(n, Data(s.utf8), reply)
        case "image":
            guard let s = m["data"] as? String, let n = m["name"] as? String, let d = Data(base64Encoded: s) else { return reply(nil, "No picture") }
            share(n, d, reply)
        case "backup":
            guard let s = m["text"] as? String, let n = m["name"] as? String else { return reply(false, nil) }
            let ids = m["ids"] as? [String] ?? []
            DispatchQueue.global(qos: .userInitiated).async { let d = NotePictures.pack(s, ids); DispatchQueue.main.async { self.share(n, d, reply) } }
        case "note-pick": pickNotePictures(m["max"] as? Int ?? 1, reply)
        case "note-show": showNotePictures(m["ids"] as? [String] ?? [], m["i"] as? Int ?? 0); reply(true, nil)
        case "note-keep":
            let used = Set(m["ids"] as? [String] ?? [])
            DispatchQueue.global(qos: .utility).async { NotePictures.keep(used) }
            reply(true, nil)
        case "open": pickFile(reply)
        case "photo": pickPhoto(reply)
        case "photo-set":   // the background that came with a theme
            guard let s = m["data"] as? String, s.count < 8_000_000, let d = Data(base64Encoded: s) else { return reply(-1, nil) }
            DispatchQueue.global(qos: .userInitiated).async {
                let v = UIImage(data: d).map(BackgroundPhoto.save) ?? -1
                DispatchQueue.main.async { reply(v, nil) }
            }
        case "photo-clear": BackgroundPhoto.clear(); reply(true, nil)
        default: reply(nil, "Unknown")
        }
    }

    /// Passes the roster to the widgets and plans the reminders.
    private func takeRoster(_ m: [String: Any]) {
        guard let json = m["json"] as? String, let roster = try? JSONDecoder().decode(Roster.self, from: Data(json.utf8)) else { return }
        if let f = Roster.file, roster != Roster.load() {
            try? Data(json.utf8).write(to: f, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
            WidgetCenter.shared.reloadAllTimelines()
        }
        Reminders.apply(roster, on: m["on"] as? Bool ?? false, lead: m["lead"] as? Int ?? 120)
    }

    private func share(_ name: String, _ data: Data, _ reply: @escaping (Any?, String?) -> Void) {
        let url = FileManager.default.temporaryDirectory.appendingPathComponent((name as NSString).lastPathComponent)
        do { try data.write(to: url, options: .atomic) } catch { return reply(nil, "Couldn’t write the file") }
        let s = UIActivityViewController(activityItems: [url], applicationActivities: nil)
        s.completionWithItemsHandler = { _, done, _, _ in reply(done, nil); try? FileManager.default.removeItem(at: url) }
        s.popoverPresentationController?.sourceView = view
        s.popoverPresentationController?.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.maxY - 80, width: 1, height: 1)
        present(s, animated: true)
    }
    private func pickFile(_ reply: @escaping (Any?, String?) -> Void) {
        answer(nil)
        picked = reply
        let p = UIDocumentPickerViewController(forOpeningContentTypes: [Self.fileType, .json, .plainText])
        p.delegate = self
        present(p, animated: true)
    }
    private func pickPhoto(_ reply: @escaping (Any?, String?) -> Void) {
        answer(nil)
        picked = reply
        // Apple's own picker: the app sees only the photo chosen, so it needs no access to the library
        let p = UIImagePickerController()
        p.sourceType = .photoLibrary
        p.mediaTypes = [UTType.image.identifier]
        p.delegate = self
        p.presentationController?.delegate = self
        present(p, animated: true)
    }
    private func pickNotePictures(_ most: Int, _ reply: @escaping (Any?, String?) -> Void) {
        answer(nil)
        picked = reply
        let p = NotePicker(most) { [weak self] ids, failed in self?.notePicker = nil; self?.answer(["ids": ids, "failed": failed] as [String: Any]) }
        notePicker = p
        present(p.screen, animated: true)
    }
    private func showNotePictures(_ ids: [String], _ index: Int) {
        let there = ids.filter { NotePictures.valid($0) && FileManager.default.fileExists(atPath: NotePictures.file($0).path) }
        guard !there.isEmpty else { return }
        present(PictureViewer(there.map(NotePictures.file), at: index), animated: true)
    }
    fileprivate func answer(_ v: Any?) { let r = picked; picked = nil; r?(v, nil) }
}

extension PageController: UIDocumentPickerDelegate {
    func documentPicker(_ p: UIDocumentPickerViewController, didPickDocumentsAt urls: [URL]) {
        guard let u = urls.first else { return answer(nil) }
        Self.read(u) { self.answer($0 ?? "") }
    }
    func documentPickerWasCancelled(_ p: UIDocumentPickerViewController) { answer(nil) }
}
extension PageController: UIImagePickerControllerDelegate, UINavigationControllerDelegate, UIAdaptivePresentationControllerDelegate {
    func imagePickerController(_ p: UIImagePickerController, didFinishPickingMediaWithInfo info: [UIImagePickerController.InfoKey: Any]) {
        p.dismiss(animated: true)
        guard let image = info[.originalImage] as? UIImage else { return answer(-1) }
        DispatchQueue.global(qos: .userInitiated).async {
            let v = BackgroundPhoto.save(image)
            DispatchQueue.main.async { self.answer(v) }
        }
    }
    func imagePickerControllerDidCancel(_ p: UIImagePickerController) { p.dismiss(animated: true); answer(0) }
    func presentationControllerDidDismiss(_ c: UIPresentationController) { answer(0) }
}

/// The content controller holds its handler strongly; this keeps the two from holding each other.
private final class Weak: NSObject, WKScriptMessageHandlerWithReply {
    private weak var target: PageController?
    init(_ t: PageController) { target = t }
    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage, replyHandler r: @escaping (Any?, String?) -> Void) {
        guard let target else { return r(nil, "Closed") }
        target.userContentController(c, didReceive: m, replyHandler: r)
    }
}
extension UIColor {
    convenience init?(hex: String) {
        guard hex.count == 7, let v = Int(hex.dropFirst(), radix: 16) else { return nil }
        self.init(red: CGFloat(v >> 16 & 255) / 255, green: CGFloat(v >> 8 & 255) / 255, blue: CGFloat(v & 255) / 255, alpha: 1)
    }
}
