import axios, { AxiosResponse } from "axios";
import { RouteData } from "../constants/interfaces";

const requestURL = "https://routes.googleapis.com/directions/v2:computeRoutes";

const requestConfig = {
	headers: {
		"X-Goog-Api-Key": process.env.REACT_APP_GOOGLE_MAPS_API_KEY,
		"X-Goog-FieldMask": "routes.duration,routes.polyline.encodedPolyline",
		"Content-Type": "application/json",
	},
};

function readyPositions(positions: { lat: number; lng: number }[]) {
	return positions.map((pos) => {
		return { latitude: pos.lat, longitude: pos.lng };
	});
}

async function mapQuery(positions: { latitude: number; longitude: number }[]) {
	if (positions.length < 2) {
		return [];
	} //failure case: not enough positions

	const pairs = generatePairs(positions);
	const queries = [];
	for (let pair of pairs) {
		let query = {
			origin: {
				location: {
					latLng: pair[0],
				},
			},
			destination: {
				location: {
					latLng: pair[1],
				},
			},
			travelMode: "WALK",
		};
		queries.push(query);
	}

	const responses = await Promise.allSettled(
		queries.map((query) => {
			console.log(query);
			return axios.post(requestURL, query, requestConfig);
		})
	);

	return parseResponses(responses);
}

function parseResponses(responses: PromiseSettledResult<AxiosResponse<any, any>>[]) {
	const routes: RouteData[] = [];

	for (let response of responses) {
		if (response.status === "fulfilled") {
			routes.push(response.value.data.routes[0]);
		}
	}

	return routes;
}

function generatePairs(array: any[]) {
	const result = [];
	for (let i = 0; i < array.length - 1; i++) {
		for (let j = i + 1; j < array.length; j++) {
			result.push([array[i], array[j]]);
		}
	}
	return result;
}

export { mapQuery, readyPositions };
