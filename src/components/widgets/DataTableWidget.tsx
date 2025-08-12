// src/components/widgets/DataTableWidget.tsx
import React, { useState, useEffect } from 'react';
import { useReportState, type ReportRow } from '../../context/ReportStateContext';
import { useAuth } from '../../context/AuthContext';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { Box, Button, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TablePagination, TableSortLabel, Typography, CircularProgress, Stack } from '@mui/material';

function stableSort<T>(array: readonly T[], comparator: (a: T, b: T) => number) {
    const stabilizedThis = array.map((el, index) => [el, index] as [T, number]);
    stabilizedThis.sort((a, b) => {
        const order = comparator(a[0], b[0]);
        if (order !== 0) return order;
        return a[1] - b[1];
    });
    return stabilizedThis.map((el) => el[0]);
}
function getComparator<Key extends keyof any>(order: 'asc' | 'desc', orderBy: Key): (a: { [key in Key]: any }, b: { [key in Key]: any }) => number {
    return order === 'desc'
        ? (a, b) => {
            const bValue = b[orderBy] ?? ''; const aValue = a[orderBy] ?? '';
            if (bValue < aValue) return -1; if (bValue > aValue) return 1; return 0;
        } : (a, b) => {
            const bValue = b[orderBy] ?? ''; const aValue = a[orderBy] ?? '';
            if (aValue < bValue) return -1; if (aValue > bValue) return 1; return 0;
        };
}

export const DataTableWidget: React.FC = () => {
    const { reportData, filteredData, drillDownFilter, setDrillDownFilter } = useReportState();
    const { user } = useAuth();
    
    const [order, setOrder] = useState<'asc' | 'desc'>('asc');
    const [orderBy, setOrderBy] = useState<string>('');
    const [page, setPage] = useState(0);
    const [rowsPerPage, setRowsPerPage] = useState(10);
    const [detailData, setDetailData] = useState<ReportRow[]>([]);
    const [isDrillDownLoading, setIsDrillDownLoading] = useState(false);

    useEffect(() => {
        const fetchDrillDownData = async () => {
            if (!drillDownFilter || !reportData?.originalDefinition || !user) {
                if (drillDownFilter) setDrillDownFilter(null);
                setDetailData([]);
                return;
            };
            setIsDrillDownLoading(true);
            try {
                const functions = getFunctions();
                const getDrillDownData = httpsCallable(functions, 'getDrillDownData');
                const result: any = await getDrillDownData({
                    definition: reportData.originalDefinition,
                    drillDownField: drillDownFilter.field,
                    drillDownValue: drillDownFilter.value,
                });
                setDetailData(result.data);
                setPage(0);
            } catch (err) { console.error("Failed to fetch drill-down data:", err); } 
            finally { setIsDrillDownLoading(false); }
        };
        fetchDrillDownData();
    }, [drillDownFilter, reportData, user, setDrillDownFilter]);

    const currentData = drillDownFilter ? detailData : filteredData;
    const headers = currentData.length > 0 ? Object.keys(currentData[0]) : [];
    
    useEffect(() => {
        if (headers.length > 0 && !headers.includes(orderBy)) setOrderBy(headers[0]);
    }, [headers, orderBy]);
    
    const handleRequestSort = (property: string) => {
        const isAsc = orderBy === property && order === 'asc';
        setOrder(isAsc ? 'desc' : 'asc');
        setOrderBy(property);
    };

    if (isDrillDownLoading) return <Box sx={{display: 'flex', justifyContent: 'center', p: 5}}><CircularProgress/></Box>

    return (
        <Box sx={{height: '100%', display: 'flex', flexDirection: 'column'}}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{p: 1}}>
                <Typography variant="h6" fontWeight="bold">{drillDownFilter ? `Details for: ${drillDownFilter.value}` : 'Aggregated Data'}</Typography>
                {drillDownFilter && (<Button variant="text" onClick={() => setDrillDownFilter(null)}>Back to Summary</Button>)}
            </Stack>
            <TableContainer component={Paper} variant="outlined" sx={{ flexGrow: 1 }}>
                <Table stickyHeader size="small">
                    <TableHead>
                        <TableRow>{headers.map((h) => (<TableCell key={h} sortDirection={orderBy === h ? order : false}><TableSortLabel active={orderBy === h} direction={orderBy === h ? order : 'asc'} onClick={() => handleRequestSort(h)}>{h.replace(/_/g, ' ')}</TableSortLabel></TableCell>))}</TableRow>
                    </TableHead>
                    <TableBody>
                        {stableSort(currentData, getComparator(order, orderBy)).slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage).map((row, index) => (<TableRow key={index} hover>{headers.map(h => (<TableCell key={h}>{typeof row[h] === 'number' ? row[h].toLocaleString() : String(row[h] ?? '')}</TableCell>))}</TableRow>))}
                    </TableBody>
                </Table>
            </TableContainer>
            <TablePagination component="div" rowsPerPageOptions={[5, 10, 25]} count={currentData.length} rowsPerPage={rowsPerPage} page={page} onPageChange={(_, newPage) => setPage(newPage)} onRowsPerPageChange={e => { setRowsPerPage(parseInt(e.target.value, 10)); setPage(0); }}/>
        </Box>
    );
};