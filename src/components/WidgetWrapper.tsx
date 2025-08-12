// src/components/WidgetWrapper.tsx
import React, { type ReactNode } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

// MUI Imports
import { Paper, Box, IconButton, Tooltip } from '@mui/material';
import DragIndicatorIcon from '@mui/icons-material/DragIndicator';
import DeleteForeverIcon from '@mui/icons-material/DeleteForever';

interface WidgetWrapperProps {
    id: string;
    children: ReactNode;
    isEditMode: boolean;
    onRemoveWidget: (id: string) => void;
}

export const WidgetWrapper: React.FC<WidgetWrapperProps> = ({ id, isEditMode, children, onRemoveWidget }) => {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({ id });

    // --- FIX IS HERE --- Explicitly type the style object
    const style: React.CSSProperties = {
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.5 : 1,
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
    };

    return (
        <Paper
            ref={setNodeRef}
            style={style}
            variant="outlined"
            sx={{
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                // Add a visual cue when in edit mode
                border: isEditMode ? '1px dashed' : '1px solid',
                borderColor: isEditMode ? 'primary.main' : 'divider',
            }}
        >
            {/* Header for edit controls, only visible in edit mode */}
            {isEditMode && (
                <Box
                    sx={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        bgcolor: 'grey.100',
                        py: 0.25,
                        px: 1,
                    }}
                >
                    <Tooltip title="Drag to move">
                        <Box
                            {...attributes}
                            {...listeners}
                            sx={{ cursor: 'grab', display: 'flex', alignItems: 'center' }}
                        >
                            <DragIndicatorIcon fontSize="small" color="disabled" />
                        </Box>
                    </Tooltip>
                    <Tooltip title="Remove Widget">
                        <IconButton
                            size="small"
                            onClick={() => onRemoveWidget(id)}
                        >
                            <DeleteForeverIcon fontSize="small" color="error" />
                        </IconButton>
                    </Tooltip>
                </Box>
            )}

            {/* The actual widget content */}
            <Box sx={{ flexGrow: 1, p: 2, overflow: 'auto' }}>
                {children}
            </Box>
        </Paper>
    );
};