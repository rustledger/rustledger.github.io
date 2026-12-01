<script setup>
import { useData } from 'vitepress';

// Computed in .vitepress/config.js: stable links to /next/ until a release has the page.
const { theme } = useData();
</script>

# How does rustledger compare?

Plain text accounting tools at a glance.

<BenchmarkTable />

## Performance Benchmarks

<div class="benchmark-charts">
  <img src="https://raw.githubusercontent.com/rustledger/rustledger/benchmarks/.github/badges/validation-chart.svg" alt="Validation Benchmark" class="benchmark-chart" />
  <img src="https://raw.githubusercontent.com/rustledger/rustledger/benchmarks/.github/badges/balance-chart.svg" alt="Balance Report Benchmark" class="benchmark-chart" />
  <img src="https://raw.githubusercontent.com/rustledger/rustledger/benchmarks/.github/badges/throughput-chart.svg" alt="Throughput: transactions per second against journal size, one line per tool, flat balance report, first run" class="benchmark-chart" />
  <img src="https://raw.githubusercontent.com/rustledger/rustledger/benchmarks/.github/badges/memory-chart.svg" alt="Memory: peak resident memory against journal size, one line per tool, flat balance report, first run" class="benchmark-chart" />
</div>

<p class="benchmark-note">Benchmarks run nightly, built from <code>main</code>, on hledger's synthetic 10K-transaction journal (the one hledger's own <a href="https://hledger.org/PERFORMANCE.html#other-apps">comparison</a> uses), converted for the beancount-syntax tools. Cold: caches off, every run parses the whole file. Warm: each tool's own load cache on, as in everyday use (ledger, hledger and Tackler have none). Speedups compare against beancount 3 in the same mode. Wall-clock on shared CI runners, so expect about ±15% noise. <a :href="theme.performancePage.href" :target="theme.performancePage.target">Full comparison →</a> <a href="https://github.com/rustledger/rustledger/actions/workflows/bench.yml">View workflow →</a></p>

<details class="benchmark-details">
<summary><strong>Benchmark details</strong></summary>

**What's measured:**
- **Validation**: Parse ledger + validate (`rledger check`, `bean-check`, `hledger check`, Tackler with no reports; ledger has no validating command)
- **Balance Report**: Parse + compute each account's flat balance

**Memory efficiency:**
Peak memory for every tool, at 10K, 100K and 1M transactions, is in the <a :href="theme.performancePage.href" :target="theme.performancePage.target">Performance</a> page's tables (each cell gives the time and the peak memory), and plotted against journal size in the memory chart above (<a href="https://raw.githubusercontent.com/rustledger/rustledger/benchmarks/.github/badges/memory-chart.svg"><code>memory-chart.svg</code></a>).

**Run locally:**
```bash
# Quick comparison (requires nix)
nix develop .#bench
./scripts/bench.sh

# Criterion micro-benchmarks
cargo bench -p rustledger-core
cargo bench -p rustledger-parser
```

See [benchmarking.md](https://github.com/rustledger/rustledger/blob/main/docs/development/benchmarking.md) for detailed benchmark documentation.

</details>

<style>
.benchmark-charts {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
  margin: 2rem 0;
}

.benchmark-chart {
  width: 100%;
  border-radius: 0.5rem;
  background: rgba(255, 255, 255, 0.02);
  border: 1px solid rgba(255, 255, 255, 0.1);
}

.benchmark-note {
  font-size: 0.85rem;
  color: rgba(255, 255, 255, 0.5);
  margin-top: -0.5rem;
}

.benchmark-note a {
  color: #f97316;
}

.benchmark-details {
  margin-top: 1.5rem;
  padding: 1rem;
  background: rgba(255, 255, 255, 0.02);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 0.5rem;
}

.benchmark-details summary {
  cursor: pointer;
  color: rgba(255, 255, 255, 0.8);
}

.benchmark-details summary:hover {
  color: white;
}
</style>
