"use client";

import React, { useState, useMemo } from "react";
import * as XLSX from "xlsx";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Download,
  SlidersHorizontal,
  Search,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";
import { ColumnConfig, DataTableProps } from "@/types";

export function DataTable<T extends Record<string, any>>({
  data,
  columns,
  pageSizeOptions = [10, 25, 50, 100],
  defaultPageSize,
  enableExport = true,
  exportFileName = "Export_Data",
  searchPlaceholder = "Search records...",
  isLoading = false,
  emptyText = "No records found.",
  onRowClick,
  actionRenderer,
}: DataTableProps<T>) {
  // 1. Column Visibility State
  const [columnVisibility, setColumnVisibility] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    columns.forEach((col) => {
      initial[String(col.key)] = col.defaultVisible !== false;
    });
    return initial;
  });

  // 2. Sorting State
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");

  // 3. Search and Filtering State
  const [globalSearch, setGlobalSearch] = useState("");
  const [columnFilters, setColumnFilters] = useState<Record<string, string>>({});

  // 4. Pagination State
  const initialPageSize = defaultPageSize || pageSizeOptions[0] || 10;
  const [pageSize, setPageSize] = useState<number>(initialPageSize);
  const [currentPage, setCurrentPage] = useState<number>(1);

  // Sorting Handler
  const handleSort = (key: string) => {
    if (sortKey === key) {
      if (sortOrder === "asc") setSortOrder("desc");
      else {
        setSortKey(null);
        setSortOrder("asc");
      }
    } else {
      setSortKey(key);
      setSortOrder("asc");
    }
    setCurrentPage(1);
  };

  // Defensive guard for non-array data
  const safeData = useMemo(() => (Array.isArray(data) ? data : []), [data]);

  // Filter & Search Processing
  const filteredData = useMemo(() => {
    return safeData.filter((row) => {
      // Global Search
      if (globalSearch.trim()) {
        const query = globalSearch.toLowerCase();
        const matchesGlobal = columns.some((col) => {
          const val = row[col.key as keyof T];
          if (val == null) return false;
          return String(val).toLowerCase().includes(query);
        });
        if (!matchesGlobal) return false;
      }

      // Column-Specific Filters
      for (const [colKey, filterVal] of Object.entries(columnFilters)) {
        if (!filterVal || filterVal === "ALL") continue;
        const rowVal = row[colKey as keyof T];
        if (rowVal == null) return false;
        if (String(rowVal).toLowerCase() !== String(filterVal).toLowerCase()) {
          return false;
        }
      }

      return true;
    });
  }, [data, columns, globalSearch, columnFilters]);

  // Sorted Data Processing
  const sortedData = useMemo(() => {
    if (!sortKey) return filteredData;

    return [...filteredData].sort((a, b) => {
      const aVal = a[sortKey as keyof T];
      const bVal = b[sortKey as keyof T];

      if (aVal == null && bVal == null) return 0;
      if (aVal == null) return sortOrder === "asc" ? 1 : -1;
      if (bVal == null) return sortOrder === "asc" ? -1 : 1;

      if (typeof aVal === "number" && typeof bVal === "number") {
        return sortOrder === "asc" ? aVal - bVal : bVal - aVal;
      }

      const strA = String(aVal).toLowerCase();
      const strB = String(bVal).toLowerCase();
      return sortOrder === "asc" ? strA.localeCompare(strB) : strB.localeCompare(strA);
    });
  }, [filteredData, sortKey, sortOrder]);

  // Pagination Calculation
  const totalRecords = sortedData.length;
  const totalPages = Math.max(1, Math.ceil(totalRecords / pageSize));
  const safeCurrentPage = Math.min(currentPage, totalPages);

  const paginatedData = useMemo(() => {
    const start = (safeCurrentPage - 1) * pageSize;
    return sortedData.slice(start, start + pageSize);
  }, [sortedData, safeCurrentPage, pageSize]);

  // Excel Export Handler
  const handleExportExcel = () => {
    if (!sortedData.length) return;

    const visibleCols = columns.filter((col) => columnVisibility[String(col.key)] !== false);

    const exportRows = sortedData.map((row) => {
      const formattedRow: Record<string, any> = {};
      visibleCols.forEach((col) => {
        if (col.exportValue) {
          formattedRow[col.header] = col.exportValue(row);
        } else {
          formattedRow[col.header] = row[col.key as keyof T] ?? "";
        }
      });
      return formattedRow;
    });

    const worksheet = XLSX.utils.json_to_sheet(exportRows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Sheet1");
    XLSX.writeFile(workbook, `${exportFileName}_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  // Reset Filters
  const handleResetFilters = () => {
    setGlobalSearch("");
    setColumnFilters({});
    setSortKey(null);
    setSortOrder("asc");
    setCurrentPage(1);
  };

  const visibleColumns = columns.filter((col) => columnVisibility[String(col.key)] !== false);

  return (
    <div className="space-y-3">
      {/* Table Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Search Input & Active Filters */}
        <div className="flex items-center gap-2 flex-1 max-w-md">
          <div className="relative w-full">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder={searchPlaceholder}
              value={globalSearch}
              onChange={(e) => {
                setGlobalSearch(e.target.value);
                setCurrentPage(1);
              }}
              className="pl-9 h-9"
            />
          </div>
          {(globalSearch || Object.keys(columnFilters).length > 0 || sortKey) && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleResetFilters}
              className="h-9 px-2 text-xs text-muted-foreground hover:text-foreground shrink-0"
              title="Reset all filters"
            >
              <RotateCcw className="h-3.5 w-3.5 mr-1" />
              Reset
            </Button>
          )}
        </div>

        {/* Right Tools: Column Visibility & Excel Export */}
        <div className="flex items-center gap-2 justify-end">
          {/* Column Visibility Dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="h-9 gap-1.5 text-xs">
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>Columns</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48 max-h-80 overflow-y-auto">
              <DropdownMenuLabel className="text-xs">Toggle Columns</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {columns.map((col) => {
                const key = String(col.key);
                const isHideable = col.hideable !== false;
                return (
                  <DropdownMenuCheckboxItem
                    key={key}
                    checked={columnVisibility[key] !== false}
                    disabled={!isHideable}
                    onCheckedChange={(checked) => {
                      if (!isHideable) return;
                      setColumnVisibility((prev) => ({ ...prev, [key]: !!checked }));
                    }}
                    className="text-xs capitalize"
                  >
                    {col.header}
                  </DropdownMenuCheckboxItem>
                );
              })}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Excel Export Button */}
          {enableExport && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportExcel}
              disabled={isLoading || sortedData.length === 0}
              className="h-9 gap-1.5 text-xs text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900/50 hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export Excel</span>
            </Button>
          )}
        </div>
      </div>

      {/* Main Table Surface */}
      <div className="rounded-lg border bg-card shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-muted/50">
              <TableRow className="hover:bg-transparent">
                {visibleColumns.map((col) => {
                  const key = String(col.key);
                  const isSortable = col.sortable !== false;
                  const isSorted = sortKey === key;

                  return (
                    <TableHead
                      key={key}
                      className={`text-xs font-semibold whitespace-nowrap ${
                        col.align === "center"
                          ? "text-center"
                          : col.align === "right"
                          ? "text-right"
                          : "text-left"
                      } ${col.className || ""}`}
                    >
                      {isSortable ? (
                        <button
                          type="button"
                          onClick={() => handleSort(key)}
                          className="inline-flex items-center gap-1.5 hover:text-foreground transition-colors group cursor-pointer focus:outline-none"
                        >
                          <span>{col.header}</span>
                          {isSorted ? (
                            sortOrder === "asc" ? (
                              <ArrowUp className="h-3.5 w-3.5 text-primary" />
                            ) : (
                              <ArrowDown className="h-3.5 w-3.5 text-primary" />
                            )
                          ) : (
                            <ArrowUpDown className="h-3 w-3 opacity-30 group-hover:opacity-80" />
                          )}
                        </button>
                      ) : (
                        <span>{col.header}</span>
                      )}
                    </TableHead>
                  );
                })}
                {actionRenderer && <TableHead className="w-16 text-right text-xs">Actions</TableHead>}
              </TableRow>
            </TableHeader>

            <TableBody>
              {isLoading ? (
                // Loading Skeleton Rows
                Array.from({ length: 5 }).map((_, rIdx) => (
                  <TableRow key={rIdx}>
                    {visibleColumns.map((_, cIdx) => (
                      <TableCell key={cIdx} className="py-3">
                        <div className="h-4 bg-muted animate-pulse rounded w-3/4" />
                      </TableCell>
                    ))}
                    {actionRenderer && (
                      <TableCell className="py-3 text-right">
                        <div className="h-4 bg-muted animate-pulse rounded w-8 ml-auto" />
                      </TableCell>
                    )}
                  </TableRow>
                ))
              ) : paginatedData.length === 0 ? (
                // Empty State Row
                <TableRow>
                  <TableCell
                    colSpan={visibleColumns.length + (actionRenderer ? 1 : 0)}
                    className="h-32 text-center text-sm text-muted-foreground"
                  >
                    {emptyText}
                  </TableCell>
                </TableRow>
              ) : (
                // Data Rows
                paginatedData.map((row, rowIdx) => (
                  <TableRow
                    key={row.id || rowIdx}
                    onClick={() => onRowClick?.(row)}
                    className={`transition-colors ${
                      onRowClick ? "cursor-pointer hover:bg-muted/40" : ""
                    }`}
                  >
                    {visibleColumns.map((col) => {
                      const key = String(col.key);
                      const value = row[col.key as keyof T];
                      return (
                        <TableCell
                          key={key}
                          className={`text-xs py-3 ${
                            col.align === "center"
                              ? "text-center"
                              : col.align === "right"
                              ? "text-right"
                              : "text-left"
                          } ${col.className || ""}`}
                        >
                          {col.render ? col.render(row) : (value ?? "—")}
                        </TableCell>
                      );
                    })}
                    {actionRenderer && (
                      <TableCell className="text-right py-2 whitespace-nowrap">
                        {actionRenderer(row)}
                      </TableCell>
                    )}
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* Dynamic Pagination Footer */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-2.5 border-t bg-muted/20 text-xs text-muted-foreground">
          {/* Record Count */}
          <div className="text-xs">
            Showing{" "}
            <span className="font-medium text-foreground">
              {totalRecords === 0 ? 0 : (safeCurrentPage - 1) * pageSize + 1}
            </span>{" "}
            to{" "}
            <span className="font-medium text-foreground">
              {Math.min(safeCurrentPage * pageSize, totalRecords)}
            </span>{" "}
            of <span className="font-medium text-foreground">{totalRecords}</span> entries
          </div>

          {/* Page Size & Page Navigation */}
          <div className="flex items-center gap-4">
            {/* Dynamic Page Size Selector */}
            <div className="flex items-center gap-2">
              <span>Rows per page:</span>
              <Select
                value={String(pageSize)}
                onValueChange={(val) => {
                  setPageSize(Number(val));
                  setCurrentPage(1);
                }}
              >
                <SelectTrigger className="h-8 w-16 text-xs">
                  <SelectValue placeholder={String(pageSize)} />
                </SelectTrigger>
                <SelectContent align="end">
                  {pageSizeOptions.map((opt) => (
                    <SelectItem key={opt} value={String(opt)} className="text-xs">
                      {opt}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Page Navigation Buttons */}
            <div className="flex items-center gap-1">
              <span className="mr-2">
                Page <span className="font-medium text-foreground">{safeCurrentPage}</span> of{" "}
                <span className="font-medium text-foreground">{totalPages}</span>
              </span>
              <Button
                variant="outline"
                size="icon"
                onClick={() => setCurrentPage(1)}
                disabled={safeCurrentPage <= 1}
                className="h-8 w-8"
                title="First Page"
              >
                <ChevronsLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={safeCurrentPage <= 1}
                className="h-8 w-8"
                title="Previous Page"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={safeCurrentPage >= totalPages}
                className="h-8 w-8"
                title="Next Page"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                onClick={() => setCurrentPage(totalPages)}
                disabled={safeCurrentPage >= totalPages}
                className="h-8 w-8"
                title="Last Page"
              >
                <ChevronsRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
