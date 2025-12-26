import * as React from "react";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import { RoomInfoDialogProps } from "../constants/interfaces";

const RoomInfoDialog: React.FC<RoomInfoDialogProps> = ({ room, openDialog, onCloseDialog }) => {
	return (
		<Dialog open={openDialog} onClose={onCloseDialog}>
			<DialogTitle>Room Details</DialogTitle>
			<DialogContent>
				<Typography variant="h6">{room.rooms_fullname}</Typography>
				<Typography variant="body1">
					<strong>Shortname:</strong> {room.rooms_shortname}
				</Typography>
				<Typography variant="body1">
					<strong>Room Number:</strong> {room.rooms_number}
				</Typography>
				<Typography variant="body1">
					<strong>Address:</strong> {room.rooms_address}
				</Typography>
				<Typography variant="body1">
					<strong>Seats:</strong> {room.rooms_seats}
				</Typography>
				<Typography variant="body1">
					<strong>Latitude:</strong> {room.rooms_lat}
				</Typography>
				<Typography variant="body1">
					<strong>Longitude:</strong> {room.rooms_lon}
				</Typography>
				<Typography variant="body1">
					<strong>Room Link:</strong>{" "}
					<a href={room.rooms_href} target="_blank" rel="noopener noreferrer">
						{room.rooms_href}
					</a>
				</Typography>
			</DialogContent>
			<DialogActions>
				<Button onClick={onCloseDialog} color="primary">
					Close
				</Button>
			</DialogActions>
		</Dialog>
	);
};

export default RoomInfoDialog;
