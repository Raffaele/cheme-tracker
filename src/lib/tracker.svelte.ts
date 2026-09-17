import type {
	TrackerData,
	DayLog,
	Appointment,
	CyclePhase,
	CycleLength,
	PhaseInfo,
	WaterButton,
	WaterButtonId,
	FoodItem,
	Medicine,
	FoodSummaryEntry
} from './types.js';
import { i18n } from './i18n.svelte.js';

const STORAGE_KEY = 'chemo-tracker-data';
const DEFAULT_WATER_GOAL_ML = 2000;
const DEFAULT_CYCLE_LENGTH: CycleLength = 28;

function getPhaseStyle(
	cycleLengthDays: number
): Record<CyclePhase, Pick<PhaseInfo, 'phase' | 'colorClass' | 'bgClass' | 'days'>> {
	return {
		1: { phase: 1, colorClass: 'text-rose-600', bgClass: 'bg-rose-50 border-rose-200', days: [1, 4] },
		2: { phase: 2, colorClass: 'text-amber-600', bgClass: 'bg-amber-50 border-amber-200', days: [5, 10] },
		3: { phase: 3, colorClass: 'text-emerald-600', bgClass: 'bg-emerald-50 border-emerald-200', days: [11, 17] },
		4: { phase: 4, colorClass: 'text-blue-600', bgClass: 'bg-blue-50 border-blue-200', days: [18, cycleLengthDays] }
	};
}

const WATER_BUTTON_BASE: Array<Pick<WaterButton, 'id' | 'ml' | 'emoji'>> = [
	{ id: 'glass', ml: 250, emoji: '🥛' },
	{ id: 'half_liter', ml: 500, emoji: '🍶' },
	{ id: 'liter', ml: 1000, emoji: '🫙' },
	{ id: 'pint', ml: 568, emoji: '🍺' }
];

function getAllWaterButtons(): WaterButton[] {
	const { t } = i18n;
	return WATER_BUTTON_BASE.map((b) => ({
		...b,
		label: t(`btn_${b.id}_label` as Parameters<typeof t>[0]),
		shortLabel: t(`btn_${b.id}_short` as Parameters<typeof t>[0])
	}));
}

const DEFAULT_WATER_BUTTONS: WaterButtonId[] = ['glass'];

function getPhaseForDay(cycleDay: number): CyclePhase {
	if (cycleDay <= 4) return 1;
	if (cycleDay <= 10) return 2;
	if (cycleDay <= 17) return 3;
	return 4;
}

function toDateString(date: Date): string {
	const y = date.getFullYear();
	const m = String(date.getMonth() + 1).padStart(2, '0');
	const d = String(date.getDate()).padStart(2, '0');
	return `${y}-${m}-${d}`;
}

function loadData(): TrackerData {
	const empty = (): TrackerData => ({
		cycleStartDate: null,
		cycleLengthDays: DEFAULT_CYCLE_LENGTH,
		logs: {},
		appointments: [],
		activeWaterButtons: DEFAULT_WATER_BUTTONS,
		waterGoalMl: DEFAULT_WATER_GOAL_ML,
		foods: [],
		medicines: [],
		weighDays: [],
		weights: {},
		trackedFoods: [],
		foodConsumptionLog: {}
	});

	if (typeof localStorage === 'undefined') return empty();
	const raw = localStorage.getItem(STORAGE_KEY);
	if (!raw) return empty();
	try {
		const parsed = JSON.parse(raw) as TrackerData;
		if (parsed.cycleLengthDays !== 28 && parsed.cycleLengthDays !== 56) {
			parsed.cycleLengthDays = DEFAULT_CYCLE_LENGTH;
		}
		if (!parsed.activeWaterButtons) parsed.activeWaterButtons = DEFAULT_WATER_BUTTONS;
		if (!parsed.waterGoalMl) parsed.waterGoalMl = DEFAULT_WATER_GOAL_ML;
		if (!parsed.foods) parsed.foods = [];
		if (!parsed.medicines) parsed.medicines = [];
		if (!parsed.weighDays) parsed.weighDays = [];
		if (!parsed.weights) parsed.weights = {};
		if (!parsed.trackedFoods) parsed.trackedFoods = [];
		if (!parsed.foodConsumptionLog) parsed.foodConsumptionLog = {};
		return parsed;
	} catch {
		return empty();
	}
}

function saveData(data: TrackerData): void {
	if (typeof localStorage !== 'undefined') {
		localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
	}
}

function createTracker() {
	const data = $state<TrackerData>(loadData());

	const todayString = toDateString(new Date());

	const cycleDaysElapsed = $derived((): number | null => {
		if (!data.cycleStartDate) return null;
		const start = new Date(data.cycleStartDate);
		const today = new Date(todayString);
		const diffMs = today.getTime() - start.getTime();
		return Math.floor(diffMs / (1000 * 60 * 60 * 24));
	});

	const cycleDay = $derived((): number | null => {
		const diffDays = cycleDaysElapsed();
		if (diffDays === null || diffDays < 1 || diffDays > data.cycleLengthDays) return null;
		return diffDays;
	});

	const isCycleFinished = $derived((): boolean => {
		const diffDays = cycleDaysElapsed();
		return diffDays !== null && diffDays >= data.cycleLengthDays;
	});

	function getPhaseInfo(phase: CyclePhase): PhaseInfo {
		const { t } = i18n;
		return {
			...getPhaseStyle(data.cycleLengthDays)[phase],
			label: t(`phase_${phase}_label` as Parameters<typeof t>[0]),
			description: t(`phase_${phase}_desc` as Parameters<typeof t>[0])
		};
	}

	const currentPhase = $derived((): PhaseInfo | null => {
		const day = cycleDay();
		if (!day) return null;
		return getPhaseInfo(getPhaseForDay(day));
	});

	const cycleProgress = $derived((): number => {
		const day = cycleDay();
		if (!day) return 0;
		return Math.round((day / data.cycleLengthDays) * 100);
	});

	const todayLog = $derived((): DayLog => {
		return (
			data.logs[todayString] ?? {
				date: todayString,
				waterMl: 0,
				isBowelMovementRecorded: false
			}
		);
	});

	const upcomingAppointments = $derived((): Appointment[] => {
		return data.appointments
			.filter((a) => a.date >= todayString)
			.sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time))
			.slice(0, 5);
	});

	const recentHistory = $derived((): DayLog[] => {
		const todayMs = new Date(todayString).getTime();
		const msPerDay = 1000 * 60 * 60 * 24;
		const days: DayLog[] = [];
		for (let i = 1; i <= 30; i++) {
			const dateStr = toDateString(new Date(todayMs - i * msPerDay));
			const log = data.logs[dateStr];
			days.push(log ?? { date: dateStr, waterMl: 0, isBowelMovementRecorded: false });
		}
		return days;
	});

	const foodsDueToday = $derived((): FoodItem[] => {
		return data.foods.filter((f) => f.consumeBy <= todayString);
	});

	const recentFoodConsumption = $derived((): { date: string; foods: string[] }[] => {
		const todayMs = new Date(todayString).getTime();
		const msPerDay = 1000 * 60 * 60 * 24;
		const result: { date: string; foods: string[] }[] = [];
		for (let i = 0; i < 10; i++) {
			const dateStr = toDateString(new Date(todayMs - i * msPerDay));
			const foodIds = data.foodConsumptionLog[dateStr] ?? [];
			if (foodIds.length === 0) continue;
			const names = foodIds
				.map((id) => data.trackedFoods.find((f) => f.id === id)?.name)
				.filter((name): name is string => !!name);
			if (names.length > 0) result.push({ date: dateStr, foods: names });
		}
		return result;
	});

	const foodSummary = $derived((): FoodSummaryEntry[] => {
		const todayMs = new Date(todayString).getTime();
		const msPerDay = 1000 * 60 * 60 * 24;
		return data.trackedFoods.map((food) => {
			let countLast7Days = 0;
			for (let i = 0; i < 7; i++) {
				const dateStr = toDateString(new Date(todayMs - i * msPerDay));
				if ((data.foodConsumptionLog[dateStr] ?? []).includes(food.id)) countLast7Days++;
			}
			let daysSinceLastEaten: number | null = null;
			for (let i = 0; i <= 365; i++) {
				const dateStr = toDateString(new Date(todayMs - i * msPerDay));
				if ((data.foodConsumptionLog[dateStr] ?? []).includes(food.id)) {
					daysSinceLastEaten = i;
					break;
				}
			}
			return { id: food.id, name: food.name, countLast7Days, daysSinceLastEaten };
		});
	});

	const daysSinceLastBowelMovement = $derived((): number | null => {
		const todayMs = new Date(todayString).getTime();
		const msPerDay = 1000 * 60 * 60 * 24;
		for (let i = 0; i <= 30; i++) {
			const dateStr = toDateString(new Date(todayMs - i * msPerDay));
			if (data.logs[dateStr]?.isBowelMovementRecorded) return i;
		}
		return null;
	});

	const allWaterButtons = $derived((): WaterButton[] => getAllWaterButtons());

	const activeWaterButtonDefs = $derived((): WaterButton[] => {
		return allWaterButtons().filter((b) => data.activeWaterButtons.includes(b.id));
	});

	function setCycleStartDate(dateString: string): void {
		data.cycleStartDate = dateString;
		saveData(data);
	}

	function restartCycleAtCycleEnd(): void {
		if (!data.cycleStartDate) return;
		const start = new Date(data.cycleStartDate);
		const newStart = new Date(start.getTime() + data.cycleLengthDays * 24 * 60 * 60 * 1000);
		setCycleStartDate(toDateString(newStart));
	}

	function setCycleLength(length: CycleLength): void {
		data.cycleLengthDays = length;
		saveData(data);
	}

	function updateWater(ml: number): void {
		const log = data.logs[todayString] ?? {
			date: todayString,
			waterMl: 0,
			isBowelMovementRecorded: false
		};
		data.logs[todayString] = { ...log, waterMl: Math.max(0, log.waterMl + ml) };
		saveData(data);
	}

	function toggleBowelMovement(): void {
		const log = data.logs[todayString] ?? {
			date: todayString,
			waterMl: 0,
			isBowelMovementRecorded: false
		};
		data.logs[todayString] = {
			...log,
			isBowelMovementRecorded: !log.isBowelMovementRecorded
		};
		saveData(data);
	}

	function setWaterGoal(ml: number): void {
		if (ml > 0) {
			data.waterGoalMl = ml;
			saveData(data);
		}
	}

	function toggleWaterButton(id: WaterButtonId): void {
		const active = data.activeWaterButtons;
		if (active.includes(id)) {
			data.activeWaterButtons = active.filter((b) => b !== id);
		} else {
			// preserve display order from ALL_WATER_BUTTONS
			data.activeWaterButtons = WATER_BUTTON_BASE.map((b) => b.id).filter(
				(b) => active.includes(b) || b === id
			);
		}
		saveData(data);
	}

	function addFood(name: string, daysUntilExpiry: number): void {
		const todayMs = new Date(todayString).getTime();
		const consumeBy = toDateString(new Date(todayMs + (daysUntilExpiry - 1) * 1000 * 60 * 60 * 24));
		data.foods = [...data.foods, { id: crypto.randomUUID(), name, consumeBy }];
		saveData(data);
	}

	function removeFood(id: string): void {
		data.foods = data.foods.filter((f) => f.id !== id);
		saveData(data);
	}

	function addAppointment(appointment: Omit<Appointment, 'id'>): void {
		const id = crypto.randomUUID();
		data.appointments = [...data.appointments, { ...appointment, id }];
		saveData(data);
	}

	function removeAppointment(id: string): void {
		data.appointments = data.appointments.filter((a) => a.id !== id);
		saveData(data);
	}

	// 0=Mon…6=Sun; JS getDay() returns 0=Sun…6=Sat → convert with (jsDay+6)%7
	const todayWeekday = $derived((): number => (new Date().getDay() + 6) % 7);

	const todaysMedicines = $derived((): Medicine[] => {
		const wd = todayWeekday();
		return data.medicines.filter(
			(m) => m.days === 'everyday' || (m.days as number[]).includes(wd)
		);
	});

	function takeMedicine(id: string, scheduledTime: string, takenAt: string): void {
		data.medicines = data.medicines.map((m) =>
			m.id === id
				? { ...m, takenLog: { ...m.takenLog, [scheduledTime]: { date: todayString, takenAt } } }
				: m
		);
		saveData(data);
	}

	function addMedicine(medicine: Omit<Medicine, 'id'>): void {
		data.medicines = [...data.medicines, { ...medicine, id: crypto.randomUUID() }];
		saveData(data);
	}

	function removeMedicine(id: string): void {
		data.medicines = data.medicines.filter((m) => m.id !== id);
		saveData(data);
	}

	const showWeightAlert = $derived((): boolean => {
		return data.weighDays.includes(todayWeekday()) && !(todayString in data.weights);
	});

	const weightEntries = $derived((): { date: string; kg: number }[] => {
		return Object.entries(data.weights)
			.map(([date, kg]) => ({ date, kg }))
			.sort((a, b) => b.date.localeCompare(a.date));
	});

	const lastWeight = $derived((): number | undefined => weightEntries()[0]?.kg);

	function toggleWeighDay(day: number): void {
		data.weighDays = data.weighDays.includes(day)
			? data.weighDays.filter((d) => d !== day)
			: [...data.weighDays, day].sort();
		saveData(data);
	}

	function getWeightForDate(date: string): number | undefined {
		return data.weights[date];
	}

	function setWeight(date: string, kg: number): void {
		data.weights = { ...data.weights, [date]: kg };
		saveData(data);
	}

	function removeWeight(date: string): void {
		const updated = { ...data.weights };
		delete updated[date];
		data.weights = updated;
		saveData(data);
	}

	function addTrackedFood(name: string): void {
		data.trackedFoods = [...data.trackedFoods, { id: crypto.randomUUID(), name }];
		saveData(data);
	}

	function removeTrackedFood(id: string): void {
		data.trackedFoods = data.trackedFoods.filter((f) => f.id !== id);
		saveData(data);
	}

	function getFoodConsumptionLog(date: string): string[] {
		return data.foodConsumptionLog[date] ?? [];
	}

	function setFoodConsumptionLog(date: string, foodIds: string[]): void {
		data.foodConsumptionLog = { ...data.foodConsumptionLog, [date]: foodIds };
		saveData(data);
	}

	return {
		get cycleStartDate() {
			return data.cycleStartDate;
		},
		get cycleDay() {
			return cycleDay();
		},
		get isCycleFinished() {
			return isCycleFinished();
		},
		get currentPhase() {
			return currentPhase();
		},
		get cycleProgress() {
			return cycleProgress();
		},
		get todayLog() {
			return todayLog();
		},
		get upcomingAppointments() {
			return upcomingAppointments();
		},
		get activeWaterButtons() {
			return data.activeWaterButtons;
		},
		get recentHistory() {
			return recentHistory();
		},
		get activeWaterButtonDefs() {
			return activeWaterButtonDefs();
		},
		get waterGoalMl() {
			return data.waterGoalMl;
		},
		get cycleDays() {
			return data.cycleLengthDays;
		},
		get foods() {
			return data.foods;
		},
		get foodsDueToday() {
			return foodsDueToday();
		},
		addFood,
		removeFood,
		get daysSinceLastBowelMovement() {
			return daysSinceLastBowelMovement();
		},
		get allWaterButtons() {
			return allWaterButtons();
		},
		get phaseInfo() {
			return getPhaseStyle(data.cycleLengthDays);
		},
		getPhaseInfo,
		setCycleStartDate,
		setCycleLength,
		restartCycleAtCycleEnd,
		updateWater,
		setWaterGoal,
		toggleWaterButton,
		toggleBowelMovement,
		addAppointment,
		removeAppointment,
		get medicines() {
			return data.medicines;
		},
		get todaysMedicines() {
			return todaysMedicines();
		},
		addMedicine,
		removeMedicine,
		takeMedicine,
		get weighDays() {
			return data.weighDays;
		},
		toggleWeighDay,
		get showWeightAlert() {
			return showWeightAlert();
		},
		get weightEntries() {
			return weightEntries();
		},
		get lastWeight() {
			return lastWeight();
		},
		getWeightForDate,
		setWeight,
		removeWeight,
		get trackedFoods() {
			return data.trackedFoods;
		},
		addTrackedFood,
		removeTrackedFood,
		getFoodConsumptionLog,
		setFoodConsumptionLog,
		get recentFoodConsumption() {
			return recentFoodConsumption();
		},
		get foodSummary() {
			return foodSummary();
		}
	};
}

export const tracker = createTracker();
export { toDateString };
