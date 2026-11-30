<script setup>
/*
 * "Unreleased docs" banner, rendered on every page of the /next/ build only
 * (rustledger/rustledger#3132). The channel and the per-page link into the
 * latest release are computed at build time in ../config.js.
 */
import { computed } from 'vue';
import { useData } from 'vitepress';

const { theme, frontmatter } = useData();

const channel = computed(() => theme.value.channel ?? { name: 'stable' });
const version = computed(() => channel.value.stableVersion || 'latest');
const href = computed(() => frontmatter.value.stableHref || channel.value.stableHome || '/');
</script>

<template>
    <!-- target="_self": keep the VitePress router from handling a link into another build -->
    <div v-if="channel.name === 'next'" class="channel-banner" role="note">
        <span class="channel-banner-long">
            You are reading docs for unreleased changes on <code>main</code>. For the latest release
            ({{ version }}), see <a :href="href" target="_self">the release docs</a>.
        </span>
        <span class="channel-banner-short">
            Unreleased docs (<code>main</code>).
            <a :href="href" target="_self">{{ version }} docs</a>
        </span>
    </div>
</template>

<style scoped>
.channel-banner {
    position: fixed;
    top: var(--secondary-nav-height);
    left: 0;
    right: 0;
    z-index: 40; /* same layer as the secondary nav, above VPNav (30) */
    height: var(--channel-banner-height);
    line-height: var(--channel-banner-height);
    padding: 0 1rem;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    text-align: center;
    font-size: 0.8125rem;
    font-weight: 500;
    color: #000;
    background-color: #f97316;
}

.channel-banner code {
    font-size: 0.75rem;
    padding: 0 0.25rem;
    border-radius: 3px;
    background-color: rgba(0, 0, 0, 0.15);
}

.channel-banner a {
    color: #000;
    font-weight: 700;
    text-decoration: underline;
}

.channel-banner-short {
    display: none;
}

@media (max-width: 768px) {
    .channel-banner-long {
        display: none;
    }

    .channel-banner-short {
        display: inline;
    }
}
</style>
