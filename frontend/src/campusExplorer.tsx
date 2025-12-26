import * as React from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import MapExplorer from "./components/mapExplorer";
import axios from "axios";
import SelectedRoomCard from "./components/SelectedRoomCard";
import { Room } from "./constants/interfaces";
import Snackbar from "@mui/material/Snackbar";
import Alert from "@mui/material/Alert";
import SearchColumn from "./components/searchColumn";
import RoomInfoDialog from "./components/RoomInfoDialog";
import Button from "@mui/material/Button";
import RoomsDashboard from "./components/RoomsDashboard";

const CampusExplorer = () => {
	const [filter, setFilter] = React.useState("");
	const [inputValue, setInputValue] = React.useState("");
	const [searchRes, setSearchRes] = React.useState<Room[]>([]);
	const [selectedRooms, setSelectedRooms] = React.useState<Room[]>([]);
	const [infoRoom, setInfoRoom] = React.useState<Room | null>(null);
	const [errorToastOpen, setErrorToastOpen] = React.useState(false);
	const [openDialog, setOpenDialog] = React.useState(false); // For room info dialog visibility
	const [openDashboard, setOpenDashboard] = React.useState(false); // For dashboard popup visibility

	const handleSubmit = async () => {
		let whereClause = {};

		if (filter.length > 0) {
			whereClause = {
				OR: [
					{
						IS: {
							[filter]: inputValue + "*",
						},
					},
					{
						IS: {
							[filter]: "*" + inputValue + "*",
						},
					},
					{
						IS: {
							[filter]: "*" + inputValue,
						},
					},
				],
			};
		}

		const requestBody = {
			WHERE: whereClause,
			OPTIONS: {
				COLUMNS: [
					"rooms_fullname",
					"rooms_shortname",
					"rooms_number",
					"rooms_name",
					"rooms_address",
					"rooms_lat",
					"rooms_lon",
					"rooms_seats",
					"rooms_type",
					"rooms_furniture",
					"rooms_href",
				],
				ORDER: "rooms_name",
			},
		};

		try {
			const response = await axios.post("http://localhost:4321/query", requestBody);
			if (response.status === 200 && response.data.result) {
				setSearchRes(response.data.result);
				console.log("Query Success");
			} else {
				console.error("Unexpected response:", response);
			}
		} catch (error) {
			console.error("Error fetching data:", error);
		}
	};

	const handleSelectRoom = (room: Room) => {
		if (selectedRooms.length >= 5) {
			setErrorToastOpen(true);
		} else {
			setSelectedRooms([...selectedRooms, room]);
		}
	};

	const handleCloseToast = () => {
		setErrorToastOpen(false);
	};

	const handleLearnMore = (room: Room) => {
		setInfoRoom(room);
		setOpenDialog(true);
	};

	const handleCloseDialog = () => {
		setOpenDialog(false);
		setInfoRoom(null);
	};

	// Opens the dashboard dialog
	const handleOpenDashboard = () => {
		setOpenDashboard(true);
	};

	// Closes the dashboard dialog
	const handleCloseDashboard = () => {
		setOpenDashboard(false);
	};

	return (
		<div className="bg-blue-500 min-h-screen text-black flex flex-col">
			{/* HEADER */}
			<header className="font-semibold text-4xl py-4 pl-4 text-gray-50">UBC CAMPUS EXPLORER</header>

			{/* BODY */}
			<div className="flex-1 flex flex-row">
				{/* LEFT COLUMN */}
				<SearchColumn
					filter={filter}
					setFilter={setFilter}
					inputValue={inputValue}
					setInputValue={setInputValue}
					onSubmit={handleSubmit}
					selectedRooms={selectedRooms}
					setSelectedRooms={setSelectedRooms}
					searchRes={searchRes}
					onSelectRoom={handleSelectRoom}
					onLearnMore={handleLearnMore}
				/>

				{/* MAP */}
				<div className="w-3/5 bg-yellow-100">
					<MapExplorer selectedRooms={selectedRooms} />
				</div>

				{/* RIGHT COLUMN */}
				<div className="w-1/5 p-4 bg-gray-50">
					<Typography variant="body1">Selected Rooms</Typography>
					<Box
						sx={{
							overflowY: "auto",
							maxHeight: "72vh",
							scrollbarWidth: "none",
							"&::-webkit-scrollbar": { display: "none" },
							mt: 2,
						}}
					>
						{selectedRooms.map((room, index) => (
							<SelectedRoomCard
								key={index}
								room={room}
								onSelect={(selectedRoom) =>
									setSelectedRooms(selectedRooms.filter((r) => r.rooms_name !== selectedRoom.rooms_name))
								}
								onLearnMore={handleLearnMore}
							/>
						))}
					</Box>
					{/* Dashboard Button */}
					{selectedRooms.length > 0 && (
						<Button variant="contained" color="primary" onClick={handleOpenDashboard} sx={{ mt: 2 }}>
							Dashboard
						</Button>
					)}
				</div>
			</div>

			{/* FOOTER GUTTERSPACE */}
			<footer className="py-4"></footer>

			{/* Dialog for Learn More */}
			{infoRoom && <RoomInfoDialog room={infoRoom} openDialog={openDialog} onCloseDialog={handleCloseDialog} />}

			{/* Error toaster component */}
			<Snackbar open={errorToastOpen} autoHideDuration={3000} onClose={handleCloseToast}>
				<Alert onClose={handleCloseToast} severity="error" sx={{ width: "100%" }}>
					You can only select 5 rooms max.
				</Alert>
			</Snackbar>

			{/* Dashboard Popup */}
			<RoomsDashboard rooms={selectedRooms} openDialog={openDashboard} onCloseDialog={handleCloseDashboard} />
		</div>
	);
};

export default CampusExplorer;
