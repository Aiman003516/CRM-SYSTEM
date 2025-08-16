// src/components/ResourceDataTable.tsx
import React, { useState, useMemo } from 'react';
import {
    Box, Paper, TableContainer, Table, TableHead, TableRow, TableCell, TableBody,
    CircularProgress, Typography, IconButton, Tooltip, TextField, InputAdornment, Button, Divider, Stack, Menu, MenuItem
} from '@mui/material';
import {
    CheckBox as CheckBoxIcon, CheckBoxOutlineBlank as CheckBoxOutlineBlankIcon,
    IndeterminateCheckBox as IndeterminateCheckBoxIcon, Delete as DeleteIcon,
    FileDownload as FileDownloadIcon, FilterList as FilterListIcon, ViewColumn as ViewColumnIcon,
    DensityMedium as DensityMediumIcon, Search as SearchIcon, Add as AddIcon
} from '@mui/icons-material';

import { ColumnManagerMenu } from './ColumnManagerMenu';
import { FilterPopover } from './FilterPopover';
import { DensityMenu,type TableDensity } from './DensityMenu';
import type { FieldOption, FilterRule } from '../../types';

export interface ColumnDefinition<T> {
  key: string;
  label: string;
  render?: (item: T) => React.ReactNode;
}

interface ResourceDataTableProps<T extends { id: string }> {
    resourceName: string;
    resourceSubtitle?: string;
    allColumns: ColumnDefinition<T>[];
    visibleColumnKeys: string[];
    onVisibleColumnKeysChange: (keys: string[]) => void;
    onSaveColumnPreferences: () => void;
    data: T[] | undefined;
    isLoading: boolean;
    error: Error | null;
    selectedIds: string[];
    onSelectionChange: (ids: string[]) => void;
    onRowClick?: (item: T) => void;
    onRowDoubleClick?: (item: T) => void;
    onAdd: () => void;
    onDelete: () => void;
    onExport: (format: 'csv' | 'pdf' | 'excel') => void;
    canWrite?: boolean;
    filterFieldOptions: FieldOption[];
    onApplyFilters: (filters: FilterRule[]) => void;
    tableDensity: TableDensity;
    onDensityChange: (density: TableDensity) => void;
    searchTerm: string;
    onSearchTermChange: (term: string) => void;
    customToolbarActions?: React.ReactNode;
    // --- ADDED: New props to control button visibility ---
    showColumnManager?: boolean;
    showFilter?: boolean;
    showDensity?: boolean;
    showExport?: boolean;
}

export const ResourceDataTable = <T extends { id: string }>({
    resourceName, resourceSubtitle, allColumns, visibleColumnKeys, onVisibleColumnKeysChange, onSaveColumnPreferences, 
    data, isLoading, error, selectedIds, onSelectionChange, onRowClick, onRowDoubleClick, 
    onAdd, onDelete, onExport, canWrite = true, filterFieldOptions, onApplyFilters, tableDensity, onDensityChange, 
    searchTerm, onSearchTermChange, customToolbarActions,
    // --- ADDED: Destructure new props with default values ---
    showColumnManager = true,
    showFilter = true,
    showDensity = true,
    showExport = true
}: ResourceDataTableProps<T>) => {

    const [columnsAnchorEl, setColumnsAnchorEl] = useState<null | HTMLElement>(null);
    const [filterAnchorEl, setFilterAnchorEl] = useState<null | HTMLElement>(null);
    const [densityAnchorEl, setDensityAnchorEl] = useState<null | HTMLElement>(null);
    const [exportAnchorEl, setExportAnchorEl] = useState<null | HTMLElement>(null);

    const rowCount = data?.length || 0;
    const numSelected = selectedIds.length;
    
    const handleSelectAllClick = () => {
        if (numSelected === rowCount && rowCount > 0) {
            onSelectionChange([]);
        } else if (data) {
            const newSelectedIds = data.map((n) => n.id);
            onSelectionChange(newSelectedIds);
        }
    };

    const handleCheckboxClick = (event: React.MouseEvent, id: string) => {
        event.stopPropagation();
        const selectedIndex = selectedIds.indexOf(id);
        let newSelectedIds: string[] = [];

        if (selectedIndex === -1) {
            newSelectedIds = newSelectedIds.concat(selectedIds, id);
        } else if (selectedIndex === 0) {
            newSelectedIds = newSelectedIds.concat(selectedIds.slice(1));
        } else if (selectedIndex === selectedIds.length - 1) {
            newSelectedIds = newSelectedIds.concat(selectedIds.slice(0, -1));
        } else if (selectedIndex > 0) {
            newSelectedIds = newSelectedIds.concat(
                selectedIds.slice(0, selectedIndex),
                selectedIds.slice(selectedIndex + 1),
            );
        }
        onSelectionChange(newSelectedIds);
    };
    
    const isSelected = (id: string) => selectedIds.indexOf(id) !== -1;

    const visibleColumns = useMemo(() => 
        allColumns.filter(col => visibleColumnKeys.includes(col.key)),
        [allColumns, visibleColumnKeys]
    );

    const SelectAllIcon = () => {
        if (numSelected === rowCount && rowCount > 0) return <CheckBoxIcon color="primary" />;
        if (numSelected > 0 && numSelected < rowCount) return <IndeterminateCheckBoxIcon color="primary" />;
        return <CheckBoxOutlineBlankIcon />;
    };

    const tableCellPadding = useMemo(() => {
        if (tableDensity === 'comfortable') return '16px';
        if (tableDensity === 'standard') return '10px';
        return '6px 16px';
    }, [tableDensity]);

    const handleExportClick = (format: 'csv' | 'pdf' | 'excel') => {
        onExport(format);
        setExportAnchorEl(null);
    };

    return (
        <Paper 
            variant="outlined" 
            sx={{ 
                height: '100%', 
                display: 'flex', 
                flexDirection: 'column' 
            }}
        >
            <Box sx={{ p: 2 }}>
                <Box>
                    <Typography variant="h5" fontWeight="bold">{resourceName}</Typography>
                    <Typography variant="body2" color="text.secondary">{resourceSubtitle}</Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 1 }}>
                    <Stack direction="row" flexWrap="wrap">
                        {/* --- UPDATED: Conditionally render buttons --- */}
                        {showColumnManager && <Button size="small" startIcon={<ViewColumnIcon />} onClick={(e) => setColumnsAnchorEl(e.currentTarget)}>الأعمدة</Button>}
                        {showFilter && <Button size="small" startIcon={<FilterListIcon />} onClick={(e) => setFilterAnchorEl(e.currentTarget)}>الفلاتر</Button>}
                        {showDensity && <Button size="small" startIcon={<DensityMediumIcon />} onClick={(e) => setDensityAnchorEl(e.currentTarget)}>الكثافة</Button>}
                        {showExport && <Button size="small" startIcon={<FileDownloadIcon />} onClick={(e) => setExportAnchorEl(e.currentTarget)}>تصدير</Button>}
                        
                        {numSelected > 0 && (
                            <Tooltip title="Delete Selected">
                                <Button
                                    size="small"
                                    color="error"
                                    startIcon={<DeleteIcon />}
                                    onClick={onDelete}
                                    disabled={!canWrite}
                                >
                                    حذف ({numSelected})
                                </Button>
                            </Tooltip>
                        )}
                    </Stack>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <TextField
                            variant="outlined"
                            size="small"
                            placeholder="بحث..."
                            value={searchTerm}
                            onChange={(e) => onSearchTermChange(e.target.value)}
                            InputProps={{ startAdornment: (<InputAdornment position="start"><SearchIcon /></InputAdornment>), }}
                            sx={{ width: '250px', '& .MuiInputBase-input': { padding: '6px 12px' } }}
                        />
                        {customToolbarActions ? (
                            customToolbarActions
                        ) : (
                            <Button
                                variant="contained"
                                size="small"
                                startIcon={<AddIcon sx={{ ml: 1 }} />}
                                onClick={onAdd}
                                disabled={!canWrite}
                            >
                                إضافة
                            </Button>
                        )}
                    </Box>
                </Box>
            </Box>

            <ColumnManagerMenu 
                anchorEl={columnsAnchorEl} 
                onClose={() => setColumnsAnchorEl(null)} 
                allColumns={allColumns} 
                visibleColumns={visibleColumnKeys} 
                onVisibleColumnsChange={onVisibleColumnKeysChange} 
                onReset={() => {
                    const defaultKeys = allColumns.slice(0, 4).map(c => c.key);
                    onVisibleColumnKeysChange(defaultKeys);
                }}
                onSave={onSaveColumnPreferences}
            />
            <FilterPopover 
                anchorEl={filterAnchorEl} 
                onClose={() => setFilterAnchorEl(null)} 
                fieldOptions={filterFieldOptions} 
                onApplyFilters={onApplyFilters} 
            />
            <DensityMenu 
                anchorEl={densityAnchorEl} 
                onClose={() => setDensityAnchorEl(null)} 
                onDensityChange={onDensityChange} 
            />
            <Menu
                anchorEl={exportAnchorEl}
                open={Boolean(exportAnchorEl)}
                onClose={() => setExportAnchorEl(null)}
            >
                <MenuItem onClick={() => handleExportClick('csv')}>تصدير كـ CSV</MenuItem>
                <MenuItem onClick={() => handleExportClick('excel')} disabled>تصدير كـ Excel</MenuItem>
                <MenuItem onClick={() => handleExportClick('pdf')} disabled>تصدير كـ PDF</MenuItem>
            </Menu>
            
            <Divider />
            <TableContainer sx={{ flexGrow: 1, overflow: 'auto' }}>
                <Table stickyHeader size={tableDensity === 'compact' ? 'small' : 'medium'}>
                    <TableHead sx={{ bgcolor: 'primary.main', '& .MuiTableCell-root': { color: 'charcoal' } }}>
                        <TableRow>
                            <TableCell padding="checkbox">
                                <IconButton onClick={handleSelectAllClick} sx={{ color: 'white' }}>
                                    <SelectAllIcon />
                                </IconButton>
                            </TableCell>
                            {visibleColumns.map((col) => <TableCell key={col.key} align="right" sx={{ p: tableCellPadding, whiteSpace: 'nowrap' }}>{col.label}</TableCell>)}
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {isLoading ? (
                            <TableRow><TableCell colSpan={visibleColumns.length + 1} align="center" sx={{ p: 8, border: 0 }}><CircularProgress /></TableCell></TableRow>
                        ) : error ? (
                             <TableRow><TableCell colSpan={visibleColumns.length + 1} align="center" sx={{ p: 8, border: 0 }}><Typography color="error">Error: {error.message}</Typography></TableCell></TableRow>
                        ) : data && data.length > 0 ? (
                            data.map((item) => {
                                const isItemSelected = isSelected(item.id);
                                return (
                                    <TableRow 
                                        key={item.id} hover selected={isItemSelected} 
                                        onClick={() => onRowClick?.(item)}
                                        onDoubleClick={() => onRowDoubleClick?.(item)}
                                        sx={{ cursor: 'pointer' }} role="checkbox"
                                        aria-checked={isItemSelected} tabIndex={-1}
                                    >
                                        <TableCell padding="checkbox">
                                            <IconButton onClick={(event) => handleCheckboxClick(event, item.id)}>
                                                {isItemSelected ? <CheckBoxIcon color="primary" /> : <CheckBoxOutlineBlankIcon />}
                                            </IconButton>
                                        </TableCell>
                                        {visibleColumns.map((col) => (
                                            <TableCell key={col.key} align="right" sx={{ p: tableCellPadding, whiteSpace: 'nowrap' }}>
                                                {col.render ? col.render(item) : String((item as any)[col.key] ?? '')}
                                            </TableCell>
                                        ))}
                                    </TableRow>
                                );
                            })
                        ) : (
                             <TableRow><TableCell colSpan={visibleColumns.length + 1} align="center" sx={{ p: 8, border: 0 }}><Typography color="text.secondary">No data found.</Typography></TableCell></TableRow>
                        )}
                    </TableBody>
                </Table>
            </TableContainer>
        </Paper>
    );
};