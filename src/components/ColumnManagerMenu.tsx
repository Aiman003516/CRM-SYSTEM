// src/components/ColumnManagerMenu.tsx
import React, { useState, useMemo } from 'react';
import {
    Popover,
    Box,
    Typography,
    TextField,
    List,
    ListItem,
    ListItemIcon,
    ListItemText,
    Switch,
    Divider,
    Button,
    Stack
} from '@mui/material';

interface ColumnManagerMenuProps {
    anchorEl: null | HTMLElement;
    onClose: () => void;
    allColumns: { key: string; label: string }[];
    visibleColumns: string[];
    onVisibleColumnsChange: (keys: string[]) => void;
    onReset: () => void;
    onSave: () => void;
}

export const ColumnManagerMenu: React.FC<ColumnManagerMenuProps> = ({
    anchorEl,
    onClose,
    allColumns,
    visibleColumns,
    onVisibleColumnsChange,
    onReset,
    onSave,
}) => {
    const [searchTerm, setSearchTerm] = useState('');

    const filteredColumns = useMemo(() => {
        if (!searchTerm) return allColumns;
        return allColumns.filter(col => col.label.toLowerCase().includes(searchTerm.toLowerCase()));
    }, [allColumns, searchTerm]);

    const handleToggle = (key: string) => {
        const newKeys = [...visibleColumns];
        const index = newKeys.indexOf(key);
        if (index === -1) {
            newKeys.push(key);
        } else {
            newKeys.splice(index, 1);
        }
        onVisibleColumnsChange(newKeys);
    };

    const handleShowAll = () => {
        onVisibleColumnsChange(allColumns.map(c => c.key));
    };

    const handleHideAll = () => {
        onVisibleColumnsChange([]);
    };

    return (
        <Popover
            anchorEl={anchorEl}
            open={Boolean(anchorEl)}
            onClose={onClose}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
            transformOrigin={{ vertical: 'top', horizontal: 'left' }}
        >
            <Box sx={{ p: 2, width: 280 }}>
                <Typography variant="subtitle1" fontWeight="bold">إدارة الأعمدة</Typography>
                <TextField
                    fullWidth
                    variant="standard"
                    placeholder="ابحث عن عمود..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    sx={{ my: 1 }}
                />
                <List dense sx={{ maxHeight: 250, overflow: 'auto' }}>
                    {filteredColumns.map(col => (
                        <ListItem key={col.key} dense disablePadding>
                            <ListItemIcon>
                                <Switch
                                    edge="start"
                                    checked={visibleColumns.includes(col.key)}
                                    onChange={() => handleToggle(col.key)}
                                    size="small"
                                />
                            </ListItemIcon>
                            <ListItemText primary={col.label} />
                        </ListItem>
                    ))}
                </List>
                <Divider sx={{ my: 1 }} />
                <Stack direction="row" justifyContent="space-between">
                    <Button size="small" onClick={handleHideAll}>إخفاء الكل</Button>
                    <Button size="small" onClick={handleShowAll}>إظهار الكل</Button>
                </Stack>
                <Divider sx={{ my: 1 }} />
                <Stack direction="row" justifyContent="space-between">
                    <Button size="small" onClick={onReset}>إعادة تعيين</Button>
                    <Button size="small" variant="contained" onClick={() => { onSave(); onClose(); }}>حفظ التغييرات</Button>
                </Stack>
            </Box>
        </Popover>
    );
};