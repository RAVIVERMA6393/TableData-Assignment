import React from "react";
import ArtworksTable from "./components/ArtworksTable";

const App: React.FC = () => {
  return (
    <div style={{ padding: 20 }}>
      <h1>Art Institute - Artworks (Server-side pagination)</h1>
      <ArtworksTable />
    </div>
  );
};

export default App;
