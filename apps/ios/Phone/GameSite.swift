import Foundation

enum GameSite {
    static let home = URL(string: "https://yj-yu.github.io/koreaworld-rpg/")!

    static let lightAction = "koop.light"
    static let lightHome = home.appending(queryItems: [URLQueryItem(name: "lite", value: "1")])

    // A Home Screen action applies to this launch only. The game retains the player's preset.
    static func launchURL(for shortcut: String?) -> URL {
        shortcut == lightAction ? lightHome : home
    }

    static func isGame(_ url: URL?) -> Bool {
        guard let url, url.scheme?.lowercased() == "https", url.host?.lowercased() == home.host,
              url.user == nil, url.password == nil, url.port == nil || url.port == 443 else { return false }
        let root = "/koreaworld-rpg"
        return [root, root + "/", root + "/index.html", root + "/webgpu.html"].contains(url.path)
    }

    static func isExport(_ url: URL) -> Bool {
        switch url.scheme?.lowercased() {
        case "blob": return url.absoluteString.hasPrefix("blob:https://yj-yu.github.io/")
        case "data": return true
        default: return false
        }
    }

    static func fileName(_ suggested: String) -> String {
        let name = (suggested as NSString).lastPathComponent
        let blocked = CharacterSet.controlCharacters.union(CharacterSet(charactersIn: "/\\:"))
        let safe = name.components(separatedBy: blocked).joined(separator: "_")
        return safe.isEmpty || safe.hasPrefix(".") || safe.utf8.count > 200 ? "KO-OP" : safe
    }
}
