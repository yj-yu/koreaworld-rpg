import Foundation

let shipped = "https://yj-yu.github.io/koreaworld-rpg"
for path in ["", "/", "/?lang=ko", "/index.html?gl=1", "/webgpu.html?lang=en#test"] {
    precondition(GameSite.isGame(URL(string: shipped + path)))
}
for wrong in [
    "http://yj-yu.github.io/koreaworld-rpg/",
    "https://yj-yu.github.io/other/",
    "https://yj-yu.github.io/koreaworld-rpg-extra/",
    "https://yj-yu.github.io/koreaworld-rpg/project/",
    "https://yj-yu.github.io:8443/koreaworld-rpg/",
    "https://yj-yu.github.io.example.org/koreaworld-rpg/",
    "https://example.org@yj-yu.github.io/koreaworld-rpg/",
    "file:///koreaworld-rpg/index.html",
    "data:text/plain,Hello",
    "about:blank"
] {
    precondition(!GameSite.isGame(URL(string: wrong)))
}
precondition(!GameSite.isGame(nil))
precondition(GameSite.launchURL(for: nil) == GameSite.home)
precondition(GameSite.launchURL(for: "unknown") == GameSite.home)
let light = GameSite.launchURL(for: GameSite.lightAction)
precondition(GameSite.isGame(light))
precondition(light.absoluteString == shipped + "/?lite=1")
precondition(GameSite.home.absoluteString == shipped + "/")
precondition(GameSite.isExport(URL(string: "blob:https://yj-yu.github.io/uuid")!))
precondition(!GameSite.isExport(URL(string: "blob:https://example.org/uuid")!))
precondition(!GameSite.isExport(GameSite.home))
precondition(GameSite.isExport(URL(string: "data:image/png;base64,AA==")!))
precondition(GameSite.fileName("../../seoul.png") == "seoul.png")
precondition(GameSite.fileName(".") == "KO-OP")
precondition(GameSite.fileName("..") == "KO-OP")
precondition(GameSite.fileName(".hidden") == "KO-OP")
precondition(GameSite.fileName("사진.jpg") == "사진.jpg")
precondition(GameSite.fileName("a:b.json") == "a_b.json")
print("KO-OP start, renderer switch, external links and file names passed")
