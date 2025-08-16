// src/components/reports/ConfigurationShelves.tsx
import React from 'react';
import { useDroppable } from '@dnd-kit/core';
import { Box, Paper, Typography, Chip, Stack } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';

// Define the shape of a field that has been dropped onto a shelf
export interface DroppedField {
    id: string;
    name: string;
    source: string;
}

interface ShelfProps {
    id: string;
    title: string;
    fields: DroppedField[];
    onRemoveField: (shelfId: string, fieldId: string) => void;
}

// A reusable component for a single "shelf" (e.g., Rows, Values)
const Shelf: React.FC<ShelfProps> = ({ id, title, fields, onRemoveField }) => {
    const { setNodeRef, isOver } = useDroppable({ id });

    return (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Typography
                variant="subtitle2"
                fontWeight="bold"
                color="text.secondary"
                sx={{ width: '80px', textAlign: 'right' }}
            >
                {title}
            </Typography>
            <Paper
                ref={setNodeRef}
                variant="outlined"
                sx={{
                    flexGrow: 1,
                    p: 1,
                    minHeight: '48px',
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: 1,
                    transition: 'background-color 0.2s ease-in-out',
                    backgroundColor: isOver ? 'primary.light' : 'background.default',
                }}
            >
                {fields.map(field => (
                    <Chip
                        key={field.id}
                        label={field.name}
                        onDelete={() => onRemoveField(id, field.id)}
                        deleteIcon={<CloseIcon />}
                    />
                ))}
            </Paper>
        </Box>
    );
};

interface ConfigurationShelvesProps {
    rowFields: DroppedField[];
    valueFields: DroppedField[];
    filterFields: DroppedField[];
    onRemoveField: (shelfId: string, fieldId: string) => void;
}

// The main component that holds all the shelves
export const ConfigurationShelves: React.FC<ConfigurationShelvesProps> = (props) => {
    const { rowFields, valueFields, filterFields, onRemoveField } = props;

    return (
        <Stack spacing={2}>
            <Shelf id="rows" title="Rows" fields={rowFields} onRemoveField={onRemoveField} />
            <Shelf id="values" title="Values" fields={valueFields} onRemoveField={onRemoveField} />
            <Shelf id="filters" title="Filters" fields={filterFields} onRemoveField={onRemoveField} />
        </Stack>
    );
};

export default ConfigurationShelves;