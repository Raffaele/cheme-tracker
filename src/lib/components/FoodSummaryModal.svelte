<script lang="ts">
	import { i18n } from '$lib/i18n.svelte.js';
	import type { FoodSummaryEntry } from '$lib/types.js';

	let {
		summary,
		onClose
	}: {
		summary: FoodSummaryEntry[];
		onClose: () => void;
	} = $props();

	const uid = $props.id();

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') {
			event.preventDefault();
			onClose();
		}
	}

	function lastEatenLabel(days: number | null): string {
		if (days === null) return i18n.t('food_summary_never');
		if (days === 0) return i18n.t('food_summary_last_eaten_today');
		return i18n.t('food_summary_last_eaten_days').replace('{days}', String(days));
	}
</script>

<svelte:window onkeydown={handleKeydown} />

<div class="fixed inset-0 z-30 flex items-center justify-center bg-slate-900/50 p-4">
	<button
		type="button"
		class="absolute inset-0 h-full w-full cursor-default"
		aria-label={i18n.t('food_summary_close')}
		onclick={onClose}
	></button>
	<div
		role="dialog"
		aria-modal="true"
		aria-labelledby="{uid}-title"
		tabindex="-1"
		class="relative w-full max-w-sm rounded-2xl bg-white p-6 shadow-lg"
	>
		<h2 id="{uid}-title" class="text-base font-semibold text-slate-900">
			{i18n.t('food_summary_modal_title')}
		</h2>
		<div class="mt-4 space-y-2">
			{#if summary.length === 0}
				<p class="text-center text-sm text-slate-600 py-4">{i18n.t('food_summary_empty')}</p>
			{:else}
				{#each summary as entry (entry.id)}
					<div class="rounded-xl bg-slate-50 px-3 py-2.5">
						<p class="text-sm font-medium text-slate-800">{entry.name}</p>
						<p class="text-xs text-slate-600">
							{i18n.t('food_summary_count_label').replace('{count}', String(entry.countLast7Days))}
						</p>
						<p class="text-xs text-slate-600">{lastEatenLabel(entry.daysSinceLastEaten)}</p>
					</div>
				{/each}
			{/if}
		</div>
		<div class="mt-5">
			<button
				onclick={onClose}
				class="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 min-h-[44px]"
			>
				{i18n.t('food_summary_close')}
			</button>
		</div>
	</div>
</div>
