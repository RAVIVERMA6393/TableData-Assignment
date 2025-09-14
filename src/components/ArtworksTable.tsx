import React, { useEffect, useState, useCallback } from "react";
import { DataTable } from "primereact/datatable";
import { Column } from "primereact/column";
import { Checkbox } from "primereact/checkbox";
import { Button } from "primereact/button";
import type { Artwork } from "../types";

const API = "https://api.artic.edu/api/v1/artworks";
const LS_KEY = "artic_selected_ids_v1";

function saveSelectedIdsToLocalStorage(set: Set<number>) {
  const arr = Array.from(set);
  localStorage.setItem(LS_KEY, JSON.stringify(arr));
}

function loadSelectedIdsFromLocalStorage(): Set<number> {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return new Set(
        parsed.map((n) => Number(n)).filter((n) => !Number.isNaN(n))
      );
    }
  } catch {}
  return new Set();
}

const ArtworksTable: React.FC = () => {
  const [data, setData] = useState<Artwork[]>([]);
  const [loading, setLoading] = useState(false);
  const [totalRecords, setTotalRecords] = useState<number>(0);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [rowsPerPage] = useState<number>(10);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(() =>
    loadSelectedIdsFromLocalStorage()
  );

  const selectedRowsForCurrentPage = data.filter((r) => selectedIds.has(r.id));

  const fetchPage = useCallback(
    async (page: number) => {
      setLoading(true);
      try {
        const url = `${API}?page=${page}&limit=${rowsPerPage}`;
        const resp = await fetch(url);
        if (!resp.ok) throw new Error("Network error");
        const json = await resp.json();
        const fetchedData: any[] = Array.isArray(json.data) ? json.data : [];

        const artworks: Artwork[] = fetchedData.map((d) => ({
          id: d.id,
          title: d.title,
          place_of_origin: d.place_of_origin ?? null,
          artist_display: d.artist_display ?? null,
          inscriptions: d.inscriptions ?? null,
          date_start: d.date_start ?? null,
          date_end: d.date_end ?? null,
        }));
        setData(artworks);

        const total =
          json.pagination?.total ??
          (json.pagination?.total_pages
            ? json.pagination.total_pages * rowsPerPage
            : undefined);
        setTotalRecords(typeof total === "number" ? total : 0);
      } catch (err) {
        console.error("fetch error", err);
        setData([]);
        setTotalRecords(0);
      } finally {
        setLoading(false);
      }
    },
    [rowsPerPage]
  );

  useEffect(() => {
    fetchPage(1);
    setCurrentPage(1);
  }, [fetchPage]);

  useEffect(() => {
    saveSelectedIdsToLocalStorage(selectedIds);
  }, [selectedIds]);

  // FIX 1: type event as "any" (or define your own interface)
  const onPage = (event: any) => {
    const nextPageIndex = event.page ?? 0;
    const pageNumber = nextPageIndex + 1;
    setCurrentPage(pageNumber);
    fetchPage(pageNumber);
  };

  const onSelectionChange = (selectedRows: Artwork[]) => {
    const pageRowIds = data.map((d) => d.id);
    const currentlySelectedOnPage = new Set(selectedRows.map((r) => r.id));
    setSelectedIds((prev) => {
      const next = new Set(prev);
      currentlySelectedOnPage.forEach((id) => next.add(id));
      pageRowIds.forEach((pid) => {
        if (!currentlySelectedOnPage.has(pid)) {
          next.delete(pid);
        }
      });
      return next;
    });
  };

  const selectAllOnPage = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      data.forEach((r) => next.add(r.id));
      return next;
    });
  };

  const clearSelectionOnPage = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      data.forEach((r) => next.delete(r.id));
      return next;
    });
  };

  const clearAllSelection = () => {
    setSelectedIds(new Set());
  };

  const checkboxTemplate = (rowData: Artwork) => {
    const checked = selectedIds.has(rowData.id);
    return (
      <Checkbox
        checked={checked}
        onChange={(e) => {
          const checkedNow = e.checked ?? false;
          setSelectedIds((prev) => {
            const next = new Set(prev);
            if (checkedNow) next.add(rowData.id);
            else next.delete(rowData.id);
            return next;
          });
        }}
      />
    );
  };

  const SelectionPanel = () => {
    const count = selectedIds.size;
    const listPreview = Array.from(selectedIds).slice(0, 20).join(", ");
    return (
      <div
        style={{
          marginBottom: 12,
          display: "flex",
          gap: 8,
          alignItems: "center",
        }}
      >
        <div>
          <strong>Selected:</strong> {count}
          {count > 0 && (
            <div style={{ fontSize: 12, opacity: 0.8, marginTop: 4 }}>
              IDs: {listPreview}
              {count > 20 ? "..." : ""}
            </div>
          )}
        </div>
        <Button label="Select All (this page)" onClick={selectAllOnPage} />
        <Button label="Clear (this page)" onClick={clearSelectionOnPage} />
        <Button
          label="Clear All"
          onClick={clearAllSelection}
          className="p-button-danger"
        />
      </div>
    );
  };

  const header = (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
      }}
    >
      <div>
        <strong>Artworks</strong>
      </div>
      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
        <span style={{ fontSize: 14 }}>Page {currentPage}</span>
      </div>
    </div>
  );

  return (
    <div>
      <SelectionPanel />
      <DataTable
        value={data}
        paginator
        rows={rowsPerPage}
        totalRecords={totalRecords || undefined}
        lazy
        first={(currentPage - 1) * rowsPerPage}
        onPage={onPage}
        paginatorPosition="bottom"
        loading={loading}
        header={header}
        dataKey="id"
        selectionMode="checkbox"
        selection={selectedRowsForCurrentPage}
        onSelectionChange={(e: any) => onSelectionChange(e.value)}
      >
        <Column
          body={checkboxTemplate}
          style={{ width: "4rem", textAlign: "center" }}
        />
        <Column field="title" header="Title" sortable />
        <Column field="place_of_origin" header="Place of Origin" />
        <Column field="artist_display" header="Artist Display" />
        <Column field="inscriptions" header="Inscriptions" />
        <Column field="date_start" header="Date Start" />
        <Column field="date_end" header="Date End" />
      </DataTable>
    </div>
  );
};

export default ArtworksTable;
