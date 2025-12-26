import Decimal from "decimal.js";
import { MFIELD, ROOM_MFIELD, ROOM_SFIELD, SFIELD } from "./QueryConstants";
import { InsightRoomEntry, InsightSectionEntry } from "../dataset/InsightEntries";
import { InsightDatasetKind, InsightError, InsightResult } from "../controller/IInsightFacade";

type ApplyRule = Record<
	string,
	{
		[token in ApplyToken]: string;
	}
>;

type ApplyToken = "MAX" | "MIN" | "AVG" | "COUNT" | "SUM";
const APPLY_TOKENS = ["MAX", "MIN", "AVG", "COUNT", "SUM"];
const NUMERIC_TOKENS = ["MAX", "MIN", "AVG", "SUM"];
const DECIMAL_PLACES = 2; // decimal places to round to

/*-----------------------------
		VALIDATION
-------------------------------*/

export function validateTransformations(
	transformations: any,
	datasetID: string,
	kind: InsightDatasetKind,
	columns: string[]
): void {
	if (!transformations || typeof transformations !== "object") {
		throw new InsightError("Invalid transformations structure");
	}

	const { GROUP, APPLY } = transformations;

	validateGroup(GROUP, kind, datasetID);

	validateApply(APPLY, kind, datasetID);

	validateTransformationColumns(columns, GROUP, APPLY);
}

function validateGroup(group: any, kind: InsightDatasetKind, datasetID: string): void {
	if (!Array.isArray(group) || group.length === 0) {
		throw new InsightError("GROUP must be a non-empty array");
	}

	const mFields = kind === InsightDatasetKind.Sections ? MFIELD : ROOM_MFIELD;
	const sFields = kind === InsightDatasetKind.Sections ? SFIELD : ROOM_SFIELD;

	group.forEach((key: any) => {
		if (typeof key !== "string") {
			throw new InsightError("GROUP key must be a string");
		}

		const [id, field] = key.split("_");
		if (id !== datasetID) {
			throw new InsightError("GROUP key references invalid dataset");
		}

		if (!field || (!mFields.includes(field) && !sFields.includes(field))) {
			throw new InsightError("Invalid GROUP field: ${field}");
		}
	});
}

function validateApply(apply: any, kind: InsightDatasetKind, datasetID: string): void {
	if (!Array.isArray(apply)) {
		throw new InsightError("APPLY must be an array");
	}

	const mFields = kind === InsightDatasetKind.Sections ? MFIELD : ROOM_MFIELD;
	const applyKeys = new Set<string>();
	apply.forEach((rule: any) => {
		validateApplyRule(rule, datasetID, mFields, applyKeys);
	});
}

function validateApplyRule(rule: any, datasetID: string, mFields: string[], applyKeys: Set<string>): void {
	if (typeof rule !== "object" || Object.keys(rule).length !== 1) {
		throw new InsightError("Invalid APPLY structure");
	}

	const applyKey = Object.keys(rule)[0];
	const applyKeyPattern = /^[^_]+$/;
	if (!applyKey || !applyKeyPattern.test(applyKey)) {
		throw new InsightError("Invalid APPLY key");
	}

	if (applyKeys.has(applyKey)) {
		throw new InsightError("Duplicate APPLY key");
	}
	applyKeys.add(applyKey);

	const applyBody = rule[applyKey];
	if (typeof applyBody !== "object" || Object.keys(applyBody).length !== 1) {
		throw new InsightError("Invalid APPLY rule structure");
	}

	const token = Object.keys(applyBody)[0] as ApplyToken;
	if (!APPLY_TOKENS.includes(token)) {
		throw new InsightError("Invalid APPLY token: ${token}");
	}

	const field = applyBody[token];
	if (typeof field !== "string") {
		throw new InsightError("APPLY field must be a string");
	}

	const [id, fieldName] = field.split("_");
	if (id !== datasetID) {
		throw new InsightError("APPLY field references invalid dataset");
	}

	// Validate that numeric tokens are only used with numeric fields
	if (NUMERIC_TOKENS.includes(token) && !mFields.includes(fieldName)) {
		throw new InsightError("Token ${token} can only be used with numeric fields");
	}
}

function validateTransformationColumns(columns: string[], group: string[], apply: ApplyRule[]): void {
	const validKeys = new Set([...group, ...apply.map((rule) => Object.keys(rule)[0])]);

	columns.forEach((column) => {
		if (!validKeys.has(column)) {
			throw new InsightError("Column ${column} must be either a GROUP key or an APPLY key");
		}
	});
}

/*-----------------------------
		TRANSFORM
-------------------------------*/

export function processTransformations<T extends InsightSectionEntry | InsightRoomEntry>(
	data: Set<T>,
	transformations: { GROUP: string[]; APPLY: ApplyRule[] }
): InsightResult[] {
	const { GROUP, APPLY } = transformations;
	const groups = groupData(data, GROUP);
	return applyTransformations(groups, GROUP, APPLY);
}

function groupData<T extends InsightSectionEntry | InsightRoomEntry>(
	data: Set<T>,
	groupKeys: string[]
): Map<string, T[]> {
	const groups = new Map<string, T[]>();

	for (const entry of data) {
		const groupKey = createGroupKey(entry, groupKeys);
		if (!groups.has(groupKey)) {
			groups.set(groupKey, []);
		}
		groups.get(groupKey)!.push(entry);
	}

	return groups;
}

function createGroupKey<T extends InsightSectionEntry | InsightRoomEntry>(entry: T, groupKeys: string[]): string {
	return groupKeys
		.map((key) => {
			const [, field] = key.split("_");
			return `${(entry as any)[field]}`;
		})
		.join("_");
}

function applyTransformations<T extends InsightSectionEntry | InsightRoomEntry>(
	groups: Map<string, T[]>,
	groupKeys: string[],
	applyRules: ApplyRule[]
): InsightResult[] {
	const results: InsightResult[] = [];

	for (const [, groupEntries] of groups) {
		if (groupEntries.length === 0) {
			continue;
		}

		const result: InsightResult = {};

		// Add GROUP key values
		groupKeys.forEach((key) => {
			const [, field] = key.split("_");
			result[key] = (groupEntries[0] as any)[field];
		});

		// Apply each APPLY rule
		applyRules.forEach((rule) => {
			const applyKey = Object.keys(rule)[0];
			const applyBody = rule[applyKey];
			const token = Object.keys(applyBody)[0] as ApplyToken;
			const field = applyBody[token];
			const [, fieldName] = field.split("_");

			result[applyKey] = calculateAggregation(
				token,
				groupEntries.map((entry) => (entry as any)[fieldName])
			);
		});

		results.push(result);
	}

	return results;
}

function calculateAggregation(token: ApplyToken, values: any[]): number {
	switch (token) {
		case "MAX":
			return Math.max(...values);
		case "MIN":
			return Math.min(...values);
		case "AVG": {
			const total = values.reduce((acc, num) => Decimal.add(new Decimal(num), acc), new Decimal(0));
			const avg = total.toNumber() / values.length;
			return Number(avg.toFixed(DECIMAL_PLACES));
		}
		case "SUM": {
			const total = values.reduce((acc, num) => acc.add(new Decimal(num)), new Decimal(0));
			return Number(total.toFixed(DECIMAL_PLACES));
		}
		case "COUNT":
			return new Set(values).size;
		default:
			throw new InsightError("Unsupported apply token: ${token}");
	}
}
