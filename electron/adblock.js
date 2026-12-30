const fs = require('fs');
const path = require('path');

// Common ad, popunder, redirect, tracker, and crypto-miner domains encountered on streaming sites.
const DEFAULT_BLOCKED_DOMAINS = [
  // Google / major ad networks & trackers
  'doubleclick.net',
  'googlesyndication.com',
  'googleadservices.com',
  'googletagmanager.com',
  'google-analytics.com',
  'adservice.google.com',
  'pagead2.googlesyndication.com',
  'adnxs.com',
  'adsrvr.org',
  'adform.net',
  'pubmatic.com',
  'rubiconproject.com',
  'openx.net',
  'criteo.com',
  'criteo.net',
  'casalemedia.com',
  'scorecardresearch.com',
  'quantserve.com',
  'moatads.com',
  'outbrain.com',
  'taboola.com',
  'mgid.com',
  'revcontent.com',
  'adskeeper.com',
  'adskeeper.co.uk',

  // Popunder / streaming embed ad networks
  'popads.net',
  'popcash.net',
  'propellerads.com',
  'propellerclick.com',
  'adsterra.com',
  'highperformanceformat.com',
  'highcpmgate.com',
  'highcpmrevenuegate.com',
  'effectivegatecpm.com',
  'profitabledisplaynetwork.com',
  'profitablecpmrate.com',
  'profitablegatecpm.com',
  'topcreativeformat.com',
  'monetag.com',
  'alwingulla.com',
  'thaudray.com',
  'nap5k.com',
  'tzegilo.com',
  'gizokraijaw.net',
  'dolohen.com',
  'onclkds.com',
  'onclickalgo.com',
  'onclickmax.com',
  'onclickpredictiv.com',
  'onclickperformance.com',
  'onclicksuper.com',
  'clksite.com',
  'clkrev.com',
  'clickadu.com',
  'hilltopads.net',
  'adcash.com',
  'acscdn.com',
  'admaven.com',
  'ad-maven.com',
  'adspyglass.com',
  'bidvertiser.com',
  'exoclick.com',
  'exosrv.com',
  'realsrv.com',
  'juicyads.com',
  'trafficjunky.net',
  'trafficstars.com',
  'a-ads.com',
  'evadav.com',
  'galaksion.com',
  'pushground.com',
  'richpush.co',
  'richads.com',
  'inpagepush.com',
  'bidgear.com',
  'aniview.com',
  'vidazoo.com',
  'vidoomy.com',
  'rtbhouse.com',
  'yadro.ru',
  'mc.yandex.ru',
  'histats.com',
  'whos.amung.us',
  'statcounter.com',
  'hotjar.com',
  'clarity.ms',
  'bebi.com',
  'betterads.co',
  'adxpansion.com',
  'tsyndicate.com',
  'magsrv.com',
  'pemsrv.com',
  's.magsrv.com',
  'syndication.realsrv.com',
  'syndication.exosrv.com',
  'syndication.exdynsrv.com',
  'exdynsrv.com',
  'a.realsrv.com',
  'a.magsrv.com',
  'a.pemsrv.com',
  'adxadserv.com',
  'detonatorz.com',
  'go.transfer.sh',
  'xml.popads.net',
  'go.oclasrv.com',
  'oclasrv.com',
  'deloplen.com',
  'd3iz6lralvg77g.cloudfront.net',
  'd2v0n9u4m38w3u.cloudfront.net',
  'bvtpk.com',
  'kulroakonsu.net',
  'whecloud.com',
  'wpadmngr.com',
  'boudja.com',
  'upgulpinon.com',
  'stoampaliy.net',
  'glugreek.com',
  'vemtoutcheeg.com',
  'joohugreene.net',
  'pertawee.net',
  'whugreek.com',
  'choupsee.com',
  'tobaltoyon.com',
  'mybestmv.com',
  'plarium.com',

  // Browser crypto-miners
  'coinhive.com',
  'coin-hive.com',
  'cryptoloot.pro',
  'crypto-loot.com',
  'jsecoin.com',
  'minero.cc',
  'webminepool.com',
  'monerominer.rocks'
];

// Path-level ad patterns (never applied to localhost/127.0.0.1 or media segments).
const BLOCKED_PATH_PATTERNS = [
  /\/pagead\//i,
  /\/adserver(?:\/|\?|$)/i,
  /\/popunder(?:\.js|\/|\?|$)/i,
  /\/pop\.js(?:\?|$)/i,
  /\/vast(?:\.xml|\/|\?|$)/i,
  /\/prebid(?:\.min)?\.js(?:\?|$)/i,
  /\/adsbygoogle\.js(?:\?|$)/i,
  /\/invoke\.js(?:\?|$)/i
];

const MEDIA_EXT_PATTERN = /\.(?:m3u8|mp4|ts|webm|mkv|m4s|vtt|srt|ass)(?:\?|$)/i;

function normalizeDomain(entry) {
  return String(entry || '')
    .trim()
    .toLowerCase()
    .replace(/^\|\|/, '')
    .replace(/\^.*$/, '')
    .replace(/^https?:\/\//, '')
    .replace(/\/.*$/, '')
    .replace(/^\.+|\.+$/g, '');
}

function loadCustomDomains(userDataDir) {
  if (!userDataDir) return [];
  const customPath = path.join(userDataDir, 'adblock-custom.txt');
  if (!fs.existsSync(customPath)) {
    try {
      fs.mkdirSync(userDataDir, { recursive: true });
      fs.writeFileSync(
        customPath,
        '# Add extra domains to block (one per line), then restart Sourcream.\n# Example: ads.example.com\n',
        'utf8'
      );
    } catch (_) {
      // Ignore if unable to create template file
    }
    return [];
  }

  try {
    return fs
      .readFileSync(customPath, 'utf8')
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith('#') && !line.startsWith('!'))
      .map(normalizeDomain)
      .filter(Boolean);
  } catch (_) {
    return [];
  }
}

function createAdBlocker({ userDataDir } = {}) {
  const enabled = process.env.ADBLOCK !== 'false';
  const domainSet = new Set(DEFAULT_BLOCKED_DOMAINS.map(normalizeDomain));

  for (const domain of loadCustomDomains(userDataDir)) {
    domainSet.add(domain);
  }

  let blockedCount = 0;

  function isLocalHost(hostname) {
    return hostname === '127.0.0.1' || hostname === 'localhost' || hostname === '::1';
  }

  function isBlockedDomain(hostname) {
    let host = String(hostname || '').toLowerCase();
    while (host) {
      if (domainSet.has(host)) return true;
      const dotIndex = host.indexOf('.');
      if (dotIndex === -1) break;
      host = host.slice(dotIndex + 1);
    }
    return false;
  }

  function shouldBlockUrl(rawUrl, resourceType = '') {
    if (!enabled || !rawUrl) return false;

    let parsed;
    try {
      parsed = new URL(rawUrl);
    } catch (_) {
      return false;
    }

    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:' && parsed.protocol !== 'ws:' && parsed.protocol !== 'wss:') {
      return false;
    }

    if (isLocalHost(parsed.hostname)) {
      return false;
    }

    if (isBlockedDomain(parsed.hostname)) {
      return true;
    }

    // Don't block actual video/subtitle streams by path heuristics.
    if (resourceType === 'media' || MEDIA_EXT_PATTERN.test(parsed.pathname)) {
      return false;
    }

    const pathAndQuery = `${parsed.pathname}${parsed.search}`;
    return BLOCKED_PATH_PATTERNS.some((pattern) => pattern.test(pathAndQuery));
  }

  function attachToSession(electronSession) {
    if (!enabled || !electronSession) {
      console.log('[adblock] Disabled (ADBLOCK=false).');
      return;
    }

    electronSession.webRequest.onBeforeRequest(
      { urls: ['http://*/*', 'https://*/*', 'ws://*/*', 'wss://*/*'] },
      (details, callback) => {
        if (shouldBlockUrl(details.url, details.resourceType)) {
          blockedCount += 1;
          callback({ cancel: true });
          return;
        }
        callback({ cancel: false });
      }
    );

    console.log(`[adblock] Enabled with ${domainSet.size} blocked domains (custom list: ${path.join(userDataDir || '.', 'adblock-custom.txt')}).`);
  }

  return {
    enabled,
    shouldBlockUrl,
    attachToSession,
    getBlockedCount: () => blockedCount
  };
}

module.exports = { createAdBlocker };
