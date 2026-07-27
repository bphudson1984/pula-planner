<script>
	import { page } from '$app/state';
</script>

<svelte:head>
	<title>{page.status} · Pula Planner</title>
</svelte:head>

<div class="wrap">
	<p class="status">{page.status}</p>
	<h1>{page.error?.message ?? 'Something went wrong.'}</h1>
	<p class="muted">
		If someone sent you this link, ask them to double-check it — planning sessions are only reachable
		by their exact address.
	</p>
	<a class="btn" href="/">Start a new planning session</a>
</div>

<style>
	.wrap {
		max-width: 32rem;
		padding: 5rem 0;
	}

	.status {
		font-weight: 700;
		color: var(--sea-700);
		margin: 0 0 0.5rem;
		letter-spacing: 0.06em;
	}

	h1 {
		font-size: 1.75rem;
	}

	.muted {
		margin: 1rem 0 2rem;
	}

	a.btn {
		text-decoration: none;
	}
</style>
