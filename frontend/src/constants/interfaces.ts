export interface Room {
	rooms_fullname: string;
	rooms_shortname: string;
	rooms_number: string;
	rooms_name: string;
	rooms_address: string;
	rooms_lat: number;
	rooms_lon: number;
	rooms_seats: number;
	rooms_type: string;
	rooms_furniture: string;
	rooms_href: string;
}

export interface RoomCardProps {
	room: Room;
	onSelect: (room: Room) => void;
	onLearnMore: (room: Room) => void;
}

export interface SearchColumnProps {
	filter: string;
	setFilter: Function;
	inputValue: string;
	setInputValue: Function;
	onSubmit: () => Promise<void>;
	selectedRooms: Room[];
	setSelectedRooms: Function;
	searchRes: Room[];
	onSelectRoom: (room: Room) => void;
	onLearnMore: (room: Room) => void;
}

export interface RoomInfoDialogProps {
	room: Room;
	openDialog: boolean;
	onCloseDialog: () => void;
}

export interface RoomsDashboardProps {
	rooms: Room[];
	openDialog: boolean;
	onCloseDialog: () => void;
}

export interface MapExplorerProps {
	selectedRooms: Room[];
}

export interface MapMarker {
	pos: {
		lat: number;
		lng: number;
	};
	name: string;
	rooms: Room[];
}

export interface RouteData {
	duration: string;
	polyline: {
		encodedPolyline: string;
	};
}
