import { alarmPuzzle } from '../puzzles/alarm.js';
import { chargePuzzle } from '../puzzles/charge.js';
import { coolCorePuzzle } from '../puzzles/coolCore.js';
import { doorPuzzle } from '../puzzles/door.js';
import { gripForcePuzzle } from '../puzzles/gripForce.js';
import { lastRodPuzzle } from '../puzzles/lastRod.js';
import { lightsPuzzle } from '../puzzles/lights.js';
import { routeStepsPuzzle } from '../puzzles/routeSteps.js';
import { totalEnergyPuzzle } from '../puzzles/totalEnergy.js';

// The puzzles are in the order of the repairs. Each repair gives power to the next terminal.
export const LEVELS = [
  { name: 'Sala de despertar', puzzles: [lightsPuzzle, alarmPuzzle, doorPuzzle] },
  { name: 'Reactor', puzzles: [lastRodPuzzle, totalEnergyPuzzle, coolCorePuzzle] },
  { name: 'Taller del robot', puzzles: [chargePuzzle, gripForcePuzzle, routeStepsPuzzle] },
];
