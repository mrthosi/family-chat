import type { Poll, PollMode, PollOption, PollVote } from "./types";

export type PollAction =
  | { action: "vote"; option: number; value: PollVote | null }
  | { action: "add"; text: string }
  | { action: "remove"; option: number }
  | { action: "close"; closed: boolean }
  | { action: "remind" }
  | { action: "list"; items: string[] };

export const RATINGS = ["good", "ok", "no"] as const;

/** Whether every option is graded, instead of picking from them. */
export function isRated(mode: PollMode): boolean {
  return mode === "food" || mode === "rate";
}

/** User ids who gave an option this vote. */
export function votersOf(poll: Poll, option: PollOption, vote: PollVote): string[] {
  return Object.keys(poll.votes).filter((user) => poll.votes[user][option.id] === vote);
}

/**
 * Options from best to worst. Graded: fewest refusals first, so what nobody
 * refused leads, then the most "good", then the most "if I must". Ties keep
 * their original order.
 */
export function ranked(poll: Poll): PollOption[] {
  const count = (option: PollOption, vote: PollVote) => votersOf(poll, option, vote).length;
  return [...poll.options].sort(
    (a, b) =>
      count(a, "no") - count(b, "no") ||
      count(b, "good") - count(a, "good") ||
      count(b, "ok") - count(a, "ok") ||
      count(b, "yes") - count(a, "yes"),
  );
}

/** What is offered for the list: options somebody wants and nobody refused. */
export function suggested(poll: Poll): PollOption[] {
  return ranked(poll).filter(
    (option) =>
      !votersOf(poll, option, "no").length &&
      (votersOf(poll, option, "good").length || votersOf(poll, option, "yes").length),
  );
}

/** How many options a user still has to grade; for picking polls 1 until something is picked. */
export function missingVotes(poll: Poll, user: string): number {
  const votes = poll.votes[user] ?? {};
  if (!isRated(poll.mode)) return Object.keys(votes).length ? 0 : 1;
  return poll.options.filter((option) => !votes[option.id]).length;
}

/** Members whose vote is missing: an option not graded, or nothing picked. */
export function waitingFor(poll: Poll, members: string[]): string[] {
  return members.filter((user) => missingVotes(poll, user) > 0);
}
