// src/components/DensityMenu.tsx
import React from 'react';
import { Menu, MenuItem } from '@mui/material';

export type TableDensity = 'compact' | 'standard' | 'comfortable';

interface DensityMenuProps {
    anchorEl: null | HTMLElement;
    onClose: () => void;
    onDensityChange: (density: TableDensity) => void;
}

export const DensityMenu: React.FC<DensityMenuProps> = ({ anchorEl, onClose, onDensityChange }) => {
    return (
        <Menu
            anchorEl={anchorEl}
            open={Boolean(anchorEl)}
            onClose={onClose}
        >
            <MenuItem onClick={() => { onDensityChange('compact'); onClose(); }}>مضغوط</MenuItem>
            <MenuItem onClick={() => { onDensityChange('standard'); onClose(); }}>قياسي</MenuItem>
            <MenuItem onClick={() => { onDensityChange('comfortable'); onClose(); }}>مريح</MenuItem>
        </Menu>
    );
};