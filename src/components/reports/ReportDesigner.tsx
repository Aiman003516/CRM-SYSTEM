// src/components/reports/ReportDesigner.tsx
import React, { useState } from 'react';
import { HotTable } from '@handsontable/react';
import { registerAllModules } from 'handsontable/registry';
import 'handsontable/dist/handsontable.full.min.css';
import { HyperFormula } from 'hyperformula';

// Import the new modal component
import { DataImporterModal } from './DataImporterModal';

// MUI Imports
import { Box, Paper, Typography, AppBar, Toolbar, IconButton, Button } from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { useNavigate } from 'react-router-dom';
import InputIcon from '@mui/icons-material/Input';

// Register Handsontable's modules
registerAllModules();

export const ReportDesigner: React.FC = () => {
    const navigate = useNavigate();

    // Sample data to show initially
    const sampleData = [
        ['', 'Ford', 'Volvo', 'Toyota', 'Honda'],
        ['2021', 10, 11, 12, 13],
        ['2022', 20, 11, 14, 13],
        ['2023', 30, 15, 12, 13]
    ];
    
    // State for the spreadsheet data and column headers
    const [sheetData, setSheetData] = useState<any[][]>(sampleData);
    const [colHeaders, setColHeaders] = useState<string[] | boolean>(true);
    
    // State to control the import modal
    const [isModalOpen, setIsModalOpen] = useState(false);
    
    // This function receives the data from the modal
    const handleDataImported = (data: any[][], headers: string[]) => {
        setColHeaders(headers); // Set the column headers
        setSheetData(data.slice(1)); // Set the row data (excluding headers)
        setIsModalOpen(false);
    };

    return (
        <Box sx={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
            <AppBar position="static" color="default" elevation={1}>
                <Toolbar variant="dense">
                    <IconButton edge="start" color="inherit" onClick={() => navigate('/dashboard/reports')} sx={{ mr: 2 }}>
                        <ArrowBackIcon />
                    </IconButton>
                    <Typography variant="h6" sx={{ flexGrow: 1 }}>
                        Report Designer
                    </Typography>
                    <Button
                        variant="contained"
                        startIcon={<InputIcon />}
                        onClick={() => setIsModalOpen(true)}
                    >
                        Import Data
                    </Button>
                </Toolbar>
            </AppBar>
            
            <Box sx={{ flexGrow: 1, p: 2 }}>
                <Paper variant="outlined" sx={{ height: '100%' }}>
                    <HotTable
                        data={sheetData}
                        rowHeaders={true}
                        colHeaders={colHeaders}
                        height="100%"
                        width="100%"
                        licenseKey="non-commercial-and-evaluation"
                        contextMenu={true}
                        formulas={{
                            engine: HyperFormula
                        }}
                    />
                </Paper>
            </Box>
            
            <DataImporterModal
                open={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onDataImported={handleDataImported}
            />
        </Box>
    );
};

export default ReportDesigner;