import { InsightDataset, InsightDatasetKind, InsightError } from "../controller/IInsightFacade";
import {
	InsightRoomEntry,
	//insightRoomKeys
} from "./InsightEntries";
import fs from "fs-extra";
import { DatasetJSON } from "../query/WhereUtils";

export default class InsightRoomDataset implements InsightDataset {
	public id: string;
	public kind: InsightDatasetKind;
	public numRows: number;
	private readonly rows: Set<InsightRoomEntry>;

	public getRows(): Set<InsightRoomEntry> {
		return this.rows;
	}

	constructor(id: string, rows: Set<InsightRoomEntry> = new Set<InsightRoomEntry>()) {
		this.id = id;
		this.rows = rows;
		this.numRows = rows.size;
		this.kind = InsightDatasetKind.Rooms;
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
