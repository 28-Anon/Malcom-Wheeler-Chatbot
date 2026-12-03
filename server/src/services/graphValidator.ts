import type { DialogueNode } from "../validation/dialogueSchema.js";
import { DOOR_CLOSED_NODE_ID, START_NODE_ID } from "./dialogueEngine.js";
import type { DialogueGraph } from "./dialogueLoader.js";

/** One problem found in the dialogue graph. */
export interface GraphProblem {
  rule: string;
  nodeId: string;
  message: string;
}

/**
 * Finds every node that can be reached from the starting nodes by following links.
 * @param graph - All dialogue nodes.
 * @param startIds - Where to start.
 * @param linksFrom - Which node ids can be reached in one step from a given node.
 * @returns The ids of every node reached, including the starting nodes.
 */
function reachableFrom(graph: DialogueGraph, startIds: string[], linksFrom: (id: string) => string[]): Set<string> {
  const reached = new Set<string>();
  const toVisit = [...startIds];

  // Breadth-first search: visit each node once, adding the nodes it links to
  while (toVisit.length > 0) {
    const id = toVisit.shift();
    if (id === undefined || reached.has(id) || !graph.has(id)) continue;
    reached.add(id);
    toVisit.push(...linksFrom(id));
  }

  return reached;
}

/** The ids a node's choices lead to. */
function nextIds(node: DialogueNode | undefined): string[] {
  return node?.choices.map((choice) => choice.next) ?? [];
}

/**
 * Checks the whole dialogue graph for problems that no single file would show (schema.md section 11).
 * Returns every problem found, so they can all be fixed at once.
 * @param graph - All dialogue nodes.
 * @param intentTargetIds - Nodes a typed question can jump to, so they count as ways into the graph.
 * @param startNodeId - Where every conversation starts.
 * @param engineOnlyNodeIds - Nodes the engine sends users to directly, so nothing needs to link to them.
 * @returns A list of problems. Empty if the graph is valid.
 */
export function validateGraph(
  graph: DialogueGraph,
  intentTargetIds: string[] = [],
  startNodeId: string = START_NODE_ID,
  engineOnlyNodeIds: string[] = [DOOR_CLOSED_NODE_ID],
): GraphProblem[] {
  const problems: GraphProblem[] = [];

  // Rule 5: every node can be reached from the start or from a typed question, otherwise nobody will ever see it
  const reachable = reachableFrom(graph, [startNodeId, ...intentTargetIds], (id) => nextIds(graph.get(id)));
  for (const id of graph.keys()) {
    if (!reachable.has(id) && !engineOnlyNodeIds.includes(id)) {
      problems.push({ rule: "Rule 5", nodeId: id, message: `can't be reached from ${startNodeId} or any intent` });
    }
  }
  
  // Rule 6: every non-ending node has a choice with no conditions, so a user can never be left with no buttons
  for (const node of graph.values()) {
    if (node.type !== "ending" && !node.choices.some((choice) => choice.conditions === undefined)) {
      problems.push({
        rule: "Rule 6",
        nodeId: node.id,
        message: "every choice has conditions, so a user could be left with no choices",
      });
    }
  }

  // Every node has a route to an ending, so there are no loops a user can never leave.
  // Search backwards from every ending: any node not found can never reach one.
  const linksInto = new Map<string, string[]>();
  for (const node of graph.values()) {
    for (const next of nextIds(node)) {
      linksInto.set(next, [...(linksInto.get(next) ?? []), node.id]);
    }
  }
  const endingIds = [...graph.values()].filter((node) => node.type === "ending").map((node) => node.id);
  const canReachEnding = reachableFrom(graph, endingIds, (id) => linksInto.get(id) ?? []);
  for (const id of graph.keys()) {
    if (!canReachEnding.has(id)) {
      problems.push({ rule: "Ending reachable", nodeId: id, message: "no route from here leads to an ending" });
    }
  }

  return problems;
}