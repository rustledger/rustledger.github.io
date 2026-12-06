import { defineConfig } from 'vitepress';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/*
 * Release channels (rustledger/rustledger#3132).
 *
 * This config builds the rustledger docs twice (see scripts/build-docs.sh):
 *
 *   stable  base '/'       docs/ of the latest published release tag
 *   next    base '/next/'  docs/ of rustledger main (unreleased changes)
 *
 * Everything channel-specific comes from these env vars. With none set this is
 * a plain stable build at '/', so `bun run docs:dev` keeps working.
 *
 *   DOCS_CHANNEL         'stable' (default) or 'next'
 *   DOCS_BASE            VitePress base; defaults to '/' or '/next/' by channel
 *   DOCS_STABLE_VERSION  latest release tag, e.g. 'v0.24.0'
 *   DOCS_STABLE_DIST     next only: the built stable site, used to link each
 *                        /next/ page to the same page under / when it exists
 *   DOCS_OUT_DIR         VitePress outDir (default: .vitepress/dist)
 *   DOCS_SITE_ORIGIN     origin for cross-channel links
 *                        (default 'https://rustledger.github.io')
 */
const channel = process.env.DOCS_CHANNEL === 'next' ? 'next' : 'stable';
const base = process.env.DOCS_BASE || (channel === 'next' ? '/next/' : '/');
const stableVersion = process.env.DOCS_STABLE_VERSION || '';
const stableDist = process.env.DOCS_STABLE_DIST || '';
const outDir = process.env.DOCS_OUT_DIR || undefined;
const siteOrigin = (process.env.DOCS_SITE_ORIGIN || 'https://rustledger.github.io').replace(
    /\/$/,
    ''
);

if (!base.startsWith('/') || !base.endsWith('/')) {
    throw new Error(`DOCS_BASE must start and end with '/', got '${base}'`);
}

// The docs source directory (this file lives in <srcDir>/.vitepress/).
const srcDir = dirname(dirname(fileURLToPath(import.meta.url)));

/*
 * Links that leave this build (the other channel, the playground at the site
 * root). VitePress prefixes root-relative links with `base`, so off the root
 * they must be absolute. Cross-channel links also always carry `target`: the
 * VitePress router intercepts every same-origin link without one and tries to
 * load it as a page of the current build.
 */
const rootUrl = (path) => (base === '/' ? path : `${siteOrigin}${path}`);
const stableHome = rootUrl('/');
const nextHome = base === '/' ? '/next/' : `${siteOrigin}/next/`;
const playground = rootUrl('/playground.html');

const stableLabel = stableVersion || 'latest release';
const versionNav = {
    text: channel === 'next' ? 'next (main)' : stableLabel,
    items: [
        {
            text: `${stableLabel} (latest release)`,
            link: channel === 'stable' ? '/' : stableHome,
            target: '_self',
        },
        {
            text: 'next (unreleased, main)',
            link: channel === 'next' ? '/' : nextHome,
            target: '_self',
        },
        {
            text: 'All releases',
            link: 'https://github.com/rustledger/rustledger/releases',
        },
    ],
};

/** URL path of a source page on a base-'/' site: 'guides/index.md' -> '/guides/'. */
const pagePath = (relativePath) =>
    '/' + relativePath.replace(/(^|\/)index\.md$/, '$1').replace(/\.md$/, '.html');

/** Does the built stable site have this page? */
const stableHas = (relativePath) =>
    stableDist !== '' && existsSync(join(stableDist, relativePath.replace(/\.md$/, '.html')));

/*
 * The sidebar is shared by both channels, but a page added on main does not
 * exist in the latest release. Drop sidebar links whose source file is missing
 * from this build, so stable never links to a page it does not have.
 */
const pageExists = (link) => {
    if (!link.startsWith('/') || link.endsWith('.html')) return true;
    return existsSync(join(srcDir, link.endsWith('/') ? `${link}index.md` : `${link}.md`));
};
const filterSidebar = (groups) =>
    groups
        .map((group) => ({
            ...group,
            items: group.items.filter((item) => !item.link || pageExists(item.link)),
        }))
        .filter((group) => group.items.length > 0);

export default defineConfig({
    title: 'rustledger',
    description: 'Documentation for rustledger - a blazing-fast Rust implementation of Beancount',

    base,
    outDir,
    appearance: false,

    markdown: {
        theme: 'catppuccin-mocha',
    },

    head: [
        ['link', { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }],
        // /next/ mostly duplicates /, for unreleased changes: keep it out of
        // search results so they point at the docs for the released binary.
        ...(channel === 'next' ? [['meta', { name: 'robots', content: 'noindex, follow' }]] : []),
    ],

    /*
     * On /next/, record for each page where the same page lives in the latest
     * release, or the stable home when the page is new on main. Read by
     * theme/ChannelBanner.vue.
     */
    transformPageData(pageData) {
        if (channel !== 'next') return;
        const stableHref = stableHas(pageData.relativePath)
            ? rootUrl(pagePath(pageData.relativePath))
            : stableHome;
        return { frontmatter: { ...pageData.frontmatter, stableHref } };
    },

    themeConfig: {
        logo: { src: '/favicon.svg', alt: 'rustledger' },
        siteTitle: false,

        // Read by theme/ChannelBanner.vue.
        channel: { name: channel, stableVersion, stableHome },

        // Read by about/comparison.md. The Performance page came with
        // rustledger/rustledger#3184; until a release has it, the stable
        // channel links to the /next/ copy rather than a missing page.
        performancePage: pageExists('/reference/performance')
            ? { href: `${base}reference/performance.html`, target: null }
            : { href: `${nextHome}reference/performance.html`, target: '_self' },

        nav: [
            { text: 'Home', link: '/' },
            { text: 'Documentation', link: '/about/why-rustledger' },
            { text: 'Playground', link: playground, target: '_blank' },
            versionNav,
        ],

        sidebar: {
            '/': filterSidebar([
                {
                    text: 'About',
                    collapsed: false,
                    items: [
                        { text: 'Why rustledger?', link: '/about/why-rustledger' },
                        { text: 'Comparison', link: '/about/comparison' },
                        { text: 'Playground', link: playground, target: '_blank' },
                    ],
                },
                {
                    text: 'Getting Started',
                    collapsed: false,
                    items: [
                        { text: 'Overview', link: '/getting-started/' },
                        { text: 'Installation', link: '/getting-started/installation' },
                        { text: 'Quick Start', link: '/getting-started/quick-start' },
                        { text: 'Configuration', link: '/getting-started/configuration' },
                    ],
                },
                {
                    text: 'Guides',
                    collapsed: false,
                    items: [
                        { text: 'Overview', link: '/guides/' },
                        { text: 'Accounting Concepts', link: '/guides/accounting-concepts' },
                        { text: 'Cookbook', link: '/guides/cookbook' },
                        { text: 'Common Queries', link: '/guides/common-queries' },
                        { text: 'Budgeting', link: '/guides/budgeting' },
                        { text: 'Importing Data', link: '/guides/importing' },
                        { text: 'Custom Plugins', link: '/guides/custom-plugins' },
                        { text: 'Shell Aliases', link: '/guides/shell-aliases' },
                        { text: 'Editor Integration', link: '/guides/editor-integration' },
                        { text: 'Embedding rustledger', link: '/guides/integration' },
                        { text: 'Multi-file Ledgers', link: '/guides/multi-file' },
                    ],
                },
                {
                    text: 'Migration',
                    collapsed: true,
                    items: [
                        { text: 'Overview', link: '/migration/' },
                        { text: 'From Beancount', link: '/migration/from-beancount' },
                        { text: 'From Ledger', link: '/migration/from-ledger' },
                        { text: 'From hledger', link: '/migration/from-hledger' },
                    ],
                },
                {
                    text: 'Commands',
                    collapsed: true,
                    items: [
                        { text: 'Overview', link: '/commands/' },
                        { text: 'check', link: '/commands/check' },
                        { text: 'query', link: '/commands/query' },
                        { text: 'report', link: '/commands/report' },
                        { text: 'format', link: '/commands/format' },
                        { text: 'extract', link: '/commands/extract' },
                        { text: 'price', link: '/commands/price' },
                        { text: 'add', link: '/commands/add' },
                        { text: 'config', link: '/commands/config' },
                        { text: 'doctor', link: '/commands/doctor' },
                    ],
                },
                {
                    text: 'Reference',
                    collapsed: true,
                    items: [
                        { text: 'Overview', link: '/reference/' },
                        { text: 'Syntax', link: '/reference/syntax' },
                        { text: 'BQL', link: '/reference/bql' },
                        { text: 'Plugins', link: '/reference/plugins' },
                        { text: 'Error Codes', link: '/reference/errors' },
                        { text: 'Options', link: '/reference/options' },
                        { text: 'Performance', link: '/reference/performance' },
                        { text: 'Architecture', link: '/reference/architecture' },
                        { text: 'Compatibility', link: '/reference/compatibility' },
                    ],
                },
                {
                    text: 'Roadmap',
                    collapsed: true,
                    items: [
                        { text: 'Overview', link: '/roadmap/' },
                        { text: 'Importing & Ingestion', link: '/roadmap/importing' },
                        { text: 'Compatibility', link: '/roadmap/compatibility' },
                        { text: 'Investments', link: '/roadmap/investments' },
                        { text: 'Engine for Tools & Agents', link: '/roadmap/engine' },
                        { text: 'Performance', link: '/roadmap/performance' },
                        { text: 'Testing & Quality', link: '/roadmap/testing-and-quality' },
                        { text: 'Formal Verification', link: '/roadmap/formal-verification' },
                        { text: 'Verifiable Statements', link: '/roadmap/verifiable-statements' },
                    ],
                },
                {
                    text: 'Development',
                    collapsed: true,
                    items: [
                        { text: 'Overview', link: '/development/' },
                        { text: 'Testing', link: '/development/testing' },
                        { text: 'Benchmarking', link: '/development/benchmarking' },
                        { text: 'Contributing Plugins', link: '/development/contributing-plugins' },
                    ],
                },
            ]),
        },

        socialLinks: [{ icon: 'github', link: 'https://github.com/rustledger/rustledger' }],

        search: {
            provider: 'local',
        },

        editLink: {
            pattern: 'https://github.com/rustledger/rustledger/edit/main/docs/:path',
            text: 'Edit this page on GitHub',
        },
    },
});
