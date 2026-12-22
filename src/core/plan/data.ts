// Laedt die Daten aus data/. Die Kern-Funktionen bekommen sie als Parameter.
import exercisesJson from '../../../data/exercises.json';
import jumpJson from '../../../data/jump.json';
import planJson from '../../../data/plan.json';
import type { JumpData } from '../jump/types';
import type { ExercisesData, PlanData } from './types';

export const planData = planJson as unknown as PlanData;
export const exerciseData = exercisesJson as unknown as ExercisesData;
export const jumpData = jumpJson as unknown as JumpData;
