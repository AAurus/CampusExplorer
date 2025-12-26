import React, { useState } from "react";
import { AdvancedMarker, APIProvider, ControlPosition, Map, MapControl, Pin } from "@vis.gl/react-google-maps";
import { MapExplorerProps, MapMarker, Room, RouteData } from "../constants/interfaces";
import { mapQuery, readyPositions } from "./mapQueryEngine";
import PolyLineWithDuration from "./polylineWithDuration";

const MapExplorer: React.FC<MapExplorerProps> = ({ selectedRooms }) => {
	const googleMapsApiKey = process.env.REACT_APP_GOOGLE_MAPS_API_KEY;

	if (!googleMapsApiKey) {
		return <MapError errorMessage="Google Maps API key not found. Please check your environment variables." />;
	}

	return (
		<APIProvider apiKey={googleMapsApiKey}>
			<MapExplorerMap selectedRooms={selectedRooms} />
		</APIProvider>
	);
};

const MapExplorerMap: React.FC<MapExplorerProps> = ({ selectedRooms }) => {
	const onRoomsUpdate = React.useCallback(importMarkers, []);
	const [movablePosition, setMovablePosition] = React.useState(center);
	const markers = onRoomsUpdate(selectedRooms);
	const [routes, setRoutes] = React.useState<RouteData[]>([]);
	const [activeRoute, setActiveRoute] = React.useState(-1);

	function importMarkers(rooms: Room[]) {
		var markers = [] as MapMarker[];
		rooms.forEach((room: Room) => {
			let buildingExists = false;
			for (let marker of markers) {
				if (marker.name === room.rooms_shortname + " - " + room.rooms_fullname) {
					buildingExists = true;
					marker.rooms.push(room);
					break;
				}
			}
			if (!buildingExists) {
				markers.push({
					pos: {
						lng: room.rooms_lon,
						lat: room.rooms_lat,
					},
					name: room.rooms_shortname + " - " + room.rooms_fullname,
					rooms: [room],
				});
			}
		});
		return markers;
	}

	function listRooms(rooms: Room[]) {
		const roomTexts = rooms.map((room: Room) => {
			return room.rooms_shortname + room.rooms_number + "\n";
		});
		return roomTexts.reduce((accumulator: string, current: string) => {
			return accumulator + current;
		});
	}

	function updateMovablePosition(lat: number, lon: number) {
		setMovablePosition({ lat: lat, lng: lon });
	}

	const CalculateRouteButton = () => {
		const initialText = "Calculate Routes";

		const [text, setText] = useState(initialText);

		async function changeText() {
			setText("Calculating...");
			const queryPos = readyPositions(markers.map((m) => m.pos));
			queryPos.push({
				latitude: movablePosition.lat,
				longitude: movablePosition.lng,
			});
			const routes = await mapQuery(queryPos);
			setRoutes(routes);
		}

		return (
			<button className="px-5 py-1.5 mx-2.5 bg-white rounded-sm shadow text-lg" onClick={changeText}>
				{text}
			</button>
		);
	};

	function loadRoutes() {
		const result = [];

		for (let i = 0; i < routes.length; i++) {
			const toggleActivate = () => {
				setActiveRoute(i);
			};

			result.push(
				<PolyLineWithDuration route={routes[i]} id={i} active={i === activeRoute} handleClick={toggleActivate} />
			);
		}

		return result;
	}

	const MapRoutes = () => {
		return <>{loadRoutes()}</>;
	};

	return (
		<Map style={mapContainerStyle} defaultCenter={center} defaultZoom={16} mapId={"DEMO_MAP_ID"}>
			<AdvancedMarker
				position={center}
				title="Drag Me"
				draggable={true}
				onDragEnd={(e) => {
					if (e.latLng) {
						updateMovablePosition(e.latLng.lat(), e.latLng.lng());
					}
				}}
			/>
			<MapRoutes />
			{markers.map((marker: MapMarker) => {
				return (
					<AdvancedMarker position={marker.pos} title={marker.name + "\n" + listRooms(marker.rooms)}>
						<Pin scale={0.75} />
					</AdvancedMarker>
				);
			})}
			<MapControl position={ControlPosition.LEFT_TOP}>
				<CalculateRouteButton />
			</MapControl>
		</Map>
	);
};

const MapError = (props: { errorMessage: string }) => {
	return (
		<div className="min-h-screen flex items-center justify-center bg-gray-200">
			<div className="text-red-600 text-xl">Error: {props.errorMessage}</div>
		</div>
	);
};

const mapContainerStyle = {
	width: "100%",
	height: "100%",
};

const center = {
	lat: 49.2606, // UBC coordinates
	lng: -123.246,
};

export default MapExplorer;
