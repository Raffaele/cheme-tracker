<script lang="ts">
	import { i18n } from '$lib/i18n.svelte.js';

	let {
		initialName = '',
		initialDays = 1,
		onSave,
		onCancel
	}: {
		initialName?: string;
		initialDays?: number;
		onSave: (name: string, days: number) => void;
		onCancel: () => void;
	} = $props();

	// svelte-ignore state_referenced_locally -- intentional one-time seed; the modal is remounted fresh each time it opens
	const isEditing = initialName !== '';
	const uid = $props.id();
	// svelte-ignore state_referenced_locally -- intentional one-time seed; the modal is remounted fresh each time it opens
	let name = $state(initialName);
	// svelte-ignore state_referenced_locally -- intentional one-time seed; the modal is remounted fresh each time it opens
	let days = $state(initialDays);
	let nameFieldEl = $state<HTMLInputElement | undefined>();
	let daysFieldEl = $state<HTMLInputElement | undefined>();

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') {
			event.preventDefault();
			onCancel();
		}
	}

	$effect(() => {
		if (isEditing) {
			daysFieldEl?.focus();
			daysFieldEl?.select();
		} else {
			nameFieldEl?.focus();
		}
	});

	function submit() {
		if (name.trim() && days >= 0) {
			onSave(name.trim(), days);
		}
	}
</script>

<svelte:window onkeydown={handleKeydown} />

<div class="fixed inset-0 z-30 flex items-center justify-center bg-slate-900/50 p-4">
	<button
		type="button"
		class="absolute inset-0 h-full w-full cursor-default"
		aria-label={i18n.t('food_cancel')}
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
			{isEditing ? i18n.t('food_edit_modal_title') : i18n.t('food_add_modal_title')}
		</h2>
		<div class="mt-4 space-y-3">
			<div>
				<label for="{uid}-name" class="mb-1 block text-xs font-medium text-slate-600">
					{i18n.t('food_name_input')}
				</label>
				<input
					id="{uid}-name"
					bind:this={nameFieldEl}
					type="text"
					bind:value={name}
					placeholder={i18n.t('food_name_input')}
					class="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1"
				/>
			</div>
			<div>
				<label for="{uid}-days" class="mb-1 block text-xs font-medium text-slate-600">
					{i18n.t('food_days_input')}
				</label>
				<input
					id="{uid}-days"
					bind:this={daysFieldEl}
					type="number"
					min="0"
					step="1"
					bind:value={days}
					class="w-24 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1"
				/>
			</div>
		</div>
		<div class="mt-5 flex gap-3">
			<button
				onclick={onCancel}
				class="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 min-h-[44px]"
			>
				{i18n.t('food_cancel')}
			</button>
			<button
				onclick={submit}
				class="flex-1 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 min-h-[44px]"
			>
				{isEditing ? i18n.t('food_update') : i18n.t('food_save')}
			</button>
		</div>
	</div>
</div>
