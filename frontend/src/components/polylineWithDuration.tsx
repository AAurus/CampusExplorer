import * as React from "react";
import { ControlPosition, MapControl } from "@vis.gl/react-google-maps";
import { Polyline } from "../external/visgl/components/polyline";
import { RouteData } from "../constants/interfaces";

const PolyLineWithDuration = (props: { route: RouteData; id: number; active: boolean; handleClick: () => void }) => {
	const colorRef = React.useRef(getActivityColor(props.active)); // Initialize color once

	return (
		<>
			<Polyline
				strokeWeight={props.active ? 7 : 5}
				strokeColor={colorRef.current}
				encodedPath={props.route.polyline.encodedPolyline}
				onClick={props.handleClick}
			/>
			{props.active && (
				<MapControl position={ControlPosition.BOTTOM_CENTER}>
					<MapRouteDurationBlock text={secondsToHMS(props.route.duration)} />
				</MapControl>
			)}
		</>
	);
};

const MapRouteDurationBlock = (props: { text: string }) => {
	return (
		<div className="pr-5 pl-2.5 py-1.5 m-2.5 bg-white rounded-sm shadow text-lg items-center justify-items-between flex flex-row cursor-pointer">
			{props.text}
		</div>
	);
};

function getRandomColor() {
	const digits = "0123456789ABCDEF";
	let result = "#";
	for (let i = 0; i < 6; i++) {
		result += digits[Math.floor(Math.random() * 16)];
	}
	return result;
}

function getActivityColor(active: boolean) {
	if (active) {
		return activeColor;
	}
	return inactiveColor;
}

function secondsToHMS(raw: string) {
	const rawNum = parseInt(raw.slice(0, raw.length - 1));
	const hours = Math.floor(rawNum / 3600);
	const minutes = Math.floor((rawNum - hours * 3600) / 60);
	const seconds = rawNum - hours * 3600 - minutes * 60;
	let result = "";
	if (hours > 0) {
		result = result.concat(hours + "h ");
	}
	if (minutes > 0) {
		result = result.concat(minutes + "m ");
	}
	result = result.concat(seconds + "s");
	return result;
}

const inactiveColor = "#AAAAAA";
const activeColor = "#3B82F6";

export default PolyLineWithDuration;
