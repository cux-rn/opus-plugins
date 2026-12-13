# Opus official plugins

The official plugin source of [Opus](https://github.com/cux-rn/Opus). Opus has it built in:
*Settings → Plugins → Get Plugins → Refresh*. New plugins start disabled; enable them after
reading the permissions they ask for.

| Plugin | What it does | Permissions |
|---|---|---|
| [LRCLIB Lyrics](plugins/lrclib-lyrics) | Synced lyrics from [LRCLIB](https://lrclib.net), an open lyrics database | network |
| [Audius](plugins/audius-music) | Search and play full tracks from the open [Audius](https://audius.co) network | network |
| [Deezer / Spotify](plugins/deezer-spotify) | Covers, artist pictures and 30-second previews from Deezer's public API; Spotify's official Web API with your own app keys | network, storage |

## What belongs here

This source holds plugins that:

- use **open or official services only**, within their terms (public APIs, or official APIs with
  the user's own keys);
- identify themselves honestly (Opus sends `User-Agent: OpusPlugin/<id>`; do not pretend to be
  a browser);
- contain **no keys, tokens or personal data** (a plugin's `storage.json` is never published);
- never get around paywalls, DRM or encryption. Plugins that decrypt platform-encrypted formats
  (NCM, QMC, KGM, …) are not accepted here or anywhere else in the Opus project.

Plugins that use unofficial service APIs belong in your own source: any https `index.json` can be
added in Opus (see [the plugin guide](https://github.com/cux-rn/Opus/blob/main/docs/PLUGIN_DEVELOPMENT.md#4-publishing-plugins-plugin-sources)).
Opus does not list or review third-party sources.

## Adding or changing a plugin

1. Put the plugin in `plugins/<id>/` (`manifest.json` plus scripts; see the
   [plugin guide](https://github.com/cux-rn/Opus/blob/main/docs/PLUGIN_DEVELOPMENT.md)).
   Raise `version` for every change.
2. Run `python tools/build_index.py` to regenerate `index.json` (it records each file's SHA-256).
3. Open a pull request.

Licensed under the GNU General Public License v3.0 or later, like Opus.

---

## 中文说明

这里是 [Opus](https://github.com/cux-rn/Opus) 的官方插件源，Opus 已经内置：「设置 → 插件 → 获取插件 → 刷新」。新装的插件默认关闭，看过它申请的权限后再启用。

只收：只使用开放或官方服务（并遵守其条款）、如实自报身份、不含任何密钥或个人数据、不绕过付费墙、DRM 或加密的插件。解密平台加密格式（NCM、QMC、KGM 等）的插件不会出现在这里，也不会出现在 Opus 项目的任何地方。使用非官方接口的插件请放在你自己的插件源里（任何 https 的 `index.json` 都能在 Opus 中添加）；Opus 不收录、也不审核第三方插件源。
