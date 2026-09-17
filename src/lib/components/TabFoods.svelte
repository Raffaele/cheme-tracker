<script lang="ts">
	import { tracker } from '$lib/tracker.svelte.js';
	import { i18n } from '$lib/i18n.svelte.js';
	import type { FoodItem } from '$lib/types.js';
	import ConfirmDialog from './ConfirmDialog.svelte';
	import FoodConsumptionModal from './FoodConsumptionModal.svelte';
	import FoodSummaryModal from './FoodSummaryModal.svelte';

	type FoodSubTab = 'consume' | 'history';
	let activeSubTab = $state<FoodSubTab>('consume');

	function todayDateString(): string {
		const n = new Date();
		return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`;
	}

	function formatLogDate(dateStr: string): { day: string; weekday: string } {
		const d = new Date(dateStr + 'T00:00:00');
		return {
			day: d.toLocaleDateString(i18n.locale, { day: 'numeric', month: 'short' }),
			weekday: d.toLocaleDateString(i18n.locale, { weekday: 'short' })
		};
	}

	let logModalDate = $state<string | null>(null);
	let showSummaryModal = $state(false);

	function saveFoodLog(date: string, foodIds: string[]) {
		tracker.setFoodConsumptionLog(date, foodIds);
		logModalDate = null;
	}

	let showFoodForm = $state(false);
	let newFood = $state({ name: '', days: 1 });
	let foodPendingRemoval = $state<FoodItem | null>(null);
	let removalTriggerEl: HTMLElement | null = null;

	function submitFood() {
		if (newFood.name.trim() && newFood.days >= 0) {
			tracker.addFood(newFood.name.trim(), newFood.days);
			newFood = { name: '', days: 1 };
			showFoodForm = false;
		}
	}

	function requestRemoveFood(food: FoodItem, event: MouseEvent) {
		removalTriggerEl = event.currentTarget as HTMLElement;
		foodPendingRemoval = food;
	}

	function closeRemoveDialog() {
		foodPendingRemoval = null;
		removalTriggerEl?.focus();
		removalTriggerEl = null;
	}

	function confirmRemoveFood() {
		if (foodPendingRemoval) {
			tracker.removeFood(foodPendingRemoval.id);
		}
		closeRemoveDialog();
	}
</script>

<div class="flex gap-1 rounded-xl bg-slate-100 p-1" role="tablist" aria-label={i18n.t('tab_foods')}>
	<button
		type="button"
		role="tab"
		aria-selected={activeSubTab === 'consume'}
		onclick={() => (activeSubTab = 'consume')}
		class="flex-1 rounded-lg py-2 text-xs font-medium transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 min-h-[40px] {activeSubTab ===
		'consume'
			? 'bg-white text-slate-900 shadow-sm'
			: 'text-slate-600 hover:text-slate-800'}"
	>
		{i18n.t('food_tab_consume')}
	</button>
	<button
		type="button"
		role="tab"
		aria-selected={activeSubTab === 'history'}
		onclick={() => (activeSubTab = 'history')}
		class="flex-1 rounded-lg py-2 text-xs font-medium transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 min-h-[40px] {activeSubTab ===
		'history'
			? 'bg-white text-slate-900 shadow-sm'
			: 'text-slate-600 hover:text-slate-800'}"
	>
		{i18n.t('food_tab_history')}
	</button>
</div>

{#if activeSubTab === 'consume'}
	<div class="rounded-2xl bg-white p-6 shadow-sm border border-slate-200">
		<div class="flex items-center justify-between">
			<h2 class="text-sm font-semibold uppercase tracking-widest text-slate-600">
				{i18n.t('food_title')}
			</h2>
			<button
				onclick={() => (showFoodForm = !showFoodForm)}
				aria-expanded={showFoodForm}
				class="rounded-lg bg-slate-100 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-200 transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1 min-h-[44px]"
			>
				{showFoodForm ? i18n.t('food_cancel') : i18n.t('food_add')}
			</button>
		</div>

		{#if showFoodForm}
			<div class="mt-4 space-y-3 rounded-xl bg-slate-50 p-4">
				<div>
					<label for="food-name" class="sr-only">{i18n.t('food_name_input')}</label>
					<input
						id="food-name"
						type="text"
						bind:value={newFood.name}
						placeholder={i18n.t('food_name_input')}
						class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1"
					/>
				</div>
				<div class="flex items-center gap-3">
					<label for="food-days" class="text-xs font-medium text-slate-700 whitespace-nowrap">{i18n.t('food_days_input')}</label>
					<input
						id="food-days"
						type="number"
						min="0"
						step="1"
						bind:value={newFood.days}
						class="w-24 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1"
					/>
				</div>
				<button
					onclick={submitFood}
					class="w-full rounded-lg bg-blue-600 py-2.5 text-sm font-medium text-white hover:bg-blue-700 transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 min-h-[44px]"
				>
					{i18n.t('food_save')}
				</button>
			</div>
		{/if}

		<div class="mt-4 space-y-2" aria-live="polite">
			{#if tracker.foods.length === 0}
				<p class="text-center text-sm text-slate-600 py-4">{i18n.t('food_empty')}</p>
			{:else}
				{#each tracker.foods.slice().sort((a, b) => a.consumeBy.localeCompare(b.consumeBy)) as food (food.id)}
					{@const today = (() => { const n = new Date(); return `${n.getFullYear()}-${String(n.getMonth()+1).padStart(2,'0')}-${String(n.getDate()).padStart(2,'0')}`; })()}
					{@const isExpired = food.consumeBy < today}
					{@const isDueToday = food.consumeBy === today}
					<div class="flex items-center gap-3 rounded-xl px-3 py-2.5 {isDueToday ? 'bg-amber-50 border border-amber-200' : isExpired ? 'bg-slate-50 opacity-70' : 'bg-slate-50'}">
						<span aria-hidden="true" class="text-base">{isDueToday ? '⚠️' : isExpired ? '🗑️' : '🥗'}</span>
						<div class="flex-1 min-w-0">
							<p class="text-sm font-medium truncate {isExpired ? 'line-through text-slate-500' : 'text-slate-800'}">
								{food.name}
								{#if isExpired}<span class="sr-only"> (scaduto)</span>{/if}
							</p>
							<p class="text-xs {isDueToday ? 'text-amber-700 font-medium' : 'text-slate-600'}">
								{i18n.t('food_expires')} {new Date(food.consumeBy + 'T00:00:00').toLocaleDateString(i18n.locale, { day: 'numeric', month: 'short' })}
							</p>
						</div>
						<button
							onclick={(event) => requestRemoveFood(food, event)}
							class="text-slate-400 hover:text-rose-600 transition-colors motion-reduce:transition-none text-lg leading-none shrink-0 min-h-[44px] min-w-[44px] flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1 rounded"
							aria-label="{i18n.t('food_remove_aria')}: {food.name}"
						>
							<span aria-hidden="true">×</span>
						</button>
					</div>
				{/each}
			{/if}
		</div>
	</div>
{:else}
	<div class="rounded-2xl bg-white p-6 shadow-sm border border-slate-200">
		<div class="flex gap-3">
			<button
				type="button"
				onclick={() => (logModalDate = todayDateString())}
				class="flex-1 rounded-xl bg-blue-600 px-4 py-3 text-sm font-medium text-white hover:bg-blue-700 transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 min-h-[44px]"
			>
				{i18n.t('food_log_button')}
			</button>
			<button
				type="button"
				onclick={() => (showSummaryModal = true)}
				class="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 min-h-[44px]"
			>
				{i18n.t('food_summary_button')}
			</button>
		</div>

		<div class="mt-4 space-y-2" aria-live="polite">
			{#if tracker.recentFoodConsumption.length === 0}
				<p class="text-center text-sm text-slate-600 py-4">{i18n.t('food_history_placeholder')}</p>
			{:else}
				{#each tracker.recentFoodConsumption as entry (entry.date)}
					{@const dateInfo = formatLogDate(entry.date)}
					<button
						type="button"
						onclick={() => (logModalDate = entry.date)}
						class="flex w-full items-start gap-3 rounded-xl bg-slate-50 px-3 py-2.5 text-left hover:bg-slate-100 transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1"
					>
						<div class="w-16 shrink-0">
							<p class="text-xs font-medium capitalize text-slate-700">{dateInfo.weekday}</p>
							<p class="text-xs text-slate-600">{dateInfo.day}</p>
						</div>
						<p class="flex-1 text-sm text-slate-800">{entry.foods.join(', ')}</p>
					</button>
				{/each}
			{/if}
		</div>
	</div>
{/if}

{#if foodPendingRemoval}
	<ConfirmDialog
		title={i18n.t('food_remove_confirm_title')}
		description={i18n.t('food_remove_confirm_desc').replace('{name}', foodPendingRemoval.name)}
		confirmLabel={i18n.t('food_remove_confirm')}
		cancelLabel={i18n.t('food_remove_cancel')}
		onConfirm={confirmRemoveFood}
		onCancel={closeRemoveDialog}
	/>
{/if}

{#if logModalDate}
	<FoodConsumptionModal
		date={logModalDate}
		foods={tracker.trackedFoods}
		initialSelectedIds={tracker.getFoodConsumptionLog(logModalDate)}
		onSave={saveFoodLog}
		onCancel={() => (logModalDate = null)}
	/>
{/if}

{#if showSummaryModal}
	<FoodSummaryModal summary={tracker.foodSummary} onClose={() => (showSummaryModal = false)} />
{/if}
