// Laedt die Daten aus data/. Die Kern-Funktionen bekommen sie als Parameter.
import awardsJson from '../../../data/awards.json';
import exercisesJson from '../../../data/exercises.json';
import jumpJson from '../../../data/jump.json';
import planJson from '../../../data/plan.json';
import type { AwardData } from '../awards/types';
import type { JumpData } from '../jump/types';
import type { ExercisesData, PlanData } from './types';

export const planData = planJson as unknown as PlanData;
export const exerciseData = exercisesJson as unknown as ExercisesData;
export const jumpData = jumpJson as unknown as JumpData;
export const awardData = awardsJson as unknown as AwardData;
