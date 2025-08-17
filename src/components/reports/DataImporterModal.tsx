// src/components/reports/DataImporterModal.tsx
import React, { useState, useRef, useEffect } from 'react';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { useAuth } from '../../context/AuthContext';

// MUI Imports
import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Button,
    Tabs,
    Tab,
    Box,
    List,
    ListItemButton,
    ListItemText,
    CircularProgress
} from '@mui/material';
import UploadFileIcon from '@mui/icons-material/UploadFile';

interface DataImporterModalProps {
    open: boolean;
    onClose: () => void;
    onDataImported: (data: any[][], headers: string[]) => void;
}
interface SavedAnalysis { id: string; name: string; }

const MAX_PREVIEW_ROWS = 1000; // Set a limit for imported rows

export const DataImporterModal: React.FC<DataImporterModalProps> = ({ open, onClose, onDataImported }) => {
    const { user } = useAuth();
    const [tabIndex, setTabIndex] = useState(0);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [isLoading, setIsLoading] = useState(false);

    const [savedAnalyses, setSavedAnalyses] = useState<SavedAnalysis[]>([]);
    const systemSources = ['clients', 'tasks', 'services', 'reps', 'users'];

    useEffect(() => {
        if (open && tabIndex === 0) {
            const fetchAnalyses = async () => {
                setIsLoading(true);
                try {
                    const functions = getFunctions();
                    const getSavedAnalysesList = httpsCallable(functions, 'getSavedAnalysesList');
                    const result: any = await getSavedAnalysesList();
                    setSavedAnalyses(result.data);
                } catch (error) {
                    console.error("Failed to fetch saved analyses:", error);
                } finally {
                    setIsLoading(false);
                }
            };
            fetchAnalyses();
        }
    }, [open, tabIndex]);

    const handleTabChange = (_event: React.SyntheticEvent, newValue: number) => {
        setTabIndex(newValue);
    };

    const handleImportSystemData = async (sourceName: string) => {
        setIsLoading(true);
        try {
            const token = await user?.getIdToken();
            const response = await fetch('https://us-central1-crm-c-647ef.cloudfunctions.net/getSystemDataSource', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify({ data: { sourceName } })
            });
            if (!response.ok) throw new Error('Failed to fetch data');
            const result = await response.json();
            processJsonData(result.data, `${sourceName}_import`);
        } catch (error) {
            console.error(`Error importing ${sourceName}:`, error);
        } finally {
            setIsLoading(false);
        }
    };
    
    const processJsonData = (json: any[], fileName: string) => {
        if (json.length > 0) {
            let dataToImport = json;
            if (json.length > MAX_PREVIEW_ROWS) {
                alert(`File "${fileName}" is large (${json.length} rows). Only the first ${MAX_PREVIEW_ROWS} rows will be imported for performance.`);
                dataToImport = json.slice(0, MAX_PREVIEW_ROWS);
            }
            
            const headers = Object.keys(dataToImport[0]);
            const data = dataToImport.map(row => headers.map(header => row[header]));
            onDataImported([headers, ...data], headers);
            onClose();
        } else {
            alert("The selected source has no data to import.");
            setIsLoading(false);
        }
    };

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;
        
        setIsLoading(true);
        const reader = new FileReader();
        const fileExtension = file.name.split('.').pop()?.toLowerCase();

        if (fileExtension === 'csv') {
            reader.onload = (e) => {
                Papa.parse(e.target?.result as string, {
                    header: true,
                    skipEmptyLines: true,
                    complete: (results) => processJsonData(results.data, file.name),
                    error: () => setIsLoading(false)
                });
            };
            reader.readAsText(file);
        } else if (fileExtension === 'xlsx' || fileExtension === 'xls') {
            reader.onload = (e) => {
                const data = e.target?.result;
                const workbook = XLSX.read(data, { type: 'array' });
                const sheetName = workbook.SheetNames[0];
                const worksheet = workbook.Sheets[sheetName];
                const json = XLSX.utils.sheet_to_json<any>(worksheet);
                processJsonData(json, file.name);
            };
            reader.readAsArrayBuffer(file);
        } else {
            alert("Unsupported file type.");
            setIsLoading(false);
        }
    };

    return (
        <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
            <DialogTitle fontWeight="bold">Import Data</DialogTitle>
            <DialogContent sx={{ p: 0, minHeight: '300px' }}>
                <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
                    <Tabs value={tabIndex} onChange={handleTabChange} variant="fullWidth">
                        <Tab label="From Saved Analysis" />
                        <Tab label="From System" />
                        <Tab label="From File" />
                    </Tabs>
                </Box>
                {isLoading ? <Box sx={{display: 'flex', justifyContent: 'center', p: 5}}><CircularProgress /></Box> :
                <>
                    {tabIndex === 0 && (
                        <List>{savedAnalyses.map(analysis => (
                            <ListItemButton key={analysis.id} onClick={() => alert('Loading specific analysis data is not yet implemented.')}>
                                <ListItemText primary={analysis.name} />
                            </ListItemButton>
                        ))}</List>
                    )}
                    {tabIndex === 1 && (
                        <List>{systemSources.map(source => (
                            <ListItemButton key={source} onClick={() => handleImportSystemData(source)}>
                                <ListItemText primary={source.charAt(0).toUpperCase() + source.slice(1)} />
                            </ListItemButton>
                        ))}</List>
                    )}
                    {tabIndex === 2 && (
                        <Box sx={{ p: 4, textAlign: 'center' }}>
                            <input type="file" ref={fileInputRef} onChange={handleFileChange} style={{ display: 'none' }} accept=".csv, .xlsx, .xls" />
                            <Button variant="contained" startIcon={<UploadFileIcon />} onClick={() => fileInputRef.current?.click()}>
                                Select CSV or Excel File
                            </Button>
                        </Box>
                    )}
                </>
                }
            </DialogContent>
            <DialogActions>
                <Button onClick={onClose}>Cancel</Button>
            </DialogActions>
        </Dialog>
    );
};

export default DataImporterModal;