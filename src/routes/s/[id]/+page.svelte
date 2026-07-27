<script>
	import { enhance } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import { onMount } from 'svelte';
	import CalendarGrid from '$lib/components/CalendarGrid.svelte';
	import PeopleGrid from '$lib/components/PeopleGrid.svelte';
	import ShareLink from '$lib/components/ShareLink.svelte';
	import { buildMonths, daysBetween, eachDay, formatDay, formatLong, isWeekend } from '$lib/dates.js';

	let { data, form } = $props();

	const session = $derived(data.session);
	const allDays = $derived(eachDay(session.startDate, session.endDate));
	const months = $derived(buildMonths(session.startDate, session.endDate));
	const serverMe = $derived(data.participants.find((p) => p.id === data.meId) ?? null);

	/* ---- my picks: held locally so clicks feel instant, re-synced from the
	       server whenever a fresh payload arrives ------------------------- */
	const initial = data.participants.find((p) => p.id === data.meId)?.days ?? [];
	let myDays = $state(new Set(initial));
	let syncKey = initial.join(',');

	$effect(() => {
		const days = serverMe?.days ?? [];
		const key = days.join(',');
		if (key !== syncKey) {
			syncKey = key;
			myDays = new Set(days);
		}
	});

	const people = $derived(
		data.participants.map((p) =>
			p.id === data.meId ? { ...p, days: [...myDays].sort() } : p
		)
	);

	const namesByDay = $derived.by(() => {
		const map = new Map(allDays.map((day) => [day, []]));
		for (const person of people) {
			for (const day of person.days) map.get(day)?.push(person.name);
		}
		return map;
	});

	const counts = $derived(new Map([...namesByDay].map(([day, names]) => [day, names.length])));

	/** The days with the widest overlap — what the trip should be booked around. */
	const best = $derived.by(() => {
		let top = 0;
		for (const n of counts.values()) top = Math.max(top, n);
		if (top === 0) return { count: 0, days: [] };
		return { count: top, days: allDays.filter((day) => counts.get(day) === top) };
	});

	/* ---- saving ------------------------------------------------------- */
	let pending = $state(0);
	let saveError = $state('');
	let lastClicked = null;

	async function save(days, available) {
		pending++;
		try {
			const res = await fetch(`/s/${session.id}/availability`, {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ days, available })
			});
			if (!res.ok) throw new Error(await res.text());
			saveError = '';
		} catch {
			saveError = "Couldn't save that change — your dates have been reloaded from the server.";
			syncKey = null; // force the next payload to overwrite the local guess
			await invalidateAll();
		} finally {
			pending--;
		}
	}

	function apply(days, available) {
		const changed = days.filter((day) => myDays.has(day) !== available);
		if (!changed.length) return;

		const next = new Set(myDays);
		for (const day of changed) {
			if (available) next.add(day);
			else next.delete(day);
		}
		myDays = next;
		syncKey = null;
		save(changed, available);
	}

	function pick(day, shiftKey) {
		const available = !myDays.has(day);
		if (shiftKey && lastClicked) {
			const [from, to] = lastClicked <= day ? [lastClicked, day] : [day, lastClicked];
			apply(
				allDays.filter((d) => d >= from && d <= to),
				available
			);
		} else {
			apply([day], available);
		}
		lastClicked = day;
	}

	/* ---- keep the page fresh while others are picking ------------------ */
	onMount(() => {
		const tick = setInterval(() => {
			if (pending === 0 && document.visibilityState === 'visible') invalidateAll();
		}, 15_000);

		try {
			const key = 'pula:sessions';
			const seen = JSON.parse(localStorage.getItem(key) ?? '[]').filter((s) => s.id !== session.id);
			seen.unshift({
				id: session.id,
				title: session.title,
				startDate: session.startDate,
				endDate: session.endDate
			});
			localStorage.setItem(key, JSON.stringify(seen.slice(0, 12)));
		} catch {
			// A private-mode browser without localStorage is not worth failing over.
		}

		return () => clearInterval(tick);
	});

	const nights = $derived(daysBetween(session.startDate, session.endDate) + 1);
</script>

<svelte:head>
	<title>{session.title} · Pula Planner</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<p class="back"><a href="/">← Pula Planner</a></p>

<header class="head">
	<h1>{session.title}</h1>
	<p class="meta">
		<span class="chip">{formatLong(session.startDate)} → {formatLong(session.endDate)}</span>
		<span class="muted">{nights} days in the window</span>
		<span class="muted">·</span>
		<span class="muted">
			{people.length}
			{people.length === 1 ? 'person' : 'people'} so far
		</span>
	</p>
	{#if session.notes}
		<p class="notes">{session.notes}</p>
	{/if}
</header>

<ShareLink url={data.shareUrl} />

{#if !serverMe}
	<div class="card join">
		<h2>Add your name to get started</h2>
		<p class="muted">Then tick every date you could travel — the more the better.</p>
		<form method="POST" action="?/join" use:enhance>
			<input
				type="text"
				name="name"
				placeholder="Your name"
				maxlength="60"
				required
				autocomplete="name"
			/>
			<button class="btn" type="submit">Join</button>
		</form>
		{#if form?.error}
			<p class="error">{form.error}</p>
		{/if}
		<p class="hint muted">
			Already added your name on this device before? Enter the same name to pick up where you left
			off.
		</p>
	</div>
{/if}

<div class="card picker">
	<div class="picker-head">
		<div>
			<h2>{serverMe ? 'Your dates' : 'Everyone’s dates so far'}</h2>
			{#if serverMe}
				<p class="muted">
					Planning as <strong>{serverMe.name}</strong> · {myDays.size} selected
					{#if pending > 0}<span class="saving">saving…</span>{/if}
				</p>
			{:else}
				<p class="muted">The darker a date, the more of the team can make it.</p>
			{/if}
		</div>
		{#if serverMe}
			<div class="tools">
				<button class="btn secondary" type="button" onclick={() => apply(allDays, true)}>
					Select all
				</button>
				<button
					class="btn secondary"
					type="button"
					onclick={() => apply(allDays.filter(isWeekend), true)}
				>
					Weekends
				</button>
				<button class="btn secondary" type="button" onclick={() => apply([...myDays], false)}>
					Clear
				</button>
			</div>
		{/if}
	</div>

	{#if saveError}
		<p class="error">{saveError}</p>
	{/if}

	{#if serverMe}
		<p class="tip muted">
			Click a date to toggle it. <kbd>Shift</kbd>-click to fill everything between two dates.
		</p>
	{/if}

	<CalendarGrid
		{months}
		minDay={session.startDate}
		maxDay={session.endDate}
		mine={myDays}
		{counts}
		total={people.length}
		interactive={!!serverMe}
		onpick={pick}
	/>

	<div class="legend">
		{#if serverMe}<span><i class="swatch mine"></i> Your pick</span>{/if}
		<span><i class="swatch none"></i> Nobody</span>
		<span><i class="swatch some"></i> Some</span>
		<span><i class="swatch all"></i> Everyone</span>
	</div>
</div>

<section class="card overlap">
	<h2>Best overlap</h2>
	{#if best.count === 0}
		<p class="muted">Nobody has picked any dates yet.</p>
	{:else}
		<p class="headline">
			<strong>{best.count} of {people.length}</strong>
			{best.count === people.length ? '— everyone can make' : 'can make'}
			{best.days.length}
			{best.days.length === 1 ? 'date' : 'dates'}
		</p>
		<ul class="best">
			{#each best.days as day (day)}
				<li class:weekend={isWeekend(day)}>
					<strong>{formatDay(day)}</strong>
					<span class="muted">{namesByDay.get(day).join(', ')}</span>
				</li>
			{/each}
		</ul>
	{/if}
</section>

<section class="who">
	<h2>Who can make what</h2>
	{#if people.length === 0}
		<p class="muted">No one has joined yet. Send the link above to the team.</p>
	{:else}
		<PeopleGrid {people} days={allDays} {counts} meId={data.meId} />
	{/if}
</section>

{#if serverMe}
	<footer class="footer">
		<form method="POST" action="?/signOut" use:enhance>
			<button class="btn ghost" type="submit">Not {serverMe.name}?</button>
		</form>
		<form
			method="POST"
			action="?/remove"
			use:enhance={({ cancel }) => {
				if (!confirm('Remove your name and all of your dates from this session?')) cancel();
			}}
		>
			<button class="btn ghost" type="submit">Remove me from this trip</button>
		</form>
	</footer>
{/if}

<style>
	.back {
		margin: 0 0 1.25rem;
		font-size: 0.875rem;
	}

	.back a {
		text-decoration: none;
		color: var(--muted);
	}

	.back a:hover {
		color: var(--sea-700);
	}

	.head {
		margin-bottom: 1.25rem;
	}

	h1 {
		font-size: clamp(1.6rem, 4vw, 2.25rem);
	}

	.meta {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
		margin: 0.65rem 0 0;
		font-size: 0.9375rem;
	}

	.chip {
		background: var(--surface-2);
		border: 1px solid var(--border);
		border-radius: 999px;
		padding: 0.15rem 0.7rem;
		font-weight: 600;
		font-size: 0.875rem;
	}

	.notes {
		margin: 0.9rem 0 0;
		padding-left: 0.85rem;
		border-left: 3px solid var(--sand);
		color: var(--muted);
		white-space: pre-wrap;
	}

	.card {
		margin-top: 1.5rem;
	}

	.join h2 {
		font-size: 1.125rem;
	}

	.join p {
		margin: 0.35rem 0 1rem;
	}

	.join form {
		display: flex;
		gap: 0.6rem;
		flex-wrap: wrap;
	}

	.join input {
		flex: 1;
		min-width: 14rem;
	}

	.join .error {
		margin-top: 1rem;
	}

	.hint {
		font-size: 0.8125rem;
		margin: 1rem 0 0 !important;
	}

	.picker-head {
		display: flex;
		flex-wrap: wrap;
		gap: 1rem;
		align-items: flex-start;
		justify-content: space-between;
		margin-bottom: 1rem;
	}

	.picker-head h2 {
		font-size: 1.125rem;
	}

	.picker-head p {
		margin: 0.2rem 0 0;
		font-size: 0.9375rem;
	}

	.saving {
		margin-left: 0.5rem;
		color: var(--sea-700);
		font-size: 0.8125rem;
	}

	.tools {
		display: flex;
		gap: 0.5rem;
		flex-wrap: wrap;
	}

	.tools .btn {
		padding: 0.45rem 0.8rem;
		font-size: 0.875rem;
	}

	.tip {
		font-size: 0.875rem;
		margin: 0 0 1.25rem;
	}

	kbd {
		font-family: inherit;
		font-size: 0.75rem;
		border: 1px solid var(--border);
		border-bottom-width: 2px;
		border-radius: 5px;
		padding: 0.05rem 0.35rem;
		background: var(--surface-2);
	}

	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: 1rem;
		margin-top: 1.5rem;
		font-size: 0.8125rem;
		color: var(--muted);
	}

	.legend span {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
	}

	.swatch {
		width: 14px;
		height: 14px;
		border-radius: 4px;
		border: 1px solid var(--border);
	}

	.swatch.none {
		background: var(--surface);
	}
	.swatch.some {
		background: color-mix(in srgb, var(--sea-500) 32%, var(--surface));
	}
	.swatch.all {
		background: color-mix(in srgb, var(--sea-500) 65%, var(--surface));
	}
	.swatch.mine {
		background: var(--surface);
		border: 2px solid var(--sea-700);
	}

	.overlap h2,
	.who h2 {
		font-size: 1.125rem;
	}

	.headline {
		margin: 0.5rem 0 1rem;
		font-size: 1rem;
	}

	.headline strong {
		color: var(--sea-700);
	}

	.best {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 0.4rem;
	}

	.best li {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.25rem 0.75rem;
		background: var(--surface-2);
		border-radius: 9px;
		padding: 0.5rem 0.8rem;
		font-size: 0.9375rem;
	}

	.best li.weekend {
		background: var(--sand-soft);
	}

	.best li .muted {
		font-size: 0.875rem;
	}

	.who {
		margin-top: 2.25rem;
	}

	.who h2 {
		margin-bottom: 0.85rem;
	}

	.footer {
		display: flex;
		gap: 0.5rem;
		flex-wrap: wrap;
		margin-top: 2.5rem;
		padding-top: 1.25rem;
		border-top: 1px solid var(--border);
	}
</style>
