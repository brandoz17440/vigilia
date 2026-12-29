import UIKit

/// A note's pictures, full screen: swipe between them, pinch or double-tap to zoom, swipe down or tap the cross to go back.
final class PictureViewer: UIPageViewController, UIPageViewControllerDataSource, UIPageViewControllerDelegate, UIGestureRecognizerDelegate {
    private let files: [URL], first: Int
    private let count = UILabel()

    init(_ files: [URL], at index: Int) {
        self.files = files; first = max(0, min(files.count - 1, index))
        super.init(transitionStyle: .scroll, navigationOrientation: .horizontal, options: [.interPageSpacing: 24])
        modalPresentationStyle = .fullScreen; modalTransitionStyle = .crossDissolve
        overrideUserInterfaceStyle = .dark
    }
    required init?(coder: NSCoder) { fatalError("not used") }
    override var preferredStatusBarStyle: UIStatusBarStyle { .lightContent }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = .black
        dataSource = files.count > 1 ? self : nil; delegate = self
        setViewControllers([Page(files[first], first)], direction: .forward, animated: false)
        count.font = .systemFont(ofSize: 15, weight: .semibold); count.textColor = .white
        let close = round("xmark", "Close picture") { [weak self] in self?.dismiss(animated: true) }
        let share = round("square.and.arrow.up", "Share picture") { [weak self] in self?.share() }
        for v in [close, share, count] { v.translatesAutoresizingMaskIntoConstraints = false; view.addSubview(v) }
        let top = view.safeAreaLayoutGuide
        NSLayoutConstraint.activate([
            close.topAnchor.constraint(equalTo: top.topAnchor, constant: 6), close.trailingAnchor.constraint(equalTo: top.trailingAnchor, constant: -16), close.widthAnchor.constraint(equalToConstant: 44), close.heightAnchor.constraint(equalToConstant: 44),
            share.topAnchor.constraint(equalTo: close.topAnchor), share.leadingAnchor.constraint(equalTo: top.leadingAnchor, constant: 16), share.widthAnchor.constraint(equalToConstant: 44), share.heightAnchor.constraint(equalToConstant: 44),
            count.centerXAnchor.constraint(equalTo: top.centerXAnchor), count.centerYAnchor.constraint(equalTo: close.centerYAnchor)
        ])
        let down = UISwipeGestureRecognizer(target: self, action: #selector(swipedDown)); down.direction = .down; down.delegate = self
        view.addGestureRecognizer(down)
        recount()
    }
    private func round(_ symbol: String, _ label: String, _ tapped: @escaping () -> Void) -> UIButton {
        var c = UIButton.Configuration.filled()
        c.image = UIImage(systemName: symbol, withConfiguration: UIImage.SymbolConfiguration(pointSize: 16, weight: .semibold))
        c.baseBackgroundColor = UIColor(white: 0.2, alpha: 0.85); c.baseForegroundColor = .white; c.cornerStyle = .capsule; c.contentInsets = .zero
        let b = UIButton(configuration: c, primaryAction: UIAction { _ in tapped() }); b.accessibilityLabel = label
        return b
    }
    private var page: Page? { viewControllers?.first as? Page }
    private func recount() { count.text = files.count > 1 ? "\((page?.index ?? 0) + 1) of \(files.count)" : nil }
    private func share() {
        guard let p = page, let image = UIImage(contentsOfFile: files[p.index].path) else { return }
        present(UIActivityViewController(activityItems: [image], applicationActivities: nil), animated: true)
    }
    @objc private func swipedDown() { if page?.zoomed != true { dismiss(animated: true) } }
    func gestureRecognizer(_: UIGestureRecognizer, shouldRecognizeSimultaneouslyWith _: UIGestureRecognizer) -> Bool { true }

    private func leaf(_ i: Int) -> Page? { files.indices.contains(i) ? Page(files[i], i) : nil }
    func pageViewController(_: UIPageViewController, viewControllerBefore v: UIViewController) -> UIViewController? { (v as? Page).flatMap { leaf($0.index - 1) } }
    func pageViewController(_: UIPageViewController, viewControllerAfter v: UIViewController) -> UIViewController? { (v as? Page).flatMap { leaf($0.index + 1) } }
    func pageViewController(_: UIPageViewController, didFinishAnimating _: Bool, previousViewControllers _: [UIViewController], transitionCompleted _: Bool) { recount() }

    private final class Page: UIViewController, UIScrollViewDelegate {
        let index: Int
        private let scroll = UIScrollView(), picture: UIImageView
        var zoomed: Bool { scroll.zoomScale > 1.01 }
        init(_ file: URL, _ index: Int) {
            self.index = index; picture = UIImageView(image: UIImage(contentsOfFile: file.path))
            super.init(nibName: nil, bundle: nil)
        }
        required init?(coder: NSCoder) { fatalError("not used") }
        override func viewDidLoad() {
            super.viewDidLoad()
            scroll.delegate = self; scroll.maximumZoomScale = 5; scroll.contentInsetAdjustmentBehavior = .never
            scroll.showsVerticalScrollIndicator = false; scroll.showsHorizontalScrollIndicator = false
            picture.contentMode = .scaleAspectFit; picture.isAccessibilityElement = true; picture.accessibilityLabel = "Picture \(index + 1)"; picture.accessibilityTraits = .image
            scroll.addSubview(picture); view.addSubview(scroll)
            let twice = UITapGestureRecognizer(target: self, action: #selector(tappedTwice)); twice.numberOfTapsRequired = 2
            scroll.addGestureRecognizer(twice)
        }
        override func viewDidLayoutSubviews() {
            super.viewDidLayoutSubviews()
            guard scroll.frame != view.bounds else { return }
            scroll.zoomScale = 1; scroll.frame = view.bounds; picture.frame = scroll.bounds; scroll.contentSize = scroll.bounds.size
        }
        func viewForZooming(in _: UIScrollView) -> UIView? { picture }
        @objc private func tappedTwice(_ g: UITapGestureRecognizer) {
            if zoomed { scroll.setZoomScale(1, animated: true); return }
            let p = g.location(in: picture), w = scroll.bounds.width / 2.5, h = scroll.bounds.height / 2.5
            scroll.zoom(to: CGRect(x: p.x - w / 2, y: p.y - h / 2, width: w, height: h), animated: true)
        }
    }
}
