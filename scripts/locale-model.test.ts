import assert from 'node:assert/strict';
import test from 'node:test';
import {
  browserLocale,
  localePath,
  localeRedirect,
  preferredLocale,
} from '../hogulink-web/src/lib/locale-model.js';

test('the browser or system language picks the site language in the visitor’s own order', () => {
  assert.equal(browserLocale('zh-CN,zh;q=0.9,en;q=0.8'), 'zh-cn');
  assert.equal(browserLocale('zh-TW,zh-Hant;q=0.9,en;q=0.8'), 'zh-cn');
  assert.equal(browserLocale('ja'), 'ja');
  assert.equal(browserLocale('en-GB,en;q=0.9,ja;q=0.8'), 'en');
  assert.equal(browserLocale('en;q=0.5, ja-JP;q=0.9'), 'ja');
  assert.equal(browserLocale('ko-KR,ko;q=0.9,ja;q=0.5,en;q=0.4'), 'ja');
  assert.equal(browserLocale('ko-KR,fr;q=0.9'), 'en');
  assert.equal(browserLocale('zh-CN;q=0,en'), 'en');
});
test('invalid weights cannot outrank a supported preference, and fallback skips explicit exclusions', () => {
  assert.equal(browserLocale('zh;q=4,ja;q=0.5,en;q=broken'), 'ja');
  assert.equal(browserLocale('en;q=.8,zh;q=.8,ja;q=0'), 'en');
  assert.equal(browserLocale('es-MX,fr;q=0.4,en;q=0'), 'ja');
  assert.equal(browserLocale('en-US;q=0,ja;q=0,fr'), 'zh-cn');
  assert.equal(browserLocale('jp, zh-Hans-SG ;q=0.7'), 'zh-cn');
});
test('without any language signal nothing is guessed and the site opens in Japanese', () => {
  for (const header of [null, undefined, '', '*', ';;,', '../../etc'])
    assert.equal(preferredLocale(undefined, header), undefined);
  assert.equal(localeRedirect('/')!.pathname, '/ja');
});
test('a language picked by hand outranks the browser; a forged cookie is ignored', () => {
  assert.equal(preferredLocale('ja', 'zh-CN,zh;q=0.9'), 'ja');
  assert.equal(preferredLocale('fr', 'zh-CN,zh;q=0.9'), 'zh-cn');
  assert.equal(preferredLocale('//evil.example', 'en'), 'en');
});
test('only addresses without a language are sent to one; named languages always open', () => {
  assert.deepEqual(localeRedirect('/', 'zh-cn'), { pathname: '/zh-cn', permanent: false });
  assert.deepEqual(localeRedirect('/shops/nagi-tokyo', 'en'), {
    pathname: '/en/shops/nagi-tokyo',
    permanent: false,
  });
  for (const path of ['/ja', '/en/shops', '/zh-cn/areas/tokyo/chuo'])
    assert.equal(localeRedirect(path, 'zh-cn'), undefined);
  // The usual hreflang spelling is one permanent address, whoever asks.
  assert.deepEqual(localeRedirect('/zh-CN/shops', 'ja'), {
    pathname: '/zh-cn/shops',
    permanent: true,
  });
  assert.deepEqual(localeRedirect('/zh', 'ja'), { pathname: '/zh-cn', permanent: true });
  for (const [tag, canonical] of [
    ['zh-Hant-TW', 'zh-cn'],
    ['en-GB', 'en'],
    ['ja-JP', 'ja'],
  ])
    assert.deepEqual(localeRedirect(`/${tag}/services`, 'ja'), {
      pathname: `/${canonical}/services`,
      permanent: true,
    });
  for (const path of ['/icon.svg', '/unknown', '//evil.example', '/%2f%2fevil.example'])
    assert.equal(localeRedirect(path, 'ja'), undefined);
});
test('switching language keeps the page and its filters', () => {
  assert.equal(
    localePath('/ja/therapists', 'en', 'area=chuo&language=en'),
    '/en/therapists?area=chuo&language=en',
  );
  assert.equal(localePath('/zh-cn', 'ja'), '/ja');
});
