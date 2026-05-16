import { defineConfig } from 'vitepress'

// tools.hartle.tech public docs — served at tools.hartle.tech/*
// via Caddy on the OVH VPS. Internal wiki paths (/<tool>/wiki/*) are
// caught by Caddy and routed to a separate VitePress build under
// docs/internal/, tailnet-only.

export default defineConfig({
  title: 'tools.hartle.tech',
  description: "Reference site for the tools HARTLE.TECH uses — quick-starts, cheatsheets, our hands-on findings. Public per-tool docs at /<tool>/docs/, tailnet-only wiki at /<tool>/wiki/.",
  lang: 'en-US',
  cleanUrls: true,
  base: '/',
  appearance: false,

  // Cross-refs to /<tool>/wiki/* live in the separate internal build —
  // tolerate the dead-link warnings from the external build.
  ignoreDeadLinks: [
    /\/wiki\//,
    /^https?:\/\/localhost/,
  ],

  head: [
    ['meta', { name: 'theme-color', content: '#1E40AF' }],
    ['meta', { property: 'og:title', content: 'tools.hartle.tech — HARTLE.TECH tool reference' }],
  ],

  // Unique assetsDir per build so external + internal can co-exist under
  // the same vhost without /assets/* path collision. Caddy routes
  // /tools-assets/* → external dist, /wiki-assets/* → internal dist.
  vite: {
    build: { assetsDir: 'tools-assets' },
  },

  themeConfig: {
    siteTitle: 'tools.hartle.tech',

    nav: [
      { text: 'Home', link: '/' },
      { text: 'ruflo', link: '/ruflo/' },
      { text: 'Source', link: 'https://github.com/code-hartle-tech/tools-hartle-tech' },
    ],

    sidebar: {
      '/ruflo/': [
        {
          text: '🤖 ruflo',
          items: [
            { text: 'Overview', link: '/ruflo/' },
            { text: 'Quick start', link: '/ruflo/docs/quick-start' },
            { text: 'Cheatsheet', link: '/ruflo/docs/cheatsheet' },
            { text: 'Lessons learned (the hard way)', link: '/ruflo/docs/lessons-learned' },
          ],
        },
      ],
    },

    socialLinks: [
      { icon: 'github', link: 'https://github.com/code-hartle-tech/tools-hartle-tech' },
    ],

    footer: {
      message: 'A <a href="https://hartle.tech">HARTLE.TECH</a> reference site · Apache 2.0 · <a href="mailto:contact@hartle.tech">contact@hartle.tech</a>',
      copyright: '© HARTLE.TECH',
    },

    search: { provider: 'local' },
  },
})
