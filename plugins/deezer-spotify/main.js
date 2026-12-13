// SPDX-License-Identifier: GPL-3.0-or-later
// Deezer (public API, no key: https://developers.deezer.com/api) and, with the user's own app
// credentials, Spotify's Web API (client credentials flow: https://developer.spotify.com).
// No User-Agent of our own: Opus sends "OpusPlugin/deezer-spotify".

var HEADERS = { "Accept": "application/json" };

function onLoad() {
  opus.log("Deezer / Spotify provider ready.");
}

function cleanTitle(t) {
  var s = String(t || "").trim();
  s = s.replace(/\s*[\(\[\{]\s*(?:tv\s*size|short\s*ver\.?|full\s*ver\.?|game\s*ver\.?|cut(?:\s*ver\.?)?|nightcore|sped\s*up|slowed|official\s*(?:music\s*)?video|mv|pv|hd|hq|flac|lossless|\d+(?:\.\d+)?x|(?:feat\.?|ft\.?|featuring|with)\b[^\)\]\}]*)\s*[\)\]\}]/ig, "");
  s = s.replace(/\s+(?:feat\.?|ft\.?|featuring)\s+.+$/i, "");
  s = s.replace(/[.…]+$/g, "").replace(/\s+/g, " ").trim();
  return s || String(t || "").trim();
}

function cleanArtist(a) {
  var s = String(a || "").trim();
  s = s.replace(/\s+(?:feat\.?|ft\.?|featuring|vs\.?|with|x)\s+.+$/i, "");
  return s.replace(/\s+/g, " ").trim();
}

function base64EncodeAscii(str) {
  var chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  var out = "";
  for (var i = 0; i < str.length; i += 3) {
    var b0 = str.charCodeAt(i) & 0xff;
    var has1 = i + 1 < str.length;
    var has2 = i + 2 < str.length;
    var b1 = has1 ? (str.charCodeAt(i + 1) & 0xff) : 0;
    var b2 = has2 ? (str.charCodeAt(i + 2) & 0xff) : 0;
    out += chars.charAt(b0 >> 2);
    out += chars.charAt(((b0 & 3) << 4) | (b1 >> 4));
    out += has1 ? chars.charAt(((b1 & 15) << 2) | (b2 >> 6)) : "=";
    out += has2 ? chars.charAt(b2 & 63) : "=";
  }
  return out;
}

// The user's own Spotify app credentials, from the plugin settings (kept in storage.json, which
// never leaves this computer and survives plugin updates).
function getSpotifyToken() {
  var cid = String(opus.storageGet("spotify_client_id") || "").trim();
  var sec = String(opus.storageGet("spotify_client_secret") || "").trim();
  if (!cid || !sec) return "";
  var cached = String(opus.storageGet("spotify_token") || "").trim();
  var exp = Number(opus.storageGet("spotify_token_exp") || 0);
  if (cached && exp > Date.now() + 60000) return cached;

  var resp = opus.httpRequest(
    "POST",
    "https://accounts.spotify.com/api/token",
    {
      "Authorization": "Basic " + base64EncodeAscii(cid + ":" + sec),
      "Content-Type": "application/x-www-form-urlencoded"
    },
    "grant_type=client_credentials"
  );
  if (!resp || !resp.ok || !resp.body) return "";
  var data = null;
  try { data = JSON.parse(resp.body); } catch (e) { return ""; }
  if (!data || !data.access_token) return "";
  opus.storageSet("spotify_token", String(data.access_token));
  opus.storageSet("spotify_token_exp", String(Date.now() + Number(data.expires_in || 3600) * 1000));
  return String(data.access_token);
}

function searchMetadata(query) {
  if (!query || !query.title) return [];
  var t = cleanTitle(query.title);
  var a = cleanArtist(query.artist);
  if (!t) return [];
  var kw = a ? (t + " " + a) : t;
  var out = [];

  var dResp = opus.httpRequest("GET", "https://api.deezer.com/search?q=" + encodeURIComponent(kw) + "&limit=4", HEADERS, "");
  if (dResp && dResp.ok && dResp.body) {
    try {
      var dData = JSON.parse(dResp.body);
      var rows = dData && Array.isArray(dData.data) ? dData.data : [];
      for (var i = 0; i < rows.length && out.length < 3; ++i) {
        var r = rows[i];
        if (!r || !r.title) continue;
        var al = r.album || {};
        out.push({
          title: String(r.title),
          artist: String((r.artist && r.artist.name) || ""),
          album: String(al.title || ""),
          coverArtUrl: String(al.cover_xl || al.cover_big || al.cover_medium || ""),
          source: "Deezer"
        });
      }
    } catch (e) {}
  }

  var spToken = getSpotifyToken();
  if (spToken) {
    var spUrl = "https://api.spotify.com/v1/search?type=track&limit=3&q=" + encodeURIComponent(kw);
    var spResp = opus.httpRequest("GET", spUrl, { "Authorization": "Bearer " + spToken }, "");
    if (spResp && spResp.ok && spResp.body) {
      try {
        var spData = JSON.parse(spResp.body);
        var items = (spData && spData.tracks && Array.isArray(spData.tracks.items)) ? spData.tracks.items : [];
        for (var j = 0; j < items.length; ++j) {
          var it = items[j];
          var artists = [];
          var ar = it.artists || [];
          for (var x = 0; x < ar.length; ++x) {
            if (ar[x] && ar[x].name) artists.push(String(ar[x].name));
          }
          var imgs = (it.album && Array.isArray(it.album.images)) ? it.album.images : [];
          out.push({
            title: String(it.name || ""),
            artist: artists.join(" / "),
            album: String((it.album && it.album.name) || ""),
            releaseYear: String((it.album && it.album.release_date) || "").slice(0, 4),
            coverArtUrl: imgs.length > 0 ? String(imgs[0].url || "") : "",
            source: "Spotify"
          });
        }
      } catch (e2) {}
    }
  }
  return out;
}

function searchArtist(query) {
  if (!query || !query.name) return null;
  var name = cleanArtist(query.name);
  if (!name) return null;
  var resp = opus.httpRequest("GET", "https://api.deezer.com/search/artist?q=" + encodeURIComponent(name) + "&limit=1", HEADERS, "");
  if (!resp || !resp.ok || !resp.body) return null;
  try {
    var data = JSON.parse(resp.body);
    var arr = data && Array.isArray(data.data) ? data.data : [];
    if (arr.length === 0) return null;
    var a = arr[0];
    var pic = String(a.picture_xl || a.picture_big || a.picture_medium || "");
    if (!pic) return null;
    return { imageUrl: pic, sourceUrl: String(a.link || ""), source: "Deezer" };
  } catch (e) {
    return null;
  }
}

function searchTracks(query) {
  var kw = String((query && query.keyword) || "").trim();
  if (!kw) return [];
  var resp = opus.httpRequest("GET", "https://api.deezer.com/search?q=" + encodeURIComponent(kw) + "&limit=6", HEADERS, "");
  if (!resp || !resp.ok || !resp.body) return [];
  try {
    var data = JSON.parse(resp.body);
    var rows = data && Array.isArray(data.data) ? data.data : [];
    var out = [];
    for (var i = 0; i < rows.length && out.length < 5; ++i) {
      var r = rows[i];
      if (!r || !r.title || !r.preview) continue;
      var al = r.album || {};
      out.push({
        id: String(r.id || i),
        title: String(r.title),
        artist: String((r.artist && r.artist.name) || ""),
        album: String(al.title || ""),
        duration: 30,
        coverUrl: String(al.cover_xl || al.cover_big || al.cover_medium || ""),
        streamUrl: String(r.preview),
        source: "Deezer",
        badge: "30 s preview"
      });
    }
    return out;
  } catch (e) {
    return [];
  }
}
