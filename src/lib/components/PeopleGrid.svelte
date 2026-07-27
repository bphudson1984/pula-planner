<script>
	import { WEEKDAYS, formatLong, isWeekend, weekdayIndex } from '$lib/dates.js';

	let { people, days, counts, meId } = $props();
</script>

<div class="scroller">
	<table>
		<thead>
			<tr>
				<th class="corner" scope="col">Who</th>
				{#each days as day (day)}
					<th scope="col" class:weekend={isWeekend(day)} title={formatLong(day)}>
						<span class="dow">{WEEKDAYS[weekdayIndex(day)][0]}</span>
						<span class="dom">{Number(day.slice(-2))}</span>
					</th>
				{/each}
			</tr>
		</thead>
		<tbody>
			{#each people as person (person.id)}
				{@const chosen = new Set(person.days)}
				<tr>
					<th scope="row" class="name" class:me={person.id === meId}>
						<span>{person.name}</span>
						<small>{chosen.size}</small>
					</th>
					{#each days as day (day)}
						<td
							class:on={chosen.has(day)}
							class:weekend={isWeekend(day)}
							title="{person.name} — {formatLong(day)}: {chosen.has(day) ? 'available' : 'not available'}"
						>
							<span class="visually-hidden">{chosen.has(day) ? 'available' : 'not available'}</span>
						</td>
					{/each}
				</tr>
			{/each}
		</tbody>
		<tfoot>
			<tr>
				<th scope="row" class="name total">Total</th>
				{#each days as day (day)}
					<td class="tally" class:weekend={isWeekend(day)}>{counts.get(day) || ''}</td>
				{/each}
			</tr>
		</tfoot>
	</table>
</div>

<style>
	.scroller {
		overflow-x: auto;
		border: 1px solid var(--border);
		border-radius: var(--radius);
		background: var(--surface);
	}

	table {
		border-collapse: separate;
		border-spacing: 0;
		font-size: 0.8125rem;
	}

	th,
	td {
		padding: 0;
		text-align: center;
		font-weight: 500;
	}

	thead th {
		min-width: 30px;
		padding: 0.5rem 0.25rem;
		color: var(--muted);
		font-size: 0.6875rem;
		line-height: 1.15;
		border-bottom: 1px solid var(--border);
	}

	thead th .dow {
		display: block;
		opacity: 0.7;
	}

	thead th .dom {
		display: block;
		font-weight: 700;
		font-variant-numeric: tabular-nums;
		color: var(--text);
	}

	.weekend {
		background: var(--surface-2);
	}

	.corner,
	.name {
		position: sticky;
		left: 0;
		z-index: 1;
		background: var(--surface);
		text-align: left;
		white-space: nowrap;
		padding: 0.4rem 0.85rem;
		min-width: 9rem;
		max-width: 14rem;
		border-right: 1px solid var(--border);
		font-weight: 600;
	}

	.corner {
		color: var(--muted);
		font-size: 0.6875rem;
		text-transform: uppercase;
		letter-spacing: 0.04em;
		border-bottom: 1px solid var(--border);
	}

	.name {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 0.75rem;
	}

	.name span {
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.name small {
		color: var(--muted);
		font-weight: 500;
		font-variant-numeric: tabular-nums;
	}

	.name.me {
		color: var(--sea-700);
	}

	.name.me::before {
		content: '';
		position: absolute;
		left: 0;
		top: 0;
		bottom: 0;
		width: 3px;
		background: var(--sand);
	}

	tbody tr:hover td,
	tbody tr:hover .name {
		background: color-mix(in srgb, var(--sea-500) 7%, var(--surface));
	}

	tbody td {
		height: 30px;
		border-bottom: 1px solid color-mix(in srgb, var(--border) 55%, transparent);
	}

	tbody td.on {
		background: var(--sea-500);
		box-shadow: inset 0 0 0 1.5px var(--surface);
	}

	tbody tr:hover td.on {
		background: var(--sea-700);
	}

	tfoot .tally {
		padding: 0.4rem 0.25rem;
		font-weight: 700;
		font-variant-numeric: tabular-nums;
		color: var(--muted);
		border-top: 1px solid var(--border);
	}

	tfoot .total {
		border-top: 1px solid var(--border);
		text-transform: uppercase;
		font-size: 0.6875rem;
		letter-spacing: 0.04em;
		color: var(--muted);
	}
</style>
