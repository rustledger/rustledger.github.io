#!/usr/bin/env bash
# Build the rustledger docs for both release channels (rustledger/rustledger#3132).
#
#   stable -> <work>/dist-stable, served at /       docs/ of <stable-tag>
#   next   -> <work>/dist-next,   served at /next/  docs/ of <next-ref> (main)
#
# Each channel's source is this repo's docs/ (VitePress config, theme, site
# pages) with rustledger's docs/ at that ref copied on top. The VitePress
# config reads the channel from the DOCS_* env vars set below.
#
# Usage: scripts/build-docs.sh <stable-tag> [<next-ref>]
#
# The deploy workflow passes the tag of the latest published GitHub release.
# Locally:
#   scripts/build-docs.sh "$(gh api repos/rustledger/rustledger/releases/latest --jq .tag_name)"
#
# Env:
#   DOCS_WORK_DIR        scratch dir (default .docs-build, inside the repo so
#                        the copied theme resolves node_modules)
#   RUSTLEDGER_REPO_URL  repo to fetch docs from (default: GitHub)
set -euo pipefail

if [ $# -lt 1 ] || [ $# -gt 2 ]; then
    echo "usage: $0 <stable-tag> [<next-ref>]" >&2
    exit 2
fi

stable_tag=$1
next_ref=${2:-main}
repo_url=${RUSTLEDGER_REPO_URL:-https://github.com/rustledger/rustledger.git}

if ! [[ $stable_tag =~ ^v[0-9]+\.[0-9]+\.[0-9]+([-.][0-9A-Za-z.-]+)?$ ]]; then
    echo "error: '$stable_tag' does not look like a release tag (vX.Y.Z)" >&2
    exit 1
fi

root=$(cd "$(dirname "$0")/.." && pwd)
work=${DOCS_WORK_DIR:-$root/.docs-build}
mkdir -p "$work"
work=$(cd "$work" && pwd)

# <ref> <channel>: assemble $work/<channel>/ from this repo's docs/ plus
# rustledger's docs/ at <ref>.
assemble() {
    local ref=$1 channel=$2
    local clone=$work/rustledger-$channel src=$work/$channel

    rm -rf "$clone" "$src"
    git clone --quiet --depth 1 --branch "$ref" --filter=blob:none --sparse \
        "$repo_url" "$clone"
    git -C "$clone" sparse-checkout set docs
    echo "$channel: rustledger docs at $ref ($(git -C "$clone" rev-parse --short HEAD))"

    mkdir -p "$src"
    cp -r "$root/docs/." "$src/"
    # Never carry a local dev build or cache into the CI-shaped build.
    rm -rf "$src/.vitepress/cache" "$src/.vitepress/dist"
    cp -r "$clone/docs/." "$src/"
    rm -rf "$clone"
}

assemble "$stable_tag" stable
assemble "$next_ref" next

rm -rf "$work/dist-stable" "$work/dist-next"

DOCS_CHANNEL=stable \
    DOCS_BASE=/ \
    DOCS_STABLE_VERSION="$stable_tag" \
    DOCS_OUT_DIR="$work/dist-stable" \
    bunx vitepress build "$work/stable"

# Built second: it links each /next/ page to the same page in dist-stable.
DOCS_CHANNEL=next \
    DOCS_BASE=/next/ \
    DOCS_STABLE_VERSION="$stable_tag" \
    DOCS_STABLE_DIST="$work/dist-stable" \
    DOCS_OUT_DIR="$work/dist-next" \
    bunx vitepress build "$work/next"

echo "Built $work/dist-stable (/, $stable_tag) and $work/dist-next (/next/, $next_ref)"
