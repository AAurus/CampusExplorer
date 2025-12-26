import * as React from 'react';
import Card from '@mui/material/Card';
import CardActions from '@mui/material/CardActions';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import { RoomCardProps } from "../constants/interfaces";

const SelectedRoomCard: React.FC<RoomCardProps> = ({ room, onSelect, onLearnMore }) => (
	<Card sx={{ marginBottom: 2, borderTop: '4px solid #007FFF' }}> {/* Thin blue bar */}
		<CardContent>
			<Typography gutterBottom variant="h5" component="div">
				{room.rooms_shortname} {room.rooms_number}
			</Typography>
			<Typography variant="body2" sx={{ color: 'text.secondary' }}>
				{room.rooms_fullname}
			</Typography>
		</CardContent>
		<CardActions>
			<Button size="small" onClick={() => onSelect(room)}>
				Deselect
			</Button>
			<Button size="small" onClick={() => onLearnMore(room)}>
				Learn More
			</Button>
		</CardActions>
	</Card>
);

export default SelectedRoomCard;
