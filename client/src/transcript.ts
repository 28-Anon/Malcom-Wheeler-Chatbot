import type { ChatMessage, TopicId } from "./types/dialogue";
import { STORY_TOPICS, TOPIC_NAMES } from "./topics";

/*
 * Lets the user keep a copy of their conversation as a plain text file (#188).
 * Everything happens in the browser: nothing is sent to the server.
 */

/**
 * Builds the text of the transcript.
 * @param messages - The conversation so far, oldest first.
 * @param topics - The topics visited; only the story topics are listed.
 * @param date - When the transcript was downloaded, shown at the top.
 * @returns The whole file as one string, with a blank line between messages.
 */
export function transcriptText(messages: ChatMessage[], topics: TopicId[], date: Date): string {
  const day = date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  const time = [date.getHours(), date.getMinutes()].map(part => String(part).padStart(2, "0")).join(":");
  const explored = topics.filter(topic => STORY_TOPICS.includes(topic)).map(topic => TOPIC_NAMES[topic]);

  const heading = [
    "The Major's Desk: an interview with Malcolm Wheeler-Nicholson",
    `Downloaded ${day}, ${time}`,
    ...(explored.length > 0 ? [`Topics explored: ${explored.join(" · ")}`] : []),
  ];
  const lines = messages.map(message => `${message.speaker === "user" ? "You" : "The Major"}: ${message.text}`);
  return `${heading.join("\n")}\n\n${lines.join("\n\n")}\n`;
}

/**
 * The name the file is saved under, e.g. interview-with-malcolm-wheeler-nicholson-2026-12-13.txt.
 * @param date - When the transcript was downloaded. The local date is used, not UTC.
 */
export function transcriptFileName(date: Date): string {
  const day = [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(part => String(part).padStart(2, "0")).join("-");
  return `interview-with-malcolm-wheeler-nicholson-${day}.txt`;
}

/**
 * Saves the conversation as a .txt file on the user's device.
 * @param messages - The conversation so far, oldest first.
 * @param topics - The topics visited.
 */
export function downloadTranscript(messages: ChatMessage[], topics: TopicId[]): void {
  const now = new Date();
  const file = new Blob([transcriptText(messages, topics, now)], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(file);

  // A temporary link is the standard way to start a download from the browser
  const link = document.createElement("a");
  link.href = url;
  link.download = transcriptFileName(now);
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}