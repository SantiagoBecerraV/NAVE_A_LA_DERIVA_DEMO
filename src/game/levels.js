import { alarmPuzzle } from '../puzzles/alarm.js';
import { bridgePowerPuzzle } from '../puzzles/bridgePower.js';
import { chargePuzzle } from '../puzzles/charge.js';
import { coolCorePuzzle } from '../puzzles/coolCore.js';
import { countdownPuzzle } from '../puzzles/countdown.js';
import { doorPuzzle } from '../puzzles/door.js';
import { findRowPuzzle } from '../puzzles/findRow.js';
import { gripForcePuzzle } from '../puzzles/gripForce.js';
import { lastRodPuzzle } from '../puzzles/lastRod.js';
import { lightsPuzzle } from '../puzzles/lights.js';
import { nearestStationPuzzle } from '../puzzles/nearestStation.js';
import { routeStepsPuzzle } from '../puzzles/routeSteps.js';
import { totalEnergyPuzzle } from '../puzzles/totalEnergy.js';
import { totalWeightPuzzle } from '../puzzles/totalWeight.js';
import { unlockContainerPuzzle } from '../puzzles/unlockContainer.js';

// The puzzles are in the order of the repairs. Each repair gives power to the next terminal.
export const LEVELS = [
  { name: 'Sala de despertar', puzzles: [lightsPuzzle, alarmPuzzle, doorPuzzle] },
  { name: 'Reactor', puzzles: [lastRodPuzzle, totalEnergyPuzzle, coolCorePuzzle] },
  { name: 'Taller del robot', puzzles: [chargePuzzle, gripForcePuzzle, routeStepsPuzzle] },
  { name: 'Bodega de carga', puzzles: [totalWeightPuzzle, unlockContainerPuzzle, findRowPuzzle] },
  { name: 'Puente de mando', puzzles: [bridgePowerPuzzle, nearestStationPuzzle, countdownPuzzle] },
];
