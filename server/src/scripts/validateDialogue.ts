import { loadDialogueContent } from "../services/dialogueLoader.js";

/*
 * Checks the real dialogue files and prints the result.
 * Run with: npm run validate:dialogue
 * Useful after editing any dialogue file, to check nothing is broken before committing.
 */
try {
  const { graph, intents } = loadDialogueContent();
  console.log(`Dialogue is valid: ${graph.size} nodes and ${intents.length} intents checked.`);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}