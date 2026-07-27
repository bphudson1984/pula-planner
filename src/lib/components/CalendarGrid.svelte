<script>
	import { WEEKDAYS, formatLong, isWeekend } from '$lib/dates.js';

	let {
		months,
		minDay,
		maxDay,
		mine,
		counts,
		total,
		interactive = false,
		onpick = () => {}
	} = $props();

	function heat(count) {
		if (!total || !count) return 0;
		return count / total;
	}

	function label(day, count) {
		const who = count === 1 ? '1 person' : `${count} people`;
		return `${formatLong(day)} — ${who} available${mine.has(day) ? ', including you' : ''}`;
	}
</script>

<div class="months">
	{#each months as month (month.key)}
		<section class="month">
			<h3>{month.label}</h3>
			<div class="weekdays" aria-hidden="true">
				{#each WEEKDAYS as day}<span>{day[0]}</span>{/each}
			</div>
			<div class="grid">
				{#each month.cells as day, i (month.key + '-' + i)}
					{#if day === null || day < minDay || day > maxDay}
						<span class="cell out" aria-hidden="true">{day ? day.slice(-2).replace(/^0/, '') : ''}</span>
					{:else}
						{@const count = counts.get(day) ?? 0}
						<button
							type="button"
							class="cell day"
							class:mine={mine.has(day)}
							class:weekend={isWeekend(day)}
							class:empty={count === 0}
							class:hot={heat(count) > 0.55}
							style="--heat: {heat(count)}"
							disabled={!interactive}
							aria-pressed={interactive ? mine.has(day) : undefined}
							aria-label={label(day, count)}
							title={label(day, count)}
							onclick={(event) => onpick(day, event.shiftKey)}
						>
							<span class="num">{Number(day.slice(-2))}</span>
							<span class="count" aria-hidden="true">{count || ''}</span>
						</button>
					{/if}
				{/each}
			</div>
		</section>
	{/each}
</div>

<style>
	.months {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(15.5rem, 1fr));
		gap: 1.75rem;
	}

	h3 {
		font-size: 0.9375rem;
		margin-bottom: 0.6rem;
	}

	.weekdays,
	.grid {
		display: grid;
		grid-template-columns: repeat(7, 1fr);
		gap: 4px;
	}

	.weekdays {
		margin-bottom: 4px;
	}

	.weekdays span {
		text-align: center;
		font-size: 0.6875rem;
		font-weight: 700;
		color: var(--muted);
	}

	.cell {
		position: relative;
		aspect-ratio: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		border-radius: 9px;
		font-size: 0.875rem;
		font-variant-numeric: tabular-nums;
	}

	.out {
		color: color-mix(in srgb, var(--muted) 35%, transparent);
		font-size: 0.8125rem;
	}

	.day {
		border: 1px solid var(--border);
		color: var(--text);
		background: color-mix(in srgb, var(--sea-500) calc(var(--heat) * 65%), var(--surface));
	}

	.day.weekend.empty {
		background: var(--surface-2);
	}

	.day:not(:disabled):hover {
		border-color: var(--sea-500);
	}

	.day:disabled {
		cursor: default;
	}

	.day.mine {
		border: 2px solid var(--sea-700);
		font-weight: 700;
	}

	.day.mine::after {
		content: '';
		position: absolute;
		inset-inline-end: 3px;
		inset-block-start: 3px;
		width: 5px;
		height: 5px;
		border-radius: 50%;
		background: var(--sand);
	}

	.num {
		line-height: 1;
	}

	.count {
		font-size: 0.625rem;
		line-height: 1;
		height: 0.7rem;
		font-weight: 600;
		color: var(--muted);
	}

	/* Once the tile is saturated enough, switch to dark ink for contrast. */
	.day.hot {
		color: #04222a;
	}

	.day.hot .count {
		color: color-mix(in srgb, #04222a 70%, transparent);
	}
</style>
