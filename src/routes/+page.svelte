<script>
	import { enhance } from '$app/forms';
	import { addDays, formatLong, todayISO } from '$lib/dates.js';
	import { onMount } from 'svelte';

	let { form } = $props();

	let submitting = $state(false);
	let recent = $state([]);

	// There are no accounts, so the only record of "sessions I've seen" lives
	// in this browser.
	onMount(() => {
		try {
			recent = JSON.parse(localStorage.getItem('pula:sessions') ?? '[]');
		} catch {
			recent = [];
		}
	});

	function forget(id) {
		recent = recent.filter((s) => s.id !== id);
		localStorage.setItem('pula:sessions', JSON.stringify(recent));
	}

	const defaultStart = addDays(todayISO(), 30);
	const defaultEnd = addDays(todayISO(), 90);
</script>

<svelte:head>
	<title>Pula Planner</title>
	<meta name="description" content="Find the dates that work for everyone on the team trip." />
</svelte:head>

<header class="hero">
	<p class="eyebrow">🏖️ Pula Planner</p>
	<h1>When can everyone actually go?</h1>
	<p class="lede">
		Create a planning session, share the link with the team, and let everyone tick the dates they
		can make. The overlap shows up as it fills in.
	</p>
</header>

<div class="card create">
	<h2>New planning session</h2>

	<form
		method="POST"
		action="?/create"
		use:enhance={() => {
			submitting = true;
			return async ({ update, result }) => {
				// The action redirects on success, so this only runs on failure.
				if (result.type !== 'redirect') submitting = false;
				await update();
			};
		}}
	>
		<div class="field">
			<label for="title">Trip name</label>
			<input
				id="title"
				name="title"
				type="text"
				placeholder="Team trip to Pula"
				value={form?.title ?? ''}
				maxlength="120"
			/>
		</div>

		<div class="row">
			<div class="field">
				<label for="startDate">Earliest possible date</label>
				<input
					id="startDate"
					name="startDate"
					type="date"
					required
					value={form?.startDate ?? defaultStart}
				/>
			</div>
			<div class="field">
				<label for="endDate">Latest possible date</label>
				<input
					id="endDate"
					name="endDate"
					type="date"
					required
					value={form?.endDate ?? defaultEnd}
				/>
			</div>
		</div>

		<div class="field">
			<label for="notes">Notes for the team <span class="optional">optional</span></label>
			<textarea
				id="notes"
				name="notes"
				placeholder="Flights from Stansted, 3–4 nights, avoid the last week of August…"
				maxlength="1000">{form?.notes ?? ''}</textarea
			>
		</div>

		{#if form?.error}
			<p class="error">{form.error}</p>
		{/if}

		<button class="btn" type="submit" disabled={submitting}>
			{submitting ? 'Creating…' : 'Create planning session'}
		</button>
	</form>
</div>

{#if recent.length}
	<section class="recent">
		<h2>Sessions on this device</h2>
		<ul>
			{#each recent as session (session.id)}
				<li>
					<a href="/s/{session.id}">
						<strong>{session.title}</strong>
						<span class="muted">{formatLong(session.startDate)} → {formatLong(session.endDate)}</span>
					</a>
					<button class="btn ghost" onclick={() => forget(session.id)}>Forget</button>
				</li>
			{/each}
		</ul>
	</section>
{/if}

<style>
	.hero {
		padding: 3rem 0 2rem;
		max-width: 34rem;
	}

	.eyebrow {
		font-weight: 700;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		font-size: 0.8125rem;
		color: var(--sea-700);
		margin: 0 0 0.75rem;
	}

	h1 {
		font-size: clamp(2rem, 5vw, 2.75rem);
	}

	.lede {
		color: var(--muted);
		font-size: 1.0625rem;
		margin: 0.85rem 0 0;
	}

	.create {
		box-shadow: var(--shadow-md);
	}

	.create h2 {
		font-size: 1.125rem;
		margin-bottom: 1.25rem;
	}

	.field {
		margin-bottom: 1.1rem;
	}

	.row {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 1rem;
	}

	.optional {
		text-transform: none;
		letter-spacing: 0;
		font-weight: 400;
		opacity: 0.7;
	}

	.error {
		margin: 0 0 1rem;
	}

	.recent {
		margin-top: 2.5rem;
	}

	.recent h2 {
		font-size: 0.8125rem;
		text-transform: uppercase;
		letter-spacing: 0.04em;
		color: var(--muted);
		margin-bottom: 0.75rem;
	}

	.recent ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 0.5rem;
	}

	.recent li {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: 10px;
		padding: 0.35rem 0.5rem 0.35rem 0.9rem;
	}

	.recent a {
		flex: 1;
		display: flex;
		flex-wrap: wrap;
		gap: 0.15rem 0.75rem;
		align-items: baseline;
		text-decoration: none;
		color: inherit;
		padding: 0.35rem 0;
	}

	.recent a:hover strong {
		color: var(--sea-700);
	}

	.recent .muted {
		font-size: 0.875rem;
	}

	@media (max-width: 560px) {
		.row {
			grid-template-columns: 1fr;
		}
	}
</style>
