<script lang="ts">
	import { i18n } from '$lib/i18n.svelte.js';
	import type { TrackedFood } from '$lib/types.js';

	let {
		date,
		foods,
		initialSelectedIds = [],
		onSave,
		onCancel
	}: {
		date: string;
		foods: TrackedFood[];
		initialSelectedIds?: string[];
		onSave: (date: string, foodIds: string[]) => void;
		onCancel: () => void;
	} = $props();

	const uid = $props.id();
	// svelte-ignore state_referenced_locally -- intentional one-time seed; the modal is remounted fresh each time it opens
	let dateInput = $state(date);
	// svelte-ignore state_referenced_locally -- intentional one-time seed; the modal is remounted fresh each time it opens
	let selectedIds = $state<string[]>([...initialSelectedIds]);

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') {
			event.preventDefault();
			onCancel();
		}
	}

	function toggleFood(id: string) {
		selectedIds = selectedIds.includes(id)
			? selectedIds.filter((x) => x !== id)
			: [...selectedIds, id];
	}

	function submit() {
		if (!dateInput) return;
		onSave(dateInput, selectedIds);
	}
</script>

<svelte:window onkeydown={handleKeydown} />

<div class="fixed inset-0 z-30 flex items-center justify-center bg-slate-900/50 p-4">
	<button
		type="button"
		class="absolute inset-0 h-full w-full cursor-default"
		aria-label={i18n.t('food_log_cancel')}
		onclick={onCancel}
	></button>
	<div
		role="dialog"
		aria-modal="true"
		aria-labelledby="{uid}-title"
		tabindex="-1"
		class="relative w-full max-w-sm rounded-2xl bg-white p-6 shadow-lg"
	>
		<h2 id="{uid}-title" class="text-base font-semibold text-slate-900">
			{i18n.t('food_log_modal_title')}
		</h2>
		<div class="mt-4 space-y-3">
			<div>
				<label for="{uid}-date" class="mb-1 block text-xs font-medium text-slate-600">
					{i18n.t('food_log_date_label')}
				</label>
				<input
					id="{uid}-date"
					type="date"
					bind:value={dateInput}
					class="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1"
				/>
			</div>
			<div class="space-y-1" role="group" aria-label={i18n.t('food_log_modal_title')}>
				{#if foods.length === 0}
					<p class="text-center text-sm text-slate-600 py-4">{i18n.t('food_log_empty')}</p>
				{:else}
					{#each foods as food (food.id)}
						{@const checkboxId = `${uid}-food-${food.id}`}
						<label
							for={checkboxId}
							class="flex items-center gap-3 rounded-xl bg-slate-50 px-3 py-2.5 cursor-pointer hover:bg-slate-100 transition-colors motion-reduce:transition-none"
						>
							<input
								id={checkboxId}
								type="checkbox"
								checked={selectedIds.includes(food.id)}
								onchange={() => toggleFood(food.id)}
								class="h-5 w-5 shrink-0 rounded border-slate-300 text-blue-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1"
							/>
							<span class="text-sm font-medium text-slate-800">{food.name}</span>
						</label>
					{/each}
				{/if}
			</div>
		</div>
		<div class="mt-5 flex gap-3">
			<button
				onclick={onCancel}
				class="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 min-h-[44px]"
			>
				{i18n.t('food_log_cancel')}
			</button>
			<button
				onclick={submit}
				class="flex-1 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 min-h-[44px]"
			>
				{i18n.t('food_log_save')}
			</button>
		</div>
	</div>
</div>
