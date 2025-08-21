// src/components/reports/ReportEditorPage.tsx
import React, { useState } from 'react';
import { AgGridReact } from '@ag-grid-community/react';
import { ModuleRegistry, type ColDef } from '@ag-grid-community/core'; // <-- 1. Import the ColDef type
import { ClientSideRowModelModule } from '@ag-grid-community/client-side-row-model';

import '@ag-grid-community/styles/ag-grid.css';
import '@ag-grid-community/styles/ag-theme-alpine.css';

import { Box, Typography, Button } from '@mui/material';
import { useParams, useNavigate } from 'react-router-dom';

// Register the AG Grid module
ModuleRegistry.registerModules([ClientSideRowModelModule]);

// 2. Define an interface for the shape of your row data
interface IRow {
    make: string;
    model: string;
    price: number;
}

const ReportEditorPage: React.FC = () => {
    const { reportId } = useParams<{ reportId: string }>();
    const navigate = useNavigate();

    // 3. Apply the ColDef type to your column definitions state
    const [columnDefs] = useState<ColDef<IRow>[]>([
        { field: 'make', editable: true },
        { field: 'model', editable: true },
        { field: 'price', editable: true }
    ]);

    // Apply the IRow type to your row data state
    const [rowData] = useState<IRow[]>([
        { make: 'Toyota', model: 'Celica', price: 35000 },
        { make: 'Ford', model: 'Mondeo', price: 32000 },
        { make: 'Porsche', model: 'Boxster', price: 72000 }
    ]);

    const reportTitle = reportId === 'new' ? 'New Report' : `Editing Report ${reportId}`;

    return (
        <Box sx={{ p: 3, height: '100%', display: 'flex', flexDirection: 'column' }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="h5" fontWeight="bold">
                    {reportTitle}
                </Typography>
                <Box>
                    <Button variant="outlined" onClick={() => navigate('/dashboard/reports')} sx={{ mr: 1 }}>
                        Back to Reports
                    </Button>
                    <Button variant="contained">
                        Save Report
                    </Button>
                </Box>
            </Box>

            <Box className="ag-theme-alpine" sx={{ height: '100%', width: '100%' }}>
                <AgGridReact
                    rowData={rowData}
                    columnDefs={columnDefs}
                    defaultColDef={{ flex: 1, minWidth: 100 }}
                />
            </Box>
        </Box>
    );
};

export default ReportEditorPage;