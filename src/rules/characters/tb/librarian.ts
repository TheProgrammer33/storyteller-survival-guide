// Librarian: starts knowing 1 of 2 players is a particular Outsider, or that zero are in play.
import { firstNightPairModule } from './firstNightPair';

export const librarianModule = firstNightPairModule('librarian', 'outsider', true);
