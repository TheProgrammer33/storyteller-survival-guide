// Every full-help character module, looked up by character id (spec section 11).
import type { CharacterModule } from './types';
import { baronModule } from './tb/baron';
import { butlerModule } from './tb/butler';
import { chefModule } from './tb/chef';
import { drunkModule } from './tb/drunk';
import { empathModule } from './tb/empath';
import { fortunetellerModule } from './tb/fortuneteller';
import { impModule } from './tb/imp';
import { investigatorModule } from './tb/investigator';
import { librarianModule } from './tb/librarian';
import { mayorModule } from './tb/mayor';
import { monkModule } from './tb/monk';
import { poisonerModule } from './tb/poisoner';
import { ravenkeeperModule } from './tb/ravenkeeper';
import { recluseModule } from './tb/recluse';
import { saintModule } from './tb/saint';
import { scarletwomanModule } from './tb/scarletwoman';
import { slayerModule } from './tb/slayer';
import { soldierModule } from './tb/soldier';
import { spyModule } from './tb/spy';
import { undertakerModule } from './tb/undertaker';
import { virginModule } from './tb/virgin';
import { washerwomanModule } from './tb/washerwoman';
import { assassinModule } from './bmr/assassin';
import { chambermaidModule } from './bmr/chambermaid';
import { courtierModule } from './bmr/courtier';
import { devilsadvocateModule } from './bmr/devilsadvocate';
import { exorcistModule } from './bmr/exorcist';
import { foolModule } from './bmr/fool';
import { gamblerModule } from './bmr/gambler';
import { godfatherModule } from './bmr/godfather';
import { goonModule } from './bmr/goon';
import { gossipModule } from './bmr/gossip';
import { grandmotherModule } from './bmr/grandmother';
import { innkeeperModule } from './bmr/innkeeper';
import { lunaticModule } from './bmr/lunatic';
import { mastermindModule } from './bmr/mastermind';
import { minstrelModule } from './bmr/minstrel';
import { moonchildModule } from './bmr/moonchild';
import { pacifistModule } from './bmr/pacifist';
import { poModule } from './bmr/po';
import { professorModule } from './bmr/professor';
import { pukkaModule } from './bmr/pukka';
import { sailorModule } from './bmr/sailor';
import { shabalothModule } from './bmr/shabaloth';
import { tealadyModule } from './bmr/tealady';
import { tinkerModule } from './bmr/tinker';
import { zombuulModule } from './bmr/zombuul';
import { artistModule } from './snv/artist';
import { barberModule } from './snv/barber';
import { cerenovusModule } from './snv/cerenovus';
import { clockmakerModule } from './snv/clockmaker';
import { dreamerModule } from './snv/dreamer';
import { eviltwinModule } from './snv/eviltwin';
import { fangguModule } from './snv/fanggu';
import { flowergirlModule } from './snv/flowergirl';
import { jugglerModule } from './snv/juggler';
import { klutzModule } from './snv/klutz';
import { mathematicianModule } from './snv/mathematician';
import { mutantModule } from './snv/mutant';
import { nodashiiModule } from './snv/nodashii';
import { oracleModule } from './snv/oracle';
import { philosopherModule } from './snv/philosopher';
import { pithagModule } from './snv/pithag';
import { sageModule } from './snv/sage';
import { savantModule } from './snv/savant';
import { seamstressModule } from './snv/seamstress';
import { snakecharmerModule } from './snv/snakecharmer';
import { sweetheartModule } from './snv/sweetheart';
import { towncrierModule } from './snv/towncrier';
import { vigormortisModule } from './snv/vigormortis';
import { vortoxModule } from './snv/vortox';
import { witchModule } from './snv/witch';

let modulesById: Map<string, CharacterModule> | undefined;

function buildIndex(): Map<string, CharacterModule> {
  const modules: CharacterModule[] = [
  baronModule,
  butlerModule,
  chefModule,
  drunkModule,
  empathModule,
  fortunetellerModule,
  impModule,
  investigatorModule,
  librarianModule,
  mayorModule,
  monkModule,
  poisonerModule,
  ravenkeeperModule,
  recluseModule,
  saintModule,
  scarletwomanModule,
  slayerModule,
  soldierModule,
  spyModule,
  undertakerModule,
  virginModule,
  washerwomanModule,
  assassinModule,
  chambermaidModule,
  courtierModule,
  devilsadvocateModule,
  exorcistModule,
  foolModule,
  gamblerModule,
  godfatherModule,
  goonModule,
  gossipModule,
  grandmotherModule,
  innkeeperModule,
  lunaticModule,
  mastermindModule,
  minstrelModule,
  moonchildModule,
  pacifistModule,
  poModule,
  professorModule,
  pukkaModule,
  sailorModule,
  shabalothModule,
  tealadyModule,
  tinkerModule,
  zombuulModule,
  artistModule,
  barberModule,
  cerenovusModule,
  clockmakerModule,
  dreamerModule,
  eviltwinModule,
  fangguModule,
  flowergirlModule,
  jugglerModule,
  klutzModule,
  mathematicianModule,
  mutantModule,
  nodashiiModule,
  oracleModule,
  philosopherModule,
  pithagModule,
  sageModule,
  savantModule,
  seamstressModule,
  snakecharmerModule,
  sweetheartModule,
  towncrierModule,
  vigormortisModule,
  vortoxModule,
  witchModule,
  ];
  return new Map(modules.map((module) => [module.id, module]));
}

/** The module for a character, or undefined if it only gets generic help. */
export function getModule(characterId: string): CharacterModule | undefined {
  modulesById ??= buildIndex();
  return modulesById.get(characterId);
}

/** All full-help modules. */
export function allModules(): CharacterModule[] {
  modulesById ??= buildIndex();
  return [...modulesById.values()];
}
