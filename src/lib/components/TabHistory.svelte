<script lang="ts">
	import { tracker } from '$lib/tracker.svelte.js';
	import { i18n } from '$lib/i18n.svelte.js';
	import WeightEntryModal from './WeightEntryModal.svelte';
	import ConfirmDialog from './ConfirmDialog.svelte';

	type HistorySubTab = 'daily' | 'weight';
	let activeSubTab = $state<HistorySubTab>('daily');

	const hasAnyHistory = $derived(
		tracker.recentHistory.some((l) => l.waterMl > 0 || l.isBowelMovementRecorded || l.isEarlyHotWaterRecorded)
	);

	function formatHistoryDate(dateStr: string): { day: string; weekday: string } {
		const d = new Date(dateStr + 'T00:00:00');
		return {
			day: d.toLocaleDateString(i18n.locale, { day: 'numeric', month: 'short' }),
			weekday: d.toLocaleDateString(i18n.locale, { weekday: 'short' })
		};
	}

	function formatWeightDate(dateStr: string): string {
		return new Date(dateStr + 'T00:00:00').toLocaleDateString(i18n.locale, {
			weekday: 'short',
			day: 'numeric',
			month: 'short'
		});
	}

	let showWeightModal = $state(false);
	let editingWeightDate = $state<string | null>(null);

	function openAddWeight() {
		editingWeightDate = null;
		showWeightModal = true;
	}

	function openEditWeight(date: string) {
		editingWeightDate = date;
		showWeightModal = true;
	}

	function closeWeightModal() {
		showWeightModal = false;
		editingWeightDate = null;
	}

	function saveWeight(date: string, kg: number) {
		tracker.setWeight(date, kg);
		closeWeightModal();
	}

	let weightPendingRemoval = $state<{ date: string; kg: number } | null>(null);
	let removalTriggerEl: HTMLElement | null = null;

	function requestRemoveWeight(entry: { date: string; kg: number }, event: MouseEvent) {
		removalTriggerEl = event.currentTarget as HTMLElement;
		weightPendingRemoval = entry;
	}

	function closeRemoveWeightDialog() {
		weightPendingRemoval = null;
		removalTriggerEl?.focus();
		removalTriggerEl = null;
	}

	function confirmRemoveWeight() {
		if (weightPendingRemoval) {
			tracker.removeWeight(weightPendingRemoval.date);
		}
		closeRemoveWeightDialog();
	}
</script>

<div class="flex gap-1 rounded-xl bg-slate-100 p-1" role="tablist" aria-label={i18n.t('tab_history')}>
	<button
		type="button"
		role="tab"
		aria-selected={activeSubTab === 'daily'}
		onclick={() => (activeSubTab = 'daily')}
		class="flex-1 rounded-lg py-2 text-xs font-medium transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 min-h-[40px] {activeSubTab ===
		'daily'
			? 'bg-white text-slate-900 shadow-sm'
			: 'text-slate-600 hover:text-slate-800'}"
	>
		{i18n.t('history_tab_daily')}
	</button>
	<button
		type="button"
		role="tab"
		aria-selected={activeSubTab === 'weight'}
		onclick={() => (activeSubTab = 'weight')}
		class="flex-1 rounded-lg py-2 text-xs font-medium transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 min-h-[40px] {activeSubTab ===
		'weight'
			? 'bg-white text-slate-900 shadow-sm'
			: 'text-slate-600 hover:text-slate-800'}"
	>
		{i18n.t('history_tab_weight')}
	</button>
</div>

{#if activeSubTab === 'daily'}
	{#if hasAnyHistory}
		<div class="rounded-2xl bg-white p-6 shadow-sm border border-slate-200">
			<h2 class="text-sm font-semibold uppercase tracking-widest text-slate-600">
				{i18n.t('history_title')}
			</h2>
			<div class="mt-4 space-y-1">
				{#each tracker.recentHistory.filter((l) => l.waterMl > 0 || l.isBowelMovementRecorded || l.isEarlyHotWaterRecorded) as log (log.date)}
					{@const dateInfo = formatHistoryDate(log.date)}
					{@const pct = Math.min(100, Math.round((log.waterMl / tracker.waterGoalMl) * 100))}
					<div class="flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-slate-50 transition-colors motion-reduce:transition-none">
						<div class="w-14 shrink-0">
							<p class="text-xs font-medium capitalize text-slate-700">{dateInfo.weekday}</p>
							<p class="text-xs text-slate-600">{dateInfo.day}</p>
						</div>
						<div class="flex-1">
							<div class="flex items-center justify-between mb-1">
								<span class="text-xs text-slate-700">
									<span aria-hidden="true">💧</span> {log.waterMl} ml
								</span>
								<span class="text-xs text-slate-600">{pct}%</span>
							</div>
							<div
								role="progressbar"
								aria-valuenow={pct}
								aria-valuemin={0}
								aria-valuemax={100}
								aria-label="{dateInfo.weekday} {dateInfo.day} — {i18n.t('water_label')}"
								class="h-1.5 w-full overflow-hidden rounded-full bg-slate-100"
							>
								<div
									class="h-full rounded-full transition-all motion-reduce:transition-none {pct >= 100 ? 'bg-emerald-400' : 'bg-blue-300'}"
									style="width: {pct}%"
								></div>
							</div>
						</div>
						<div class="shrink-0 w-8 text-center">
							{#if log.isBowelMovementRecorded}
								<span aria-label={i18n.t('bowel_label')} title={i18n.t('bowel_label')} class="text-base">🌿</span>
							{:else}
								<span aria-hidden="true" class="text-base opacity-20">🌿</span>
							{/if}
						</div>
						<div class="shrink-0 w-8 text-center">
							{#if log.isEarlyHotWaterRecorded}
								<span aria-label="{i18n.t('hot_water_label')} — {i18n.t('hot_water_hint')}" title="{i18n.t('hot_water_label')} — {i18n.t('hot_water_hint')}" class="text-base">☕</span>
							{:else}
								<span aria-hidden="true" class="text-base opacity-20">☕</span>
							{/if}
						</div>
					</div>
				{/each}
			</div>
		</div>
	{:else}
		<div class="rounded-2xl bg-white p-6 shadow-sm border border-slate-200 text-center">
			<p class="text-sm text-slate-600 py-4">{i18n.t('history_title')}</p>
		</div>
	{/if}
{:else}
	<div class="rounded-2xl bg-white p-6 shadow-sm border border-slate-200">
		<div class="flex items-center justify-between">
			<h2 class="text-sm font-semibold uppercase tracking-widest text-slate-600">
				{i18n.t('history_tab_weight')}
			</h2>
			<button
				onclick={openAddWeight}
				class="rounded-lg bg-slate-100 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-200 transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1 min-h-[44px]"
			>
				{i18n.t('weight_add')}
			</button>
		</div>
		<div class="mt-4 space-y-2" aria-live="polite">
			{#if tracker.weightEntries.length === 0}
				<p class="text-center text-sm text-slate-600 py-4">{i18n.t('weight_empty')}</p>
			{:else}
				{#each tracker.weightEntries as entry (entry.date)}
					<div class="flex items-center gap-3 rounded-xl bg-slate-50 px-3 py-2.5">
						<div class="flex-1 min-w-0">
							<p class="text-sm font-medium text-slate-800">{entry.kg} kg</p>
							<p class="text-xs text-slate-600 capitalize">{formatWeightDate(entry.date)}</p>
						</div>
						<button
							type="button"
							onclick={() => openEditWeight(entry.date)}
							class="text-slate-400 hover:text-blue-600 transition-colors motion-reduce:transition-none shrink-0 min-h-[44px] min-w-[44px] flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1 rounded"
							aria-label="{i18n.t('weight_edit_aria')}: {entry.kg} kg"
						>
							<svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
								<path d="M5.433 13.917l1.262-3.155A4 4 0 017.58 9.42l6.92-6.918a2.121 2.121 0 013 3l-6.92 6.918c-.383.383-.84.685-1.343.886l-3.154 1.262a.5.5 0 01-.65-.65z" />
								<path d="M3.5 5.75c0-.69.56-1.25 1.25-1.25H10A.75.75 0 0010 3H4.75A2.75 2.75 0 002 5.75v9.5A2.75 2.75 0 004.75 18h9.5A2.75 2.75 0 0017 15.25V10a.75.75 0 00-1.5 0v5.25c0 .69-.56 1.25-1.25 1.25h-9.5c-.69 0-1.25-.56-1.25-1.25v-9.5z" />
							</svg>
						</button>
						<button
							onclick={(event) => requestRemoveWeight(entry, event)}
							class="text-slate-400 hover:text-rose-600 transition-colors motion-reduce:transition-none text-lg leading-none shrink-0 min-h-[44px] min-w-[44px] flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1 rounded"
							aria-label="{i18n.t('weight_remove_aria')}: {entry.kg} kg"
						>
							<span aria-hidden="true">×</span>
						</button>
					</div>
				{/each}
			{/if}
		</div>
	</div>
{/if}

{#if showWeightModal}
	<WeightEntryModal
		date={editingWeightDate ?? tracker.todayLog.date}
		initialValue={editingWeightDate ? tracker.getWeightForDate(editingWeightDate) : tracker.lastWeight}
		onSave={saveWeight}
		onCancel={closeWeightModal}
	/>
{/if}

{#if weightPendingRemoval}
	<ConfirmDialog
		title={i18n.t('weight_remove_confirm_title')}
		description={i18n
			.t('weight_remove_confirm_desc')
			.replace('{kg}', String(weightPendingRemoval.kg))
			.replace('{date}', formatWeightDate(weightPendingRemoval.date))}
		confirmLabel={i18n.t('weight_remove_confirm')}
		cancelLabel={i18n.t('weight_remove_cancel')}
		onConfirm={confirmRemoveWeight}
		onCancel={closeRemoveWeightDialog}
	/>
{/if}
