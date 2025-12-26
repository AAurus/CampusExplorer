export interface InsightSectionEntry {
	uuid: string;
	id: string;
	title: string;
	instructor: string;
	dept: string;
	year: number;
	avg: number;
	pass: number;
	fail: number;
	audit: number;
}

export const insightSectionKeys = [
	"id",
	"Course",
	"Title",
	"Professor",
	"Subject",
	"Year",
	"Avg",
	"Pass",
	"Fail",
	"Audit",
];

export interface InsightRoomEntry {
	fullname: string;
	shortname: string;
	number: string;
	name: string;
	address: string;
	lat: number;
	lon: number;
	seats: number;
	type: string;
	furniture: string;
	href: string;
}

export const insightRoomKeys = [
	"fullname",
	"shortname",
	"number",
	"name",
	"address",
	"seats",
	"type",
	"furniture",
	"href",
];
