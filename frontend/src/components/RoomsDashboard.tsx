import * as React from "react";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import { RoomsDashboardProps } from "../constants/interfaces";
import Box from "@mui/material/Box";

const RoomsDashboard: React.FC<RoomsDashboardProps> = ({ rooms, openDialog, onCloseDialog }) => {
	return (
		<Dialog open={openDialog} onClose={onCloseDialog}>
			<DialogTitle>Selected Rooms Summary</DialogTitle>
			<DialogContent>
				{rooms.length > 0 ? (
					rooms.map((room, index) => (
						<Box key={index} sx={{ mb: 1 }}>
							<Typography variant="h6">
								{room.rooms_shortname} {room.rooms_number}
							</Typography>
							<Typography variant="body2" color="text.secondary">
								{room.rooms_fullname} - {room.rooms_address}
							</Typography>
							<Typography variant="body2">Seats: {room.rooms_seats}</Typography>
							<Typography variant="body2">Type: {room.rooms_type}</Typography>
							<Typography variant="body2">Furniture: {room.rooms_furniture}</Typography>
						</Box>
					))
				) : (
					<Typography>No rooms selected.</Typography>
				)}
			</DialogContent>
			<DialogActions>
				<Button onClick={onCloseDialog} color="primary">
					Close
				</Button>
			</DialogActions>
		</Dialog>
	);
};

export default RoomsDashboard;
