import * as React from "react";
import Box from "@mui/material/Box";
import InputLabel from "@mui/material/InputLabel";
import TextField from "@mui/material/TextField";
import MenuItem from "@mui/material/MenuItem";
import FormControl from "@mui/material/FormControl";
import Select from "@mui/material/Select";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import { Room, SearchColumnProps } from "../constants/interfaces";

import RoomCard from "./RoomCard";
import SelectedRoomCard from "./SelectedRoomCard";

const SearchColumn: React.FC<SearchColumnProps> = ({
	filter,
	setFilter,
	inputValue,
	setInputValue,
	onSubmit,
	selectedRooms,
	setSelectedRooms,
	searchRes,
	onSelectRoom,
	onLearnMore,
}) => {
	return (
		<div className="w-1/5 p-4 bg-gray-50">
			<Box>
				<FormControl fullWidth>
					<InputLabel>Filter</InputLabel>
					<Select
						labelId="demo-simple-select-label"
						id="demo-simple-select"
						value={filter}
						label="Filter"
						onChange={(e) => setFilter(e.target.value)}
						sx={{
							backgroundColor: "white",
						}}
					>
						<MenuItem value={"rooms_fullname"}>Building Name</MenuItem>
						<MenuItem value={"rooms_name"}>Building Code</MenuItem>
					</Select>
				</FormControl>

				<Box mt={2} display="flex" alignItems="center">
					<TextField
						id="outlined-basic"
						label="Search"
						variant="outlined"
						fullWidth
						value={inputValue}
						onChange={(e) => setInputValue(e.target.value)}
						sx={{
							backgroundColor: "white",
						}}
					/>
					<Button variant="contained" color="primary" onClick={onSubmit} sx={{ ml: 1 }}>
						Submit
					</Button>
				</Box>
			</Box>

			{/* Cards Container with Scroll */}
			<Box
				sx={{
					overflowY: "auto",
					maxHeight: "72vh",
					scrollbarWidth: "none",
					"&::-webkit-scrollbar": { display: "none" },
					mt: 2,
				}}
			>
				{searchRes.length === 0 ? (
					<Typography variant="body1" color="textSecondary" align="center" sx={{ mt: 2 }}>
						Search result is empty
					</Typography>
				) : (
					searchRes.map((room, index) => {
						const isSelected = selectedRooms.find((selectedRoom) => selectedRoom.rooms_name === room.rooms_name);

						return isSelected ? (
							<SelectedRoomCard
								key={index}
								room={room}
								onSelect={(deselectedRoom: Room) =>
									setSelectedRooms(
										selectedRooms.filter((selected) => selected.rooms_name !== deselectedRoom.rooms_name)
									)
								}
								onLearnMore={onLearnMore}
							/>
						) : (
							<RoomCard key={index} room={room} onSelect={() => onSelectRoom(room)} onLearnMore={onLearnMore} />
						);
					})
				)}
			</Box>
		</div>
	);
};

export default SearchColumn;
