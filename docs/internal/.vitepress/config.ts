import { defineConfig } from 'vitepress'

// tools.hartle.tech internal wiki — served at tools.hartle.tech/<tool>/wiki/*
// behind Caddy's remote_ip matcher (tailnet-only).
//
// Important: base is '/' (NOT '/wiki/') because individual tool wikis live
// at /<tool>/wiki/ paths. Caddy serves this dist tree at any path matching
// /<tool>/wiki/(.*) via a path_regexp matcher — the rest of the URL space
// is served by the external build.

export default defineConfig({
  title: 'tools.hartle.tech — Wiki',
  description: 'Tailnet-only candid notes for the tools HARTLE.TECH uses.',
  lang: 'en-US',
  cleanUrls: true,
  base: '/',
  appearance: false,

  // Cross-refs to /<tool>/docs/* live in the separate external build —
  // tolerate the dead-link warnings from the internal build.
  ignoreDeadLinks: [
    /^\.\.\//,
    /\/docs\//,
    /^https?:\/\/localhost/,
  ],

  head: [
    ['link', { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }],
    ['meta', { name: 'theme-color', content: '#1E40AF' }],
    ['meta', { name: 'color-scheme', content: 'light' }],
    // No OG/twitter — wiki shouldn't generate social previews even if a link leaks.
    ['meta', { name: 'robots', content: 'noindex,nofollow' }],
  ],

  // Unique assetsDir per build so external + internal can co-exist under
  // the same vhost. Caddy routes /wiki-assets/* (tailnet-only) → this
  // internal dist; /tools-assets/* → external dist.
  vite: {
    build: { assetsDir: 'wiki-assets' },
  },

  themeConfig: {
    siteTitle: 'tools.hartle.tech — Wiki',

    nav: [
      { text: 'ruflo wiki', link: '/ruflo/wiki/' },
      { text: '↗ Public docs', link: 'https://tools.hartle.tech/', target: '_blank' },
      { text: '↗ GitHub', link: 'https://github.com/code-hartle-tech/tools-hartle-tech', target: '_blank' },
    ],

    sidebar: {
      '/ruflo/': [
        {
          text: '🤖 ruflo · Internal',
          items: [
            { text: 'Wiki overview', link: '/ruflo/wiki/' },
            { text: 'Internal notes', link: '/ruflo/wiki/internal-notes' },
          ],
        },
      ],
    },

    footer: {
      message: 'Tailnet-only · <a href="/">back to the public site</a>',
      copyright: '© HARTLE.TECH',
    },
  },
})
