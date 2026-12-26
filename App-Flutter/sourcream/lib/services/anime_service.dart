import 'package:html/parser.dart' as html_parser;
import 'package:http/http.dart' as http;

class AnimeService {
  static const String _baseUrl = 'https://ww4.gogoanimes.fi';
  static const Map<String, String> _headers = {
    'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Accept':
        'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
    'Accept-Language': 'en-US,en;q=0.9',
    'Referer': 'https://ww4.gogoanimes.fi/',
  };

  static String _cleanUrl(String url) {
    final trimmed = url.trim();
    if (trimmed.isEmpty) return '';
    if (trimmed.startsWith('http')) return trimmed;
    if (trimmed.startsWith('//')) return 'https:$trimmed';
    return '$_baseUrl${trimmed.startsWith('/') ? '' : '/'}$trimmed';
  }

  static String _slugFromHref(String href) {
    final cleaned = href.replaceAll(RegExp(r'^/+|/+$'), '');
    if (cleaned.startsWith('category/')) {
      return cleaned.substring('category/'.length);
    }
    return cleaned;
  }

  /// Fetch anime list directly from Gogoanime (standalone, no backend needed).
  static Future<Map<String, dynamic>> getList({
    String order = 'update',
    int page = 1,
  }) async {
    String url;
    if (order == 'populer' || order == 'popular') {
      url = '$_baseUrl/popular.html?page=$page';
    } else if (order == 'season' || order == 'publikasi' || order == 'rating') {
      url = '$_baseUrl/new-season.html?page=$page';
    } else if (order == 'movie_terbaru' || order == 'movie_populer') {
      url = '$_baseUrl/anime-movies.html?page=$page';
    } else {
      url = '$_baseUrl/home.html?page=$page';
    }

    final res = await http
        .get(Uri.parse(url), headers: _headers)
        .timeout(const Duration(seconds: 15));

    if (res.statusCode != 200) {
      throw Exception('Failed to load list ($order): HTTP ${res.statusCode}');
    }

    final doc = html_parser.parse(res.body);
    final items = <Map<String, dynamic>>[];

    for (final li in doc.querySelectorAll('.last_episodes ul.items li')) {
      final linkEl = li.querySelector('.name a') ?? li.querySelector('a');
      final imgEl = li.querySelector('.img img') ?? li.querySelector('img');
      final epEl = li.querySelector('.episode');

      final href = linkEl?.attributes['href'] ?? '';
      final title = (linkEl?.text ?? linkEl?.attributes['title'] ?? '').trim();
      final image = _cleanUrl(imgEl?.attributes['src'] ?? '');
      final slug = _slugFromHref(href);
      final episode = epEl?.text.trim() ?? '';

      if (title.isEmpty || slug.isEmpty) continue;

      items.add({
        'title': title,
        'slug': slug,
        'image': image,
        'episode': episode,
        'type': 'TV',
        'status': 'Ongoing',
      });
    }

    return {'data': items, 'page': page};
  }

  /// Search anime directly from Gogoanime.
  static Future<Map<String, dynamic>> search({
    required String query,
    int page = 1,
  }) async {
    final encoded = Uri.encodeQueryComponent(query);
    final url = '$_baseUrl/search.html?keyword=$encoded&page=$page';

    final res = await http
        .get(Uri.parse(url), headers: _headers)
        .timeout(const Duration(seconds: 15));

    if (res.statusCode != 200) {
      throw Exception('Search failed: HTTP ${res.statusCode}');
    }

    final doc = html_parser.parse(res.body);
    final items = <Map<String, dynamic>>[];

    for (final li in doc.querySelectorAll('.last_episodes ul.items li')) {
      final linkEl = li.querySelector('.name a') ?? li.querySelector('a');
      final imgEl = li.querySelector('.img img') ?? li.querySelector('img');
      final releasedEl = li.querySelector('.released');

      final href = linkEl?.attributes['href'] ?? '';
      final title = (linkEl?.text ?? linkEl?.attributes['title'] ?? '').trim();
      final image = _cleanUrl(imgEl?.attributes['src'] ?? '');
      final slug = _slugFromHref(href);

      if (title.isEmpty || slug.isEmpty) continue;

      items.add({
        'title': title,
        'slug': slug,
        'image': image,
        'released': releasedEl?.text.trim() ?? '',
        'type': 'TV',
      });
    }

    return {'data': items, 'page': page};
  }

  /// Fetch anime detail and episode list.
  static Future<Map<String, dynamic>> getDetail(String slug) async {
    final normalized = slug.replaceAll(RegExp(r'^category/'), '');
    final url = '$_baseUrl/category/$normalized';

    final res = await http
        .get(Uri.parse(url), headers: _headers)
        .timeout(const Duration(seconds: 15));

    if (res.statusCode != 200) {
      throw Exception('Failed to load detail: HTTP ${res.statusCode}');
    }

    final doc = html_parser.parse(res.body);
    final title = doc.querySelector('.anime_info_body_bg h1')?.text.trim() ?? '';
    final image =
        _cleanUrl(doc.querySelector('.anime_info_body_bg img')?.attributes['src'] ?? '');
    String synopsis = '';
    String status = '';
    String released = '';
    String type = '';
    final genres = <String>[];

    for (final p in doc.querySelectorAll('.anime_info_body_bg p.type')) {
      final text = p.text.trim();
      final lower = text.toLowerCase();
      if (lower.startsWith('plot summary:')) {
        synopsis = text.replaceFirst(RegExp(r'^plot summary:\s*', caseSensitive: false), '').trim();
      } else if (lower.startsWith('status:')) {
        status = text.replaceFirst(RegExp(r'^status:\s*', caseSensitive: false), '').trim();
      } else if (lower.startsWith('released:')) {
        released = text.replaceFirst(RegExp(r'^released:\s*', caseSensitive: false), '').trim();
      } else if (lower.startsWith('type:')) {
        type = text.replaceFirst(RegExp(r'^type:\s*', caseSensitive: false), '').trim();
      } else if (lower.startsWith('genre:')) {
        for (final a in p.querySelectorAll('a')) {
          final g = a.text.replaceAll(',', '').trim();
          if (g.isNotEmpty) genres.add(g);
        }
      }
    }

    final epStart = doc
        .querySelector('#episode_page a')
        ?.attributes['ep_start'] ?? '1';
    final epEnd = doc
        .querySelectorAll('#episode_page a')
        .isNotEmpty
        ? doc.querySelectorAll('#episode_page a').last.attributes['ep_end'] ?? '1'
        : '1';

    final startNum = int.tryParse(epStart) ?? 1;
    final endNum = int.tryParse(epEnd) ?? 0;
    final episodes = <Map<String, dynamic>>[];

    for (var i = endNum; i >= startNum; i--) {
      if (i <= 0) continue;
      episodes.add({
        'episode': 'Episode $i',
        'slug': '$normalized-episode-$i',
      });
    }

    return {
      'data': {
        'title': title,
        'slug': normalized,
        'image': image,
        'synopsis': synopsis,
        'status': status,
        'released': released,
        'type': type,
        'genres': genres,
        'episodes': episodes,
      }
    };
  }

  /// Fetch streaming embed links for an episode.
  static Future<Map<String, dynamic>> getEpisode(String episodeSlug) async {
    final normalized = episodeSlug.replaceAll(RegExp(r'^/+'), '');
    final url = '$_baseUrl/$normalized';

    final res = await http
        .get(Uri.parse(url), headers: _headers)
        .timeout(const Duration(seconds: 15));

    if (res.statusCode != 200) {
      throw Exception('Failed to load episode: HTTP ${res.statusCode}');
    }

    final doc = html_parser.parse(res.body);
    final servers = <Map<String, String>>[];

    for (final a in doc.querySelectorAll('.anime_muti_link ul li a')) {
      final rawUrl = a.attributes['data-video'] ?? '';
      final videoUrl = _cleanUrl(rawUrl);
      final name = a.text.replaceAll('Choose this server', '').trim();
      if (videoUrl.isNotEmpty) {
        servers.add({
          'name': name.isEmpty ? 'Server' : name,
          'url': videoUrl,
        });
      }
    }

    final title = doc.querySelector('.title_name h2')?.text.trim() ?? normalized;

    return {
      'data': {
        'title': title,
        'slug': normalized,
        'servers': servers,
        'stream_url': servers.isNotEmpty ? servers.first['url'] : '',
      }
    };
  }
}
