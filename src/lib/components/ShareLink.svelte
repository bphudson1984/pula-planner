<script>
	let { url } = $props();

	let copied = $state(false);
	let input;
	let timer;

	async function copy() {
		try {
			await navigator.clipboard.writeText(url);
		} catch {
			// Clipboard API needs a secure context — fall back to selecting the text.
			input?.select();
			return;
		}
		copied = true;
		clearTimeout(timer);
		timer = setTimeout(() => (copied = false), 2000);
	}
</script>

<div class="share">
	<div class="text">
		<strong>Share this link with the team</strong>
		<span class="muted">Anyone with the link can add their name and dates.</span>
	</div>
	<div class="control">
		<input bind:this={input} type="text" readonly value={url} onfocus={(e) => e.target.select()} />
		<button class="btn" type="button" onclick={copy}>{copied ? 'Copied ✓' : 'Copy'}</button>
	</div>
</div>

<style>
	.share {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		background: var(--sea-100);
		border: 1px solid color-mix(in srgb, var(--sea-500) 25%, transparent);
		border-radius: var(--radius);
		padding: 1rem 1.15rem;
	}

	.text {
		display: flex;
		flex-direction: column;
		font-size: 0.9375rem;
	}

	.control {
		display: flex;
		gap: 0.5rem;
		flex: 1;
		min-width: 18rem;
	}

	input {
		font-size: 0.875rem;
		font-family: ui-monospace, 'SF Mono', Menlo, Consolas, monospace;
	}

	.muted {
		font-size: 0.8125rem;
	}
</style>
