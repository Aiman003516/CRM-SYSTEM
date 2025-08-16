// src/components/AIReportGenerator.tsx
import React, { useState } from 'react';
import { getFunctions, httpsCallable, FunctionsError } from 'firebase/functions';
import { useAuth } from '../../context/AuthContext';

// MUI Imports
import {
    Box, Typography, Paper, TextField, Alert,
    Table, TableBody, TableCell, TableContainer, TableHead, TableRow
} from '@mui/material';
import { LoadingButton } from '@mui/lab';
import AutoFixHighIcon from '@mui/icons-material/AutoFixHigh';
const AIReportGenerator: React.FC = () => {
    const { hasPermission } = useAuth();
    const [prompt, setPrompt] = useState('');
    const [reportData, setReportData] = useState<any[] | null>(null);
    const [reportHeaders, setReportHeaders] = useState<string[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');

    const handleGenerateReport = async () => {
        setIsLoading(true);
        setError('');
        setReportData(null);

        try {
            const functions = getFunctions();
            
            // Phase 1: Call the "Brain" to get the JSON definition
            const interpretReportRequest = httpsCallable(functions, 'interpretReportRequest');
            const definitionResult: any = await interpretReportRequest({ prompt });
            const reportDefinition = definitionResult.data;

            // Phase 2: Call the "Worker" with the JSON definition
            const generateCustomReport = httpsCallable(functions, 'generateCustomReport');
            const finalReport: any = await generateCustomReport(reportDefinition);

            if (finalReport.data.results && finalReport.data.results.length > 0) {
                // Dynamically determine headers from the first result object
                const firstItem = finalReport.data.results[0];
                const headers = Object.keys(firstItem);
                setReportHeaders(headers);
                setReportData(finalReport.data.results);
            } else {
                setReportData([]);
            }

        } catch (err) {
            console.error(err);
            const functionsError = err as FunctionsError;
            setError(functionsError.message || 'An unknown error occurred.');
        } finally {
            setIsLoading(false);
        }
    };

    if (!hasPermission('reports', 'write')) {
        return <Alert severity="error">You do not have permission to use this feature.</Alert>;
    }

    return (
        <Box sx={{ p: { xs: 2, sm: 3 } }} dir="rtl">
            <Typography variant="h4" fontWeight="bold">منشئ التقارير بالذكاء الاصطناعي</Typography>
            <Typography color="text.secondary" sx={{ mb: 3 }}>
                اكتب ما تريد تحليله بلغة واضحة، وسيقوم النظام بإنشاء التقرير لك.
            </Typography>

            <Paper variant="outlined" sx={{ p: 3 }}>
                <TextField
                    fullWidth
                    multiline
                    rows={4}
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder="مثال: 'اعرض لي قائمة بالعملاء في مدينة الرياض الذين لديهم عقد سنوي' أو 'احسب لي إجمالي الدخل لكل مدينة وهو عبارة عن المبيعات مطروحًا منها المرتجعات'"
                />
                <Box sx={{ mt: 2, display: 'flex', justifyContent: 'flex-end' }}>
                    <LoadingButton
                        onClick={handleGenerateReport}
                        loading={isLoading}
                        variant="contained"
                        size="large"
                        startIcon={<AutoFixHighIcon />}
                    >
                        إنشاء التقرير
                    </LoadingButton>
                </Box>
            </Paper>

            {error && <Alert severity="error" sx={{ mt: 3 }}>{error}</Alert>}

            {reportData && (
                <Paper variant="outlined" sx={{ mt: 4 }}>
                    <TableContainer>
                        <Table>
                            <TableHead>
                                <TableRow>
                                    {reportHeaders.map(header => <TableCell key={header} align="right" sx={{ fontWeight: 'bold' }}>{header}</TableCell>)}
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {reportData.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={reportHeaders.length} align="center">
                                            No results found.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    reportData.map((row, index) => (
                                        <TableRow key={index}>
                                            {reportHeaders.map(header => (
                                                <TableCell key={header} align="right">
                                                    {typeof row[header] === 'object' ? JSON.stringify(row[header]) : String(row[header])}
                                                </TableCell>
                                            ))}
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </TableContainer>
                </Paper>
            )}
        </Box>
    );
};

export default AIReportGenerator;