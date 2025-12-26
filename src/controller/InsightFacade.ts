import {
	IInsightFacade,
	InsightDataset,
	InsightDatasetKind,
	InsightError,
	InsightResult,
	NotFoundError,
	ResultTooLargeError,
} from "./IInsightFacade";
import InsightSectionDataset from "../dataset/InsightSectionDataset";
import { InsightRoomEntry, InsightSectionEntry } from "../dataset/InsightEntries";
import fs from "fs-extra";
import JSZip from "jszip";
import { applyFilter } from "../query/WhereUtils";
import { selectColumns, sortResults, toInsightResult } from "../query/OptionsUtils";
import { processTransformations, validateTransformations } from "../query/TransformationsUtils";
import { validateQuery } from "../query/QueryConstants";
import ParseUtils from "../dataset/ParseUtils";
import InsightRoomDataset from "../dataset/InsightRoomDataset";

/**
 * This is the main programmatic entry point for the project.
 * Method documentation is in IInsightFacade
 *
 */
export default class InsightFacade implements IInsightFacade {
	private datasets = new Map<string, InsightDataset>();
	private MAX_QUERY_LENGTH = 5000;

	public async addDataset(id: string, content: string, kind: InsightDatasetKind): Promise<string[]> {
		const parsedId = id.match(/^[^_]+$/);
		if (!parsedId || id.trim() === "") {
			throw new InsightError("Invalid ID");
		}

		if (this.datasets.has(id)) {
			throw new InsightError(`Dataset with ID '${id}' already exists.`);
		}

		// Check if the dataset already exists on disk
		const filePath = `./data/${id}.json`;
		if (await fs.pathExists(filePath)) {
			throw new InsightError(`Dataset with ID '${id}' already exists on disk.`);
		}

		// Load and process the zip content
		try {
			const zip = await JSZip.loadAsync(content, { base64: true });

			let dataset;
			if (kind === InsightDatasetKind.Sections) {
				dataset = new InsightSectionDataset(id);

				const files = this.getCourseFiles(zip);
				await dataset.processFiles(files);
			} else {
				const roomsParser = new ParseUtils();
				dataset = await roomsParser.loadRoomsFromZip(zip, id);
			}

			this.datasets.set(id, dataset);

			// save dataset to JSON under data directory
			await dataset.saveDatasetAsJSON(id);

			const filesInDirectory = await fs.readdir("./data");
			return filesInDirectory.map((file) => file.replace(".json", ""));
		} catch (error) {
			throw new InsightError(`Failed to process dataset: ${(error as Error).message}`);
		}
	}

	private getCourseFiles(zip: any): any[] {
		const folder = zip.folder("courses");
		if (!folder) {
			throw new InsightError("Dataset missing 'courses/' folder.");
		}

		const files = folder.filter((_path: string, file: { dir: boolean }) => !file.dir);
		if (files.length === 0) {
			throw new InsightError("No valid course files found.");
		}

		return files;
	}

	public async removeDataset(id: string): Promise<string> {
		const parsedId = id.match(/^[^_]+$/);
		if (!parsedId || id.trim() === "") {
			throw new InsightError("Invalid ID");
		} else {
			const filePath = `./data/${id}.json`;
			if (await fs.pathExists(filePath)) {
				await fs.remove(filePath);
			} else {
				throw new NotFoundError(`ID ${id} not found in dataset!;`);
			}

			this.datasets.delete(id);

			return id;
		}
	}

	public async performQuery(query: unknown): Promise<InsightResult[]> {
		// validate and parse
		validateQuery(query);
		const { WHERE, OPTIONS, TRANSFORMATIONS } = query as any;

		// Extract dataset ID from the first column (COLUMNS must have at least one value)
		let datasetID: string;
		if (TRANSFORMATIONS) {
			try {
				datasetID = TRANSFORMATIONS.GROUP[0].split("_")[0];
			} catch (_e) {
				throw new InsightError("Couldn't parse Transformation Group to get dataset ID");
			}
		} else {
			datasetID = OPTIONS.COLUMNS[0].split("_")[0];
		}

		// Get the dataset from memory or disk
		const dataset = await this.getDataset(datasetID);
		if (!dataset) {
			throw new InsightError(`Dataset ${datasetID} not found`);
		}

		const filteredData = this.filterData(dataset, datasetID, WHERE);
		let result: InsightResult[];

		// Handle transformations if present
		if (TRANSFORMATIONS) {
			validateTransformations(TRANSFORMATIONS, datasetID, dataset.kind, OPTIONS.COLUMNS);
			result = processTransformations<InsightSectionEntry | InsightRoomEntry>(filteredData, TRANSFORMATIONS);
		} else {
			result = toInsightResult(filteredData, dataset.kind, datasetID);
		}

		if (result.length > this.MAX_QUERY_LENGTH) {
			throw new ResultTooLargeError("Result too large");
		}

		return this.handleOptions(result, OPTIONS);
	}

	private filterData(
		dataset: InsightDataset,
		datasetID: string,
		WHERE: object
	): Set<InsightSectionEntry> | Set<InsightRoomEntry> {
		if (dataset.kind === InsightDatasetKind.Sections) {
			return Object.keys(WHERE).length === 0
				? (dataset as InsightSectionDataset).getRows()
				: applyFilter<InsightSectionEntry>(
						datasetID,
						(dataset as InsightSectionDataset).getRows(),
						dataset.kind,
						WHERE
				  );
		}

		// else
		return Object.keys(WHERE).length === 0
			? (dataset as InsightRoomDataset).getRows()
			: applyFilter<InsightRoomEntry>(datasetID, (dataset as InsightRoomDataset).getRows(), dataset.kind, WHERE);
	}

	private async getDataset(datasetID: string): Promise<InsightDataset | undefined> {
		if (this.datasets.has(datasetID)) {
			return this.datasets.get(datasetID);
		}

		try {
			const filePath = `./data/${datasetID}.json`;

			// Read and parse the JSON file
			const parsedDataset = await fs.readJSON(filePath);

			let dataset;
			if (parsedDataset.kind === InsightDatasetKind.Sections) {
				dataset = new InsightSectionDataset(
					parsedDataset.id,
					new Set(
						parsedDataset.rows.map((row: any) => {
							return row as InsightSectionEntry;
						})
					)
				);
			} else {
				dataset = new InsightRoomDataset(
					parsedDataset.id,
					new Set(
						parsedDataset.rows.map((row: any) => {
							return row as InsightRoomEntry;
						})
					)
				);
			}

			// Add the dataset to the global datasets map
			this.datasets.set(datasetID, dataset);

			// Return the set of InsightSectionEntry rows
			return dataset;
		} catch (error) {
			throw new InsightError(`Failed to get dataset ${datasetID}: ${(error as Error).message}`);
		}
	}

	private handleOptions(data: InsightResult[], options: any): InsightResult[] {
		const { COLUMNS, ORDER } = options;

		// Extract selected columns from entries
		const result = selectColumns(data, COLUMNS);

		// Sort the result if ORDER is specified
		if (ORDER !== undefined && result.length > 1) {
			sortResults(result, ORDER);
		}

		return result;
	}

	public async listDatasets(): Promise<InsightDataset[]> {
		let files: string[] = [];

		try {
			files = await fs.readdir("./data");
		} catch (_e) {
			// If the directory doesn't exist or an error occurs, return an empty list
			return [];
		}

		// If no files are present, return an empty list
		if (files.length === 0) {
			return [];
		}

		// Create an array of promises to read each file's content
		const readFilePromises = files.map(async (file) => {
			const fileContent = await fs.readJSON(`./data/${file}`);

			return {
				id: fileContent.id,
				kind: fileContent.kind as InsightDatasetKind,
				numRows: fileContent.numRows,
			};
		});

		// Wait for all the promises to resolve and return the results
		return await Promise.all(readFilePromises);
	}
}
