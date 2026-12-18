export interface NameMatch {
  score: number;
  verdict: 'match' | 'close' | 'no';
  reasons: string[];
}
export declare function matchNames(a: string, b: string): NameMatch;
export declare function nameSimilarity(a: string, b: string): number;
export declare function canonicalName(name: string): string;
export declare function consonantSkeleton(token: string): string;
export declare function dedupeNames(
  names: string[],
  options?: { threshold?: number }
): { indices: number[]; names: string[] }[];
export interface FoundMatch extends NameMatch {
  index: number;
  name: string;
}
export declare function findMatches<T = string>(
  query: string,
  candidates: T[],
  options?: {
    threshold?: number;
    limit?: number;
    key?: (T extends object ? keyof T : never) | ((candidate: T) => string | null | undefined);
  }
): FoundMatch[];
export declare const KNOWN_NAMES: string[];
export default matchNames;
