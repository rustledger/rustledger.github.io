<script setup>
import { ref, onMounted } from 'vue';

const VALIDATION_URL =
    'https://raw.githubusercontent.com/rustledger/rustledger/benchmarks/.github/badges/validation-history.json';
const BALANCE_URL =
    'https://raw.githubusercontent.com/rustledger/rustledger/benchmarks/.github/badges/balance-history.json';

// Field prefixes in the history entries, in column order. `beancount` is
// Beancount 3; Beancount 2 is shown under it in the same column.
const TOOLS = ['rustledger', 'beancount', 'beancount2', 'ledger', 'hledger', 'tackler'];

// Tools with a load cache, for entries that predate `warm_load_cache`.
const DEFAULT_CACHED = ['rustledger', 'beancount'];

// Shown until the fetch returns, or if it fails: the 10K cells of the
// Performance page (rustledger/rustledger#3184, measured 2026-12-01 on
// hledger's 10K journal). Ledger has no validating command, hence null.
const validation = ref({
    rustledger: { cold: 90, warm: 40 },
    beancount: { cold: 1000, warm: 260 },
    beancount2: { cold: 920, warm: 250 },
    ledger: null,
    hledger: { cold: 280, warm: null },
    tackler: { cold: 20, warm: null },
});
const balance = ref({
    rustledger: { cold: 110, warm: 50 },
    beancount: { cold: 1500, warm: 780 },
    beancount2: { cold: 1200, warm: 630 },
    ledger: { cold: 580, warm: null },
    hledger: { cold: 470, warm: null },
    tackler: { cold: 40, warm: null },
});
const loading = ref(true);

/** A positive timing in ms, or null for a missing, zero or non-numeric field. */
function ms(value) {
    return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null;
}

/**
 * One history entry as { tool: { cold, warm } | null }. A tool is null when
 * the entry has no cold timing for it: entries from before
 * rustledger/rustledger#3182 have no Tackler or Beancount 2 fields, and from
 * #3182 on the validation series records `ledger_ms: 0`. A warm timing is kept
 * only for a tool with a load cache; the others' warm run is just a second run.
 */
function timings(entry) {
    const cached = Array.isArray(entry.warm_load_cache) ? entry.warm_load_cache : DEFAULT_CACHED;
    const result = {};
    for (const tool of TOOLS) {
        const cold = ms(entry[`${tool}_ms`]);
        const warm = cached.includes(tool) ? ms(entry[`${tool}_warm_ms`]) : null;
        result[tool] = cold === null ? null : { cold, warm };
    }
    return result;
}

function format(value) {
    if (value >= 1000) return `~${(value / 1000).toFixed(1)}s`;
    return `~${Math.round(value)}ms`;
}

async function fetchBenchmarks() {
    try {
        const [valRes, balRes] = await Promise.all([fetch(VALIDATION_URL), fetch(BALANCE_URL)]);

        if (valRes.ok && balRes.ok) {
            const valData = await valRes.json();
            const balData = await balRes.json();

            if (Array.isArray(valData) && valData.length > 0) {
                validation.value = timings(valData[valData.length - 1]);
            }
            if (Array.isArray(balData) && balData.length > 0) {
                balance.value = timings(balData[balData.length - 1]);
            }
        }
    } catch (e) {
        console.warn('Failed to fetch benchmark data:', e);
    } finally {
        loading.value = false;
    }
}

onMounted(() => {
    fetchBenchmarks();
});

const rows = [
    { label: 'Validation (10k txns)', data: validation },
    { label: 'Balance Report', data: balance },
];

// Why a cell has no timing.
const MISSING = {
    validation: { ledger: 'ledger has no validating command' },
};
function missingTitle(row, tool) {
    return (
        (row.data === validation && MISSING.validation[tool]) || 'not measured in the latest run'
    );
}
</script>

<template>
    <div class="benchmark-table-wrapper">
        <table class="benchmark-table">
            <thead>
                <tr>
                    <th></th>
                    <th>
                        <span class="rustledger-name"><span class="rust">rust</span>ledger</span>
                    </th>
                    <th>Beancount</th>
                    <th>Ledger</th>
                    <th>hledger</th>
                    <th>Tackler</th>
                </tr>
            </thead>
            <tbody>
                <tr>
                    <td class="feature">Language</td>
                    <td>Rust</td>
                    <td>Python</td>
                    <td>C++</td>
                    <td>Haskell</td>
                    <td>Rust</td>
                </tr>
                <tr>
                    <td class="feature">Syntax</td>
                    <td>Beancount</td>
                    <td>Beancount</td>
                    <td>Ledger</td>
                    <td>Ledger</td>
                    <td>Tackler</td>
                </tr>
                <tr>
                    <td class="feature">Validation</td>
                    <td>Strict</td>
                    <td>Strict</td>
                    <td>Optional</td>
                    <td>Optional</td>
                    <td>Optional</td>
                </tr>
                <tr v-for="row in rows" :key="row.label">
                    <td class="feature">{{ row.label }}</td>
                    <td
                        v-for="tool in ['rustledger', 'beancount', 'ledger', 'hledger', 'tackler']"
                        :key="tool"
                        :class="{ highlight: tool === 'rustledger' }"
                    >
                        <template v-if="row.data.value[tool]">
                            {{ format(row.data.value[tool].cold) }}
                            <span v-if="row.data.value[tool].warm" class="sub">
                                cached {{ format(row.data.value[tool].warm) }}
                            </span>
                        </template>
                        <span v-else class="na" :title="missingTitle(row, tool)">n/a</span>
                        <span v-if="tool === 'beancount' && row.data.value.beancount2" class="sub">
                            v2 {{ format(row.data.value.beancount2.cold) }}
                            <template v-if="row.data.value.beancount2.warm">
                                / cached {{ format(row.data.value.beancount2.warm) }}
                            </template>
                        </span>
                    </td>
                </tr>
                <tr>
                    <td class="feature">Dependencies</td>
                    <td>None</td>
                    <td>Python + pip</td>
                    <td>None</td>
                    <td>GHC runtime</td>
                    <td>None</td>
                </tr>
                <tr>
                    <td class="feature">Booking methods</td>
                    <td>7</td>
                    <td>7</td>
                    <td>Manual</td>
                    <td>Manual</td>
                    <td title="no lots or cost basis, only @ / = conversion prices">None</td>
                </tr>
                <tr>
                    <td class="feature">Plugins</td>
                    <td>20 + Python</td>
                    <td>Python</td>
                    <td>No</td>
                    <td>No</td>
                    <td>No</td>
                </tr>
                <tr>
                    <td class="feature">WebAssembly</td>
                    <td>Yes</td>
                    <td>No</td>
                    <td>No</td>
                    <td>No</td>
                    <td>No</td>
                </tr>
            </tbody>
        </table>
    </div>
</template>

<style scoped>
.benchmark-table-wrapper {
    overflow-x: auto;
    margin: 2rem 0;
    background: rgba(0, 0, 0, 0.3);
    border-radius: 0.75rem;
    border: 1px solid rgba(255, 255, 255, 0.08);
}

.benchmark-table {
    width: 100%;
    border-collapse: collapse;
    text-align: center;
    font-size: 0.95rem;
}

.benchmark-table th {
    padding: 1.25rem 1.5rem;
    font-weight: 600;
    color: rgba(255, 255, 255, 0.5);
    border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.benchmark-table td {
    padding: 1rem 1.5rem;
    color: rgba(255, 255, 255, 0.5);
    border-bottom: 1px solid rgba(255, 255, 255, 0.05);
}

.benchmark-table tbody tr:last-child td {
    border-bottom: none;
}

.benchmark-table td.feature {
    text-align: left;
    font-weight: 500;
    color: rgba(255, 255, 255, 0.9);
}

.benchmark-table td.highlight {
    color: white;
    font-weight: 500;
}

.benchmark-table .sub {
    display: block;
    font-size: 0.8rem;
    color: rgba(255, 255, 255, 0.4);
    white-space: nowrap;
}

.benchmark-table .na {
    color: rgba(255, 255, 255, 0.35);
    cursor: help;
}

.rustledger-name {
    color: white;
    font-weight: 600;
}

.rustledger-name .rust {
    color: #f97316;
}
</style>
