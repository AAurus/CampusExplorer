import React from "react";

const SearchBar = () => {
	return (
		<div className="bg-white p-2 shadow rounded-lg">
			<form className="w-full flex justify-between">
				<input className="p-2 grow text-sm" placeholder="Search for buildings or rooms..." />
				<button className="px-2 object-right bg-blue-500 text-white rounded-lg">Search</button>
			</form>
		</div>
	);
};

export default SearchBar;
