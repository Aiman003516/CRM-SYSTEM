// src/components/FilterPanel.tsx
import React, { useState } from 'react';
import { Box, Drawer, Typography, Button, Stack, Select, MenuItem, TextField, IconButton, Divider } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import type { FilterRule, FilterOperator, FieldOption } from '../../types';

interface FilterPanelProps {
    open: boolean;
    onClose: () => void;
    fieldOptions: FieldOption[];
    onApplyFilters: (filters: FilterRule[]) => void;
}

export const FilterPanel: React.FC<FilterPanelProps> = ({ open, onClose, fieldOptions, onApplyFilters }) => {
    const [filters, setFilters] = useState<FilterRule[]>([]);

    const handleAddFilter = () => {
        setFilters([...filters, { id: Date.now(), field: '', operator: '==', value: '' }]);
    };

    const handleRemoveFilter = (id: number) => {
        setFilters(filters.filter(f => f.id !== id));
    };

    const handleFilterChange = (id: number, part: keyof Omit<FilterRule, 'id'>, value: string) => {
        setFilters(filters.map(f => f.id === id ? { ...f, [part]: value } : f));
    };
    
    const handleApply = () => {
        onApplyFilters(filters.filter(f => f.field && f.value));
        onClose();
    };

    return (
        <Drawer anchor="left" open={open} onClose={onClose}>
            <Box sx={{ width: 400, p: 2 }} role="presentation">
                <Typography variant="h6" sx={{ mb: 2 }}>
                    Advanced Filters
                </Typography>
                <Divider />
                <Stack spacing={2} sx={{ mt: 2 }}>
                    {filters.map(filter => (
                        <Stack direction="row" spacing={1} key={filter.id} alignItems="center">
                            <Select value={filter.field} onChange={(e) => handleFilterChange(filter.id, 'field', e.target.value)} size="small" sx={{ flex: 1 }}>
                                {fieldOptions.map(opt => <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>)}
                            </Select>
                            <Select value={filter.operator} onChange={(e) => handleFilterChange(filter.id, 'operator', e.target.value as FilterOperator)} size="small">
                                <MenuItem value="==">Equals</MenuItem>
                                <MenuItem value="!=">Not Equals</MenuItem>
                                <MenuItem value=">">Greater Than</MenuItem>
                                <MenuItem value="<">Less Than</MenuItem>
                            </Select>
                            <TextField value={filter.value} onChange={(e) => handleFilterChange(filter.id, 'value', e.target.value)} size="small" sx={{ flex: 1 }} />
                            <IconButton onClick={() => handleRemoveFilter(filter.id)}><DeleteIcon /></IconButton>
                        </Stack>
                    ))}
                    <Button onClick={handleAddFilter} startIcon={<AddIcon />} sx={{ alignSelf: 'flex-start' }}>
                        Add Rule
                    </Button>
                </Stack>
                <Box sx={{ position: 'absolute', bottom: 0, left: 0, right: 0, p: 2, bgcolor: 'background.paper', borderTop: 1, borderColor: 'divider' }}>
                    <Button fullWidth variant="contained" onClick={handleApply}>
                        Apply Filters
                    </Button>
                </Box>
            </Box>
        </Drawer>
    );
};



// هذا انا ارجع اوسعه واخليه  افضل من كذا