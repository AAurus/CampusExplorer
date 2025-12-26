import { InsightError } from "../controller/IInsightFacade";

export const MFIELD = ["avg", "pass", "fail", "audit", "year"];
export const SFIELD = ["dept", "id", "instructor", "title", "uuid"];

export const ROOM_SFIELD = ["fullname", "shortname", "number", "name", "address", "type", "furniture"];
export const ROOM_MFIELD = ["lat", "lon", "seats"];

export const COMP_KEY_LENGTH = 1; // number of keys in GT, LT, EQ, IS
export const KEY_LENGTH = 2; // key length is the number of components in a key -> [idstring, sfield | mfield]

export function validateQuery(query: unknown): boolean {
	// Check query is a JSON
	if (typeof query !== "object" || query === null || query === undefined) {
		throw new InsightError("Invalid Query: not a valid JSON");
	}

	const { WHERE, OPTIONS } = query as any;
	// Check query has WHERE and OPTIONS
	if (!WHERE || !OPTIONS) {
		throw new InsightError("Invalid Query: Missing WHERE or OPTIONS");
	}

	// Check if options is invalid
	if (typeof OPTIONS !== "object" || Object.keys(OPTIONS).length === 0) {
		throw new InsightError("Invalid query: OPTIONS block is invalid.");
	}

	// Check OPTIONS has COLUMNS and it's a non-empty array
	if (!OPTIONS.COLUMNS || !Array.isArray(OPTIONS.COLUMNS) || OPTIONS.COLUMNS.length === 0) {
		throw new InsightError("Invalid query: OPTIONS block missing COLUMNS (must be non-empty).");
	}

	return true;
}
