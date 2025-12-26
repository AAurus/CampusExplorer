import * as PARSE5 from "parse5";
import InsightRoomDataset from "./InsightRoomDataset";
import { InsightError } from "../controller/IInsightFacade";
import { InsightRoomEntry } from "./InsightEntries";
import http from "http";

export default class ParseUtils {
	private TEAM_NUMBER = 158;

	public async loadRoomsFromZip(zip: any, id: string): Promise<InsightRoomDataset> {
		// Extract and parse `index.htm`
		const indexFile = zip.file("index.htm");
		if (!indexFile) {
			throw new InsightError("index.htm file missing in dataset.");
		}

		const indexHtml = await indexFile.async("string");
		const buildings = this.parseBuildings(indexHtml);

		const entries = new Set<InsightRoomEntry>();

		// Parse each building room file if it exists
		const roomPromises = buildings.map(async (building) => {
			if (building.roomPath) {
				// Remove the './' prefix if it exists and get just the htm file path
				const roomFileName = building.roomPath.replace(/^\.\//, "");
				const roomFile = zip.file(roomFileName);

				if (roomFile) {
					const roomHtml = await roomFile.async("string");
					const geolocation = await this.fetchGeolocation(building.address);
					if (geolocation) {
						const rooms = this.parseRooms(roomHtml, building, geolocation);
						rooms.forEach((room) => entries.add(room));
					}
				} else {
					throw new InsightError("Room file missing");
				}
			}
		});

		// Await all room file loading and parsing to complete
		await Promise.all(roomPromises);

		if (entries.size === 0) {
			throw new InsightError("No valid rooms found");
		}

		//Create and return the dataset
		return new InsightRoomDataset(id, entries);
	}

	private parseBuildings(html: string): { code: string; name: string; address: string; roomPath: string }[] {
		const document = PARSE5.parse(html);
		const buildings: { code: string; name: string; address: string; roomPath: string }[] = [];

		// Locate the table in `index.htm` that contains the building data
		const table = this.findTable(document);
		if (!table) {
			throw new InsightError("Building table not found.");
		}

		const rows = this.findRowsInTable(table);
		rows.forEach((row: any) => {
			const buildingCode = this.extractCellText(row, "building-code");
			const buildingName = this.extractCellText(row, "title");
			const buildingAddress = this.extractCellText(row, "building-address");
			const roomPath = this.extractRoomPath(row, "title");

			if (buildingCode && buildingName && buildingAddress && roomPath) {
				buildings.push({
					code: buildingCode,
					name: buildingName,
					address: buildingAddress,
					roomPath: roomPath,
				});
			}
		});

		return buildings;
	}

	// New method to extract the room path from the href attribute
	private extractRoomPath(row: any, cellClass: string): string {
		const cell = row.childNodes.find((node: any) =>
			node.attrs?.some((attr: any) => attr.name === "class" && attr.value.includes(cellClass))
		);

		if (cell) {
			const anchorTag = cell.childNodes.find((child: any) => child.nodeName === "a");
			if (anchorTag) {
				const hrefAttr = anchorTag.attrs.find((attr: any) => attr.name === "href");
				return hrefAttr?.value || "";
			}
		}

		return "";
	}

	// Rest of the methods remain the same...
	private parseRooms(
		html: string,
		building: { code: string; name: string; address: string },
		geolocation: { lat: number; lon: number }
	): Set<InsightRoomEntry> {
		const document = PARSE5.parse(html);
		const rooms = new Set<InsightRoomEntry>();

		// Find table with room information
		const roomTable = this.findTable(document);
		if (!roomTable) {
			return rooms;
		}

		const rows = this.findRowsInTable(roomTable);

		rows.forEach((row: any) => {
			const roomNumber = this.extractCellText(row, "room-number");
			const roomCapacity = this.extractCellText(row, "room-capacity");
			const roomFurniture = this.extractCellText(row, "room-furniture");
			const roomType = this.extractCellText(row, "room-type");

			if (roomNumber !== null && roomCapacity !== null && roomFurniture !== null && roomType !== null) {
				const roomEntry: InsightRoomEntry = this.makeRoomEntry(
					building,
					geolocation,
					roomNumber,
					roomCapacity,
					roomFurniture,
					roomType
				);
				rooms.add(roomEntry);
			}
		});
		return rooms;
	}

	private makeRoomEntry(
		building: { code: string; name: string; address: string },
		geolocation: { lat: number; lon: number },
		roomNumber: string,
		roomCapacity: string,
		roomFurniture: string,
		roomType: string
	): InsightRoomEntry {
		return {
			fullname: String(building.name),
			shortname: String(building.code),
			number: String(roomNumber),
			name: building.code + "_" + roomNumber,
			address: String(building.address),
			lat: Number(geolocation.lat),
			lon: Number(geolocation.lon),
			seats: Number(parseInt(roomCapacity, 10)),
			type: String(roomType),
			furniture: String(roomFurniture),
			href: `http://students.ubc.ca/campus/discover/buildings-and-classrooms/room/${building.code}-${roomNumber}`,
		};
	}

	// Utility function to find the table element by description
	private findTable(node: any): any {
		// Check if this is a table node
		if (node.nodeName === "table") {
			// Look for tbody within the table
			const tbody = node.childNodes.find((child: any) => child.nodeName === "tbody");
			if (tbody) {
				// Get all rows in the tbody
				const rows = tbody.childNodes.filter((child: any) => child.nodeName === "tr");

				// Check at least one row exists
				if (rows.length > 0) {
					// Get all td cells from the first row
					const cells = rows[0].childNodes.filter((child: any) => child.nodeName === "td");

					// Check if any cell has one of our valid classes
					for (const cell of cells) {
						if (cell.attrs) {
							const classAttr = cell.attrs.find((attr: any) => attr.name === "class");
							if (classAttr) {
								// Check if any of our valid classes is present
								for (const validClass of this.validCellClasses) {
									if (classAttr.value.includes(validClass)) {
										return node; // Found valid table, return immediately
									}
								}
							}
						}
					}
				}
			}
		}

		// Recursively check children if no valid table found at this level
		if (node.childNodes) {
			for (const child of node.childNodes) {
				const result = this.findTable(child);
				if (result) {
					return result;
				}
			}
		}

		return null;
	}

	// Utility function to extract rows from a table body (tbody)
	private findRowsInTable(table: any): any[] {
		const tbody = table.childNodes.find((node: any) => node.nodeName === "tbody");
		if (!tbody) {
			return [];
		}

		return tbody.childNodes.filter((node: any) => node.nodeName === "tr");
	}

	// Extracts text from a specific cell class in a row
	private extractCellText(row: any, cellClass: string): string | null {
		const cell = row.childNodes.find((node: any) =>
			node.attrs?.some((attr: any) => attr.name === "class" && attr.value.includes(cellClass))
		);

		if (cell) {
			// Check for <a> tags and text nodes within the cell
			const anchorTag = cell.childNodes.find((child: any) => child.nodeName === "a");
			if (anchorTag) {
				// Extract text within <a> tag
				const textNode = anchorTag.childNodes.find((child: any) => child.nodeName === "#text");
				return textNode?.value.trim();
			} else {
				// Fallback to finding direct text nodes if no <a> tag is present
				const textNode = cell.childNodes.find((child: any) => child.nodeName === "#text");
				return textNode?.value.trim();
			}
		}

		return null;
	}

	// fetch geolocation data
	private async fetchGeolocation(address: string): Promise<{ lat: number; lon: number } | null> {
		const encodedAddress = encodeURIComponent(address);
		const url = `http://cs310.students.cs.ubc.ca:11316/api/v1/project_team${this.TEAM_NUMBER}/${encodedAddress}`;

		return new Promise((resolve, reject) => {
			http
				.get(url, (response) => {
					let data = "";
					response.on("data", (chunk) => (data += chunk));
					response.on("end", () => {
						const geoResponse = JSON.parse(data);
						if (geoResponse.lat && geoResponse.lon) {
							resolve({ lat: geoResponse.lat, lon: geoResponse.lon });
						} else {
							resolve(null);
						}
					});
				})
				.on("error", () => reject(null));
		});
	}

	// Define the valid cell classes we're looking for
	private validCellClasses = [
		"title",
		"building-code",
		"building-address",
		"room-number",
		"room-capacity",
		"room-furniture",
		"room-type",
	];
}
