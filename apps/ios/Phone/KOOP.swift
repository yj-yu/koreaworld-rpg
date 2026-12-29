import UIKit
import WebKit

@main
final class AppDelegate: UIResponder, UIApplicationDelegate {
    func application(_ application: UIApplication,
                     didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        application.shortcutItems = [UIApplicationShortcutItem(
            type: GameSite.lightAction, localizedTitle: NSLocalizedString("light", comment: ""),
            localizedSubtitle: nil, icon: UIApplicationShortcutIcon(type: .play), userInfo: nil
        )]
        return true
    }
}

final class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options: UIScene.ConnectionOptions) {
        guard let screen = scene as? UIWindowScene else { return }
        let window = UIWindow(windowScene: screen)
        window.rootViewController = GameViewController(shortcut: options.shortcutItem?.type)
        self.window = window
        window.makeKeyAndVisible()
    }

    func windowScene(_ windowScene: UIWindowScene, performActionFor shortcutItem: UIApplicationShortcutItem,
                     completionHandler: @escaping (Bool) -> Void) {
        guard shortcutItem.type == GameSite.lightAction,
              let game = window?.rootViewController as? GameViewController else {
            return completionHandler(false)
        }
        completionHandler(game.offerLightStart())
    }

    func sceneDidBecomeActive(_ scene: UIScene) {
        UIApplication.shared.isIdleTimerDisabled = true
        (window?.rootViewController as? GameViewController)?.showRecovery()
    }

    func sceneWillResignActive(_ scene: UIScene) {
        UIApplication.shared.isIdleTimerDisabled = false
    }
}

final class GameViewController: UIViewController {
    let web: WKWebView
    private let loading = UIActivityIndicatorView(style: .large)
    private var recovery: UIAlertController?
    private var lightPrompt: UIAlertController?
    private var waitingForSheet = false
    private var pendingStart: UUID?
    private var startURL: URL
    var exports: [ObjectIdentifier: URL] = [:]

    override var prefersStatusBarHidden: Bool { true }
    override var preferredScreenEdgesDeferringSystemGestures: UIRectEdge { [.bottom, .left, .right] }

    init(shortcut: String?) {
        startURL = GameSite.launchURL(for: shortcut)
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .default()
        config.defaultWebpagePreferences.preferredContentMode = .mobile
        config.allowsInlineMediaPlayback = true
        web = WKWebView(frame: .zero, configuration: config)
        super.init(nibName: nil, bundle: nil)
    }

    required init?(coder: NSCoder) { fatalError() }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(named: "Launch")
        web.isOpaque = false
        web.backgroundColor = .clear
        web.navigationDelegate = self
        web.uiDelegate = self
        web.allowsBackForwardNavigationGestures = false
        // The game applies the safe area itself and handles simultaneous touch input.
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.scrollView.bounces = false
        web.scrollView.isScrollEnabled = false
        web.frame = view.bounds
        web.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        view.addSubview(web)
        loading.color = .white
        loading.isUserInteractionEnabled = false
        loading.center = view.center
        loading.autoresizingMask = [.flexibleLeftMargin, .flexibleRightMargin, .flexibleTopMargin, .flexibleBottomMargin]
        view.addSubview(loading)
        openGame(at: startURL)
    }

    private func openGame(at url: URL) {
        pendingStart = nil
        lightPrompt = nil
        recovery = nil
        startURL = url
        loading.startAnimating()
        web.load(URLRequest(url: url))
    }

    private func lightStart() -> UIAlertAction {
        UIAlertAction(title: NSLocalizedString("light", comment: ""), style: .default) { [weak self] _ in
            self?.openGame(at: GameSite.lightHome)
        }
    }

    private func finishStart(_ id: UUID) {
        guard pendingStart == id else { return }
        openGame(at: GameSite.lightHome)
    }

    private func restartLight() {
        lightPrompt = nil
        guard recovery == nil, GameSite.isGame(web.url) else {
            return openGame(at: GameSite.lightHome)
        }
        let id = UUID()
        pendingStart = id
        // A stuck web process may not answer. Only the first callback can start the new page.
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.6) { [weak self] in self?.finishStart(id) }
        web.evaluateJavaScript(GameSite.preservePlace) { [weak self] _, _ in self?.finishStart(id) }
    }

    // A shortcut on a running game must give the player a chance to keep the current session.
    func offerLightStart() -> Bool {
        if pendingStart != nil { return false }
        if recovery != nil || lightPrompt != nil { showRecovery(); return true }
        guard presentedViewController == nil else { return false }
        let panel = UIAlertController(title: "KO-OP", message: NSLocalizedString("restart", comment: ""), preferredStyle: .alert)
        panel.addAction(UIAlertAction(title: NSLocalizedString("light", comment: ""), style: .default) { [weak self] _ in
            self?.restartLight()
        })
        panel.addAction(UIAlertAction(title: NSLocalizedString("cancel", comment: ""), style: .cancel) { [weak self] _ in
            self?.lightPrompt = nil
            self?.showRecovery()
        })
        lightPrompt = panel
        showRecovery()
        return true
    }

    private func retry(_ key: String) {
        loading.stopAnimating()
        guard recovery == nil else { return }
        let panel = UIAlertController(title: "KO-OP", message: NSLocalizedString(key, comment: ""), preferredStyle: .alert)
        panel.addAction(UIAlertAction(title: NSLocalizedString("retry", comment: ""), style: .default) { [weak self] _ in
            guard let self else { return }
            self.openGame(at: self.startURL)
        })
        if startURL != GameSite.lightHome { panel.addAction(lightStart()) }
        panel.addAction(UIAlertAction(title: NSLocalizedString("browser", comment: ""), style: .default) { [weak self] _ in
            // Keep a way back into the game when returning from the browser.
            guard let self else { return }
            UIApplication.shared.open(self.startURL) { [weak self] _ in self?.showRecovery() }
        })
        recovery = panel
        showRecovery()
    }

    func showRecovery() {
        guard pendingStart == nil, let panel = lightPrompt ?? recovery,
              viewIfLoaded?.window?.windowScene?.activationState == .foregroundActive else { return }
        // A failure can arrive behind a JavaScript dialog, a share sheet or the restart prompt.
        if let other = presentedViewController {
            guard other !== panel || other.isBeingDismissed, !waitingForSheet else { return }
            waitingForSheet = true
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.4) { [weak self] in
                self?.waitingForSheet = false
                self?.showRecovery()
            }
            return
        }
        present(panel, animated: true)
    }

    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        showRecovery()
    }
}

extension GameViewController: WKNavigationDelegate {
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = action.request.url else { return decisionHandler(.cancel) }
        if action.shouldPerformDownload {
            let trusted = action.sourceFrame.isMainFrame && GameSite.isGame(web.url)
            return decisionHandler(trusted && GameSite.isExport(url) ? .download : .cancel)
        }
        if action.targetFrame?.isMainFrame == true && GameSite.isGame(url) {
            return decisionHandler(.allow)
        }
        // Keep links out of the running game and only follow a deliberate tap.
        decisionHandler(.cancel)
        if action.sourceFrame.isMainFrame && action.navigationType == .linkActivated &&
            url.scheme?.lowercased() == "https" && GameSite.isGame(web.url) {
            UIApplication.shared.open(url)
        }
    }

    func webView(_ webView: WKWebView, decidePolicyFor response: WKNavigationResponse,
                 decisionHandler: @escaping (WKNavigationResponsePolicy) -> Void) {
        if response.isForMainFrame, let http = response.response as? HTTPURLResponse,
           http.statusCode >= 400 {
            decisionHandler(.cancel)
            retry("connection")
        } else {
            decisionHandler(.allow)
        }
    }

    func webView(_ webView: WKWebView, didCommit navigation: WKNavigation!) {
        loading.stopAnimating()
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        if (error as NSError).code != NSURLErrorCancelled { retry("connection") }
    }

    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        if (error as NSError).code != NSURLErrorCancelled { retry("connection") }
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        retry("memory")
    }
}
