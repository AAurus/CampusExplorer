import { InsightRoomEntry, InsightSectionEntry } from "../dataset/InsightEntries";
import { InsightDatasetKind, InsightError, InsightResult } from "../controller/IInsightFacade";

interface OrderObject {
	dir: "UP" | "DOWN";
	keys: string[];
}

/*-----------------------------
		QUERY COLUMN HELPERS
-------------------------------*/

// Helper function to select specified columns from the data
export function selectColumns(data: InsightResult[], COLUMNS: any[]): InsightResult[] {
	const result: InsightResult[] = [];

	// Handle InsightResult[]
	data.forEach((entry) => {
		const selectedEntry: any = {};
		COLUMNS.forEach((column: any) => {
			if (column in entry) {
				selectedEntry[column] = entry[column];
			} else {
				throw new InsightError("Bad Column Selected, does not exist");
			}
		});
		result.push(selectedEntry);
	});

	return result;
}

export function toInsightResult(
	data: Set<InsightSectionEntry> | Set<InsightRoomEntry>,
	kind: InsightDatasetKind,
	datasetID: string
): InsightResult[] {
	if (kind === InsightDatasetKind.Sections) {
		return Array.from(data as Set<InsightSectionEntry>, (entry: InsightSectionEntry) => ({
			[`${datasetID}_dept`]: entry.dept,
			[`${datasetID}_id`]: entry.id,
			[`${datasetID}_avg`]: entry.avg,
			[`${datasetID}_instructor`]: entry.instructor,
			[`${datasetID}_title`]: entry.title,
			[`${datasetID}_pass`]: entry.pass,
			[`${datasetID}_fail`]: entry.fail,
			[`${datasetID}_audit`]: entry.audit,
			[`${datasetID}_uuid`]: entry.uuid,
			[`${datasetID}_year`]: entry.year,
		}));
	} else {
		return Array.from(data as Set<InsightRoomEntry>, (entry: InsightRoomEntry) => ({
			[`${datasetID}_fullname`]: entry.fullname,
			[`${datasetID}_shortname`]: entry.shortname,
			[`${datasetID}_number`]: entry.number,
			[`${datasetID}_name`]: entry.name,
			[`${datasetID}_address`]: entry.address,
			[`${datasetID}_lat`]: entry.lat,
			[`${datasetID}_lon`]: entry.lon,
			[`${datasetID}_seats`]: entry.seats,
			[`${datasetID}_type`]: entry.type,
			[`${datasetID}_furniture`]: entry.furniture,
			[`${datasetID}_href`]: entry.href,
		}));
	}
}

// Helper function to validate ORDER keys
function validateOrderKey(key: string, entry: InsightResult): void {
	if (!(key in entry)) {
		throw new InsightError("Bad Order Key; does not exist in entry");
	}
}

// Helper function to sort the result based on the ORDER field
export function sortResults(result: InsightResult[], ORDER: string | OrderObject): void {
	// Handle simple string ORDER case
	if (typeof ORDER === "string") {
		validateOrderKey(ORDER, result[0]);
		result.sort((a, b) => {
			if (a[ORDER] < b[ORDER]) {
				return -1;
			}
			if (a[ORDER] > b[ORDER]) {
				return 1;
			}
			return 0;
		});
		return;
	}

	// Handle complex ORDER object case
	if (typeof ORDER !== "object" || !ORDER.dir || !Array.isArray(ORDER.keys) || ORDER.keys.length === 0) {
		throw new InsightError("Invalid ORDER object structure");
	}

	const { dir, keys } = ORDER;
	if (dir !== "UP" && dir !== "DOWN") {
		throw new InsightError("Invalid direction in ORDER");
	}

	// Validate all keys
	keys.forEach((key) => validateOrderKey(key, result[0]));

	// Sort based on multiple keys
	result.sort((a, b) => {
		for (const key of keys) {
			if (a[key] < b[key]) {
				return dir === "UP" ? -1 : 1;
			}
			if (a[key] > b[key]) {
				return dir === "UP" ? 1 : -1;
			}
		}
		return 0;
	});
}
