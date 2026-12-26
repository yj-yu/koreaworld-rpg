// One day ticket for Everland and Caribbean Bay. Other parks supply their own storage and fare.
import { fare as everlandFare } from './hours.js';
import { createPass } from '../visit.js';

const PASS = 'seoulworld-rpg:everland-pass';
const pass = { read: () => localStorage.getItem(PASS), write: day => localStorage.setItem(PASS, day) };

export function createTicket({ storage = pass, fare = everlandFare, ...host }) {
  return createPass({ ...host, storage, fare });
}
