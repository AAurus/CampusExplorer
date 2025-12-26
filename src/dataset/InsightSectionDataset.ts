import { InsightSectionEntry, insightSectionKeys } from "./InsightEntries";
import { InsightDataset, InsightDatasetKind, InsightError } from "../controller/IInsightFacade";
import fs from "fs-extra";
import { DatasetJSON } from "../query/WhereUtils";

export default class InsightSectionDataset implements InsightDataset {
	public id: string;
	public kind: InsightDatasetKind;
	public numRows: number;
	private rows: Set<InsightSectionEntry>;
	private SECTIONS_OVERALL_YEAR = 1900;

	public getRows(): Set<InsightSectionEntry> {
		return this.rows;
	}

	public addRow(entry: InsightSectionEntry): void {
		this.rows.add(entry);
		this.numRows++;
	}

	public addRows(entries: Set<InsightSectionEntry>): void {
		entries.forEach((entry: InsightSectionEntry) => {
			this.addRow(entry);
		});
	}

	constructor(id: string, rows: Set<InsightSectionEntry> = new Set<InsightSectionEntry>()) {
		this.id = id;
		this.rows = rows;
		this.numRows = rows.size;
		this.kind = InsightDatasetKind.Sections;
	}

	public async processFiles(files: any[]): Promise<void> {
		const filePromises = files.map(async (file) => {
			const fileContent = await file.async("text");
			const parsedFile = JSON.parse(fileContent);
			const parsedEntries = this.parseEntries(parsedFile);
			this.addRows(parsedEntries);
		});

		await Promise.all(filePromises);

		if (this.numRows === 0) {
			throw new InsightError("No valid course sections found.");
		}
	}

	public parseEntries(entries: any): Set<InsightSectionEntry> {
		const result = new Set<InsightSectionEntry>();
		if (entries.result !== undefined) {
			entries.result.forEach((entry: any) => {
				let valid = true;
				insightSectionKeys.forEach((key: string) => {
					valid = valid && Object.prototype.hasOwnProperty.call(entry, key);
				});
				if (valid) {
					result.add({
						uuid: String(entry.id),
						id: String(entry.Course),
						title: String(entry.Title),
						instructor: String(entry.Professor),
						dept: String(entry.Subject),
						year: entry.Section === "overall" ? this.SECTIONS_OVERALL_YEAR : Number(entry.Year),
						avg: Number(entry.Avg),
						pass: Number(entry.Pass),
						fail: Number(entry.Fail),
						audit: Number(entry.Audit),
					});
				}
			});
		}
		return result;
	}

	public async saveDatasetAsJSON(id: string): Promise<void> {
		try {
			try {
				// see if the data directory exists
				await fs.access("./data");
			} catch {
				// Create the directory if it doesn't exist
				await fs.mkdir("./data");
			}

			const jsonData = this.toJSON();

			await fs.writeJSON(`./data/${id}.json`, jsonData);
		} catch (error) {
			throw new InsightError(`Failed to save dataset: ${(error as Error).message}`);
		}
	}

	private toJSON(): DatasetJSON {
		return {
			id: this.id,
			kind: this.kind,
			numRows: this.numRows,
			rows: Array.from(this.rows),
		};
	}
}
