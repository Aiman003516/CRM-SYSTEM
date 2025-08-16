// src/components/reports/PreviewCanvas.tsx
import React, { useState, useEffect } from 'react';
import type { DroppedField } from './ConfigurationShelves';
import { useAuth } from '../../context/AuthContext';
import { buildDefinitionFromShelves } from '../../utils/queryBuilder';
import {
    Box,
    Typography,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Paper,
    CircularProgress,
    Alert
} from '@mui/material';

interface PreviewCanvasProps {
    rowFields: DroppedField[];
    valueFields: DroppedField[];
    filterFields: DroppedField[];
}

export const PreviewCanvas: React.FC<PreviewCanvasProps> = ({ rowFields, valueFields, filterFields }) => {
    const { user } = useAuth();
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [previewData, setPreviewData] = useState<any[]>([]);

    useEffect(() => {
        const fetchData = async () => {
            // Use our utility to build the query definition from the shelves
            const executableDefinition = buildDefinitionFromShelves(rowFields, valueFields);

            // If there are no fields, don't fetch data
            if (!executableDefinition) {
                setPreviewData([]);
                return;
            }

            if (!user) {
                setError("Authentication is required.");
                return;
            }

            setIsLoading(true);
            setError(null);

            try {
                const token = await user.getIdToken();
                const reportFunctionUrl = 'https://us-central1-crm-c-647ef.cloudfunctions.net/generateCustomReport';
                
                const response = await fetch(reportFunctionUrl, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`
                    },
                    body: JSON.stringify({ data: executableDefinition })
                });

                if (!response.ok) {
                    const errorData = await response.json();
                    throw new Error(errorData.error.message || 'Failed to generate report.');
                }

                const result = await response.json();
                setPreviewData(result.data.data || []);

            } catch (err: any) {
                setError(err.message || "Failed to fetch preview data.");
                setPreviewData([]);
            } finally {
                setIsLoading(false);
            }
        };

        fetchData();
    }, [rowFields, valueFields, filterFields, user]);

    const renderContent = () => {
        if (isLoading) {
            return <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}><CircularProgress /></Box>;
        }
        if (error) {
            return <Alert severity="error">{error}</Alert>;
        }
        if (previewData.length === 0) {
            return <Typography color="text.secondary">Drop fields onto the shelves above to build your report.</Typography>;
        }
        
        const headers = Object.keys(previewData[0]);
        return (
            <TableContainer component={Paper} variant="outlined">
                <Table size="small">
                    <TableHead>
                        <TableRow>
                            {headers.map(header => <TableCell key={header} sx={{fontWeight: 'bold'}}>{header}</TableCell>)}
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {previewData.map((row, index) => (
                            <TableRow key={index}>
                                {headers.map(header => <TableCell key={header}>{row[header]}</TableCell>)}
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </TableContainer>
        );
    };

    return (
        <Box sx={{height: '100%'}}>
            {renderContent()}
        </Box>
    );
};

export default PreviewCanvas;