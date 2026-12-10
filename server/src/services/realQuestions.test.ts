import { describe, expect, it } from "vitest";
import { startSession } from "./dialogueEngine.js";
import { loadDialogueContent } from "./dialogueLoader.js";
import { matchIntent } from "./keywordMatcher.js";

/**
 * Realistic typed questions checked against the real intents.json (issue #78).
 * Each question must match the intent we expect, so keyword changes can't silently break them.
 */
const cases: [question: string, intent: string][] = [
  ["Where were you born?", "ask_born"],
  ["What was your childhood like?", "ask_childhood"],
  ["Do you have kids?", "ask_marriage"],
  ["Were you in the army?", "ask_army"],
  ["Why were you court-martialed?", "ask_court_martial"],
  ["What did the letter say?", "ask_letter"],
  ["What did you write for the pulp magazines?", "ask_pulps"],
  ["How much were you paid per word?", "ask_pulp_pay"],
  ["Why did you start a comic company?", "ask_founding"],
  ["What was New Fun?", "ask_new_fun"],
  ["What was the first comic book?", "ask_new_fun"],
  ["Did you meet Siegel and Shuster?", "ask_siegel_shuster"],
  ["Tell me about Detective Comics", "ask_titles"],
  ["What do you think of Batman?", "char_batman"],
  ["Who was Harry Donenfeld?", "ask_donenfeld"],
  ["How did you lose your company?", "ask_lost_company"],
  ["Why did you go bankrupt?", "ask_debts"],
  ["Do you have any regrets?", "ask_regrets"],
  ["How do you feel about DC today?", "ask_legacy"],
  ["Who is the Joker?", "char_joker"],
  // Superman's and Batman's worlds (characters.json)
  ["Who is Lex Luthor and why does Luthor hate Superman?", "char_lex_luthor"],
  ["Where is Superman from?", "char_krypton"],
  ["What is kryptonite?", "char_kryptonite"],
  ["Who is Jimmy Olsen?", "char_lois_lane"],
  ["How does nobody recognise Clark Kent?", "char_clark_kent"],
  ["Who is Brainiac?", "char_brainiac"],
  ["Who is Bizarro?", "char_bizarro"],
  ["What is the Phantom Zone?", "char_phantom_zone"],
  ["Tell me about Catwoman", "char_catwoman"],
  ["What about the Penguin?", "char_penguin"],
  ["Who is Two-Face?", "char_two_face"],
  ["Who's the Riddler?", "char_riddler"],
  ["Who is Commissioner Gordon?", "char_batman_allies"],
  ["What happened to Batman's parents?", "char_batman_origin"],
  ["What is the Batmobile?", "char_batman_gadgets"],
  ["Who are Batman's villains?", "char_batman_villains"],
  ["Who would win, Superman or Batman?", "char_who_would_win"],
  ["Batman vs Superman", "char_who_would_win"],
  ["Tell me about Lex Luthor", "char_lex_luthor"],
  ["What about Spider-Man?", "char_marvel_comics"],
  ["Is Wonder Woman any good?", "char_wonder_woman"],
  ["Who are your favourite villains?", "ask_villains"],
  ["How are you?", "ask_how_are_you"],
  ["What's your name?", "ask_who"],
];

describe("realistic typed questions (#78)", () => {
  const { graph, intents } = loadDialogueContent();
  // Rapport 70 so questions locked behind high rapport can still match
  const state = { ...startSession(graph, "test-session"), rapport: 70 };

  it.each(cases)("%s -> %s", (question, expected) => {
    expect(matchIntent(graph, intents, state, question)?.intent).toBe(expected);
  });
});
