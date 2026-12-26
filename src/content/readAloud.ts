// Original generic read-aloud texts and death stories, written for this site, so it is useful before any import
// (spec section 13). The owner's own texts arrive only through the starter import.
import type { DeathStory } from '../data/schemas/content';

export interface BundledText {
  id: string;
  category: string;
  title: string;
  text: string;
}

export const bundledTexts: BundledText[] = [
  {
    id: 'welcome',
    category: 'Before the game',
    title: 'Welcome',
    text: 'Welcome to Ravenswood Bluff. Tonight some of you are good and some of you are evil. Good wins by executing the Demon. Evil wins when only two players are left alive.\n\nYou will close your eyes at night. If I tap you, open them quietly and do what I show you. During the day, talk to anyone, about anything. You may say anything you like, true or false.',
  },
  {
    id: 'quiet-night',
    category: 'Before the game',
    title: 'Night rules',
    text: 'At night, keep your eyes closed and stay silent. If I wake you, answer by pointing or nodding. Please do not listen for who moves. When I say "Wake up", everyone opens their eyes together.',
  },
  {
    id: 'ask-me',
    category: 'Before the game',
    title: 'Asking questions',
    text: 'If you have a question about how a character works, ask me privately and ask about the character, not about a player. I may ask you to rephrase so that nothing is given away.',
  },
  {
    id: 'first-day',
    category: 'First day',
    title: 'Morning in the square',
    text: 'The sun rises over the town square. Someone in this town is not who they say they are. You have until the bell rings to talk, plan and decide whom you trust. Go.',
  },
  {
    id: 'nominations',
    category: 'During the game',
    title: 'Opening nominations',
    text: 'Nominations are open. Each living player may nominate once today, and each player may be nominated once. When I count votes, I will go around the circle clockwise. Raise your hand when I reach you to vote. A dead player may vote only once for the rest of the game.',
  },
  {
    id: 'last-call',
    category: 'During the game',
    title: 'Last call',
    text: 'Last call for nominations. If there are no more, the day ends.',
  },
  {
    id: 'nightfall',
    category: 'During the game',
    title: 'Nightfall',
    text: 'Night falls on the town. Everyone, close your eyes.',
  },
  {
    id: 'dead-players',
    category: 'During the game',
    title: 'Being dead',
    text: 'Dead players are still in the game. You may talk, and you still win or lose with your team. You lose your ability and may no longer nominate, and you have one vote left for the rest of the game.',
  },
  {
    id: 'game-over',
    category: 'End of game',
    title: 'The end',
    text: 'The game is over. [winner] wins. Let us go around the circle and reveal who everyone really was.',
  },
];

export const bundledDeathStories: { id: string; when: DeathStory['when']; text: string }[] = [
  { id: 'none-1', when: 'none', text: 'The night passes without a sound. Everyone wakes up safe, for now.' },
  { id: 'none-2', when: 'none', text: 'A cold wind blew through the town last night, but every door is still shut and every bed still warm.' },
  { id: 'one-1', when: 'one', text: 'At dawn, [dead] does not come out to greet the morning. They will not come out again.' },
  { id: 'one-2', when: 'one', text: 'A single candle still burns in the window of [dead], but [dead] is gone.' },
  { id: 'one-3', when: 'one', text: '[alive] knocks on the door of [dead]. There is no answer.' },
  { id: 'many-1', when: 'many', text: 'It was a long night. The bells toll for [dead list].' },
  { id: 'many-2', when: 'many', text: 'The town wakes to find several empty chairs. [dead list] did not survive the night.' },
  { id: 'revived-1', when: 'revived', text: 'Something stirs. [revived] walks back into the square, alive again.' },
];
