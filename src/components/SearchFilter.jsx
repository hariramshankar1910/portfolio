import React, { useState } from "react";


export default function SearchFilter() {
  const [search, setSearch] = useState("");

  const names = [
    "Alice",
    "Bob",
    "Charlie",
    "David",
    "Emma",
    "Frank",
    "Grace",
    "Henry",
    "Isabella",
    "Jack",
  ];

  const filteredNames = names.filter((name) =>
    name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div style={{ width: "300px", margin: "20px auto" }}>
      <input
        type="text"
        placeholder="Search names..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        style={{
          width: "100%",
          padding: "8px",
          marginBottom: "10px",
        }}
      />

      <ul>
        {filteredNames.length > 0 ? (
          filteredNames.map((name, index) => (
            <li key={index}>{name}</li>
          ))
        ) : (
          <li>No matching names found</li>
        )}
      </ul>
    </div>
  );
}