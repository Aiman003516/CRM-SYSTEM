// src/components/FilterPopover.tsx
import React, { useState } from 'react';
import { Box, Popover, Typography, Button, Stack, Select, MenuItem, TextField, IconButton, Divider } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import type { FilterRule, FilterOperator, FieldOption } from '../../types';

interface FilterPopoverProps {
    anchorEl: null | HTMLElement;
    onClose: () => void;
    fieldOptions: FieldOption[];
    onApplyFilters: (filters: FilterRule[]) => void;
}

export const FilterPopover: React.FC<FilterPopoverProps> = ({ anchorEl, onClose, fieldOptions, onApplyFilters }) => {
    const [filters, setFilters] = useState<FilterRule[]>([{ id: Date.now(), field: '', operator: '==', value: '' }]);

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
        <Popover
            anchorEl={anchorEl}
            open={Boolean(anchorEl)}
            onClose={onClose}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
            transformOrigin={{ vertical: 'top', horizontal: 'left' }}
        >
            <Box sx={{ width: 500, p: 2 }}>
                <Typography variant="subtitle1" fontWeight="bold">فلترة حسب</Typography>
                <Divider sx={{ my: 1 }} />
                <Stack spacing={2} sx={{ mt: 2, maxHeight: 300, overflow: 'auto', p: 0.5 }}>
                    {filters.map(filter => (
                        <Stack direction="row" spacing={1} key={filter.id} alignItems="center">
                            <Select value={filter.field} onChange={(e) => handleFilterChange(filter.id, 'field', e.target.value)} size="small" sx={{ flex: 2 }} displayEmpty>
                                <MenuItem value="" disabled><em>اختر حقل</em></MenuItem>
                                {fieldOptions.map(opt => <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>)}
                            </Select>
                            <Select value={filter.operator} onChange={(e) => handleFilterChange(filter.id, 'operator', e.target.value as FilterOperator)} size="small" sx={{ flex: 1.5 }}>
                                <MenuItem value="==">يساوي</MenuItem>
                                <MenuItem value="!=">لا يساوي</MenuItem>
                                <MenuItem value=">">أكبر من</MenuItem>
                                <MenuItem value="<">أصغر من</MenuItem>
                            </Select>
                            <TextField placeholder="القيمة" value={filter.value} onChange={(e) => handleFilterChange(filter.id, 'value', e.target.value)} size="small" sx={{ flex: 2 }} />
                            <IconButton onClick={() => handleRemoveFilter(filter.id)}><DeleteIcon /></IconButton>
                        </Stack>
                    ))}
                    <Button onClick={handleAddFilter} startIcon={<AddIcon />} size="small" sx={{ alignSelf: 'flex-start' }}>
                        إضافة شرط
                    </Button>
                </Stack>
                <Divider sx={{ my: 1 }} />
                <Button fullWidth variant="contained" onClick={handleApply} sx={{ mt: 1 }}>
                    تطبيق الفلاتر
                </Button>
            </Box>
        </Popover>
    );
};