import { InsightDatasetKind, InsightError } from "../controller/IInsightFacade";
import { COMP_KEY_LENGTH, KEY_LENGTH, MFIELD, ROOM_MFIELD, ROOM_SFIELD, SFIELD } from "./QueryConstants";
import { InsightRoomEntry, InsightSectionEntry } from "../dataset/InsightEntries";

/*-----------------------------
		DATA STRUCTURES
-------------------------------*/

export interface DatasetJSON {
	id: string;
	kind: InsightDatasetKind;
	numRows: number;
	rows: InsightSectionEntry[] | InsightRoomEntry[];
}

/*-----------------------------
		QUERY WHERE HELPERS
-------------------------------*/

/*-----------------------------
		Validate and parse
-------------------------------*/

// Helper to check if we can parse comparator
export function parseComparator(comparator: object): { comp: string; key: string; value: string | number } {
	let comp: string;
	let key: string;
	let value: string | number;

	try {
		let compObj: Record<string, any>; // object inside the comparator
		[comp, compObj] = Object.entries(comparator)[0];

		if (Object.keys(compObj).length !== COMP_KEY_LENGTH) {
			throw new InsightError("Invalid comparator: Expected 1 key found, many");
		}

		[key, value] = Object.entries(compObj)[0];
	} catch (_e) {
		throw new InsightError("Could not parse Comparator");
	}

	// Return an object with comp, key, and value
	return { comp, key, value };
}

export function validateMComparator(
	mKey: string,
	value: number | string,
	datasetID: string,
	mFields: string[]
): string {
	if (typeof value !== "number") {
		throw new InsightError("Bad MComparator: value is not a number");
	}

	if (mKey.split("_")[0] !== datasetID) {
		throw new InsightError("Cannot query multiple datasets");
	}

	const mField = mKey.split("_")[1];

	if (!mFields.includes(mField)) {
		throw new InsightError("Invalid MField found");
	}

	return mField;
}

export function validateSComparator(
	sKey: string,
	value: number | string,
	datasetID: string,
	sfields: string[]
): string {
	if (typeof value !== "string") {
		throw new InsightError("Bad SComparator: value is not a string");
	}

	if (sKey.split("_")[0] !== datasetID) {
		throw new InsightError("Can not query multiple datasets");
	}

	const sField = sKey.split("_")[1];

	if (!sfields.includes(sField)) {
		throw new InsightError("Invalid SField found");
	}

	if (value.length > KEY_LENGTH && value.slice(1, -1).includes("*")) {
		throw new InsightError("Bad wildcard usage");
	}

	return sField;
}

export function validateLogicStructure(logicArr: any): void {
	if (!Array.isArray(logicArr) || logicArr.length === 0) {
		throw new InsightError("Invalid AND: AND must be a non-empty array.");
	}
}

/*-----------------------------
		Filter
-------------------------------*/

export function applyFilter<T extends InsightSectionEntry | InsightRoomEntry>(
	id: string,
	entries: Set<T>,
	kind: InsightDatasetKind,
	filter: object
): Set<T> {
	if (Object.keys(filter).length !== COMP_KEY_LENGTH) {
		throw new InsightError("Invalid comparator: Expected 1 key found, many");
	}

	const isSectionEntry = kind === InsightDatasetKind.Sections;

	if ("AND" in filter) {
		return handleAndFilter(id, kind, entries, filter.AND as any[]);
	} else if ("OR" in filter) {
		return handleOrFilter(id, kind, entries, filter.OR as any[]);
	} else if ("NOT" in filter) {
		return handleNotFilter(id, kind, entries, filter.NOT as object);
	} else if ("LT" in filter || "GT" in filter || "EQ" in filter) {
		return handleMComparatorFilter(id, entries, filter, isSectionEntry);
	} else if ("IS" in filter) {
		return handleSComparatorFilter(id, entries, filter, isSectionEntry);
	} else {
		throw new InsightError("Invalid filter format");
	}
}

// Helper functions

function handleAndFilter<T extends InsightSectionEntry | InsightRoomEntry>(
	id: string,
	kind: InsightDatasetKind,
	entries: Set<T>,
	andFilter: any[]
): Set<T> {
	validateLogicStructure(andFilter);
	return applyAndFilter(id, kind, entries, andFilter);
}

function handleOrFilter<T extends InsightSectionEntry | InsightRoomEntry>(
	id: string,
	kind: InsightDatasetKind,
	entries: Set<T>,
	orFilter: any[]
): Set<T> {
	validateLogicStructure(orFilter);
	return applyOrFilter(id, kind, entries, orFilter);
}

function handleNotFilter<T extends InsightSectionEntry | InsightRoomEntry>(
	id: string,
	kind: InsightDatasetKind,
	entries: Set<T>,
	notFilter: object
): Set<T> {
	return applyNotFilter(id, kind, entries, notFilter);
}

function handleMComparatorFilter<T extends InsightSectionEntry | InsightRoomEntry>(
	id: string,
	entries: Set<T>,
	filter: object,
	isSectionEntry: boolean
): Set<T> {
	const { comp, key, value } = parseComparator(filter);
	const mField = validateMComparator(key, value, id, isSectionEntry ? MFIELD : ROOM_MFIELD);

	return new Set(
		[...entries].filter((entry) => {
			return applyMComparator(comp, (entry as any)[mField], value as number);
		})
	);
}

function handleSComparatorFilter<T extends InsightSectionEntry | InsightRoomEntry>(
	id: string,
	entries: Set<T>,
	filter: object,
	isSectionEntry: boolean
): Set<T> {
	const { key, value } = parseComparator(filter);
	const sField = validateSComparator(key, value, id, isSectionEntry ? SFIELD : ROOM_SFIELD);

	return new Set(
		[...entries].filter((entry) => {
			return applySComparator((entry as any)[sField], value as string);
		})
	);
}

/*-----------------------------
		Applying Filters
-------------------------------*/

export function applyAndFilter<T extends InsightSectionEntry | InsightRoomEntry>(
	datasetID: string,
	kind: InsightDatasetKind,
	entries: Set<T>,
	filters: any[]
): Set<T> {
	return filters.reduce((filteredEntries, filter) => {
		const result = applyFilter(datasetID, filteredEntries, kind, filter);
		return new Set([...filteredEntries].filter((entry) => result.has(entry)));
	}, entries);
}

export function applyOrFilter<T extends InsightSectionEntry | InsightRoomEntry>(
	datasetID: string,
	kind: InsightDatasetKind,
	entries: Set<T>,
	filters: any[]
): Set<T> {
	const results = filters.map((filter) => applyFilter(datasetID, entries, kind, filter));
	return new Set(results.flatMap((set) => [...set]));
}

export function applyNotFilter<T extends InsightSectionEntry | InsightRoomEntry>(
	datasetID: string,
	kind: InsightDatasetKind,
	entries: Set<T>,
	filter: object
): Set<T> {
	const matchingEntries = applyFilter(datasetID, entries, kind, filter) as Set<T>;
	return new Set([...entries].filter((entry) => !matchingEntries.has(entry)));
}

// Helper for applying MComparator
export function applyMComparator(mComp: string, entryVal: number, compVal: number): boolean {
	switch (mComp) {
		case "LT":
			return entryVal < compVal;
		case "GT":
			return entryVal > compVal;
		case "EQ":
			return entryVal === compVal;
	}

	throw new InsightError("Invalid MComparator found");
}

// Helper for applying SComparator (Wildcards)
export function applySComparator(entryVal: string, inputString: string): boolean {
	const regex = new RegExp("^" + inputString.replace(/\*/g, ".*") + "$");
	return regex.test(entryVal);
}
