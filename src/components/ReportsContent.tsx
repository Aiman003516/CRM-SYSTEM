// src/components/ReportsContent.tsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { collection, query, where, onSnapshot, orderBy } from 'firebase/firestore';
import { db } from '../firebase';

// --- Material-UI Imports ---
import {
    Box,
    Button,
    Typography,
    Paper,
    List,
    ListItem,
    ListItemButton, // <-- IMPORT THE CORRECT COMPONENT
    ListItemText,
    ListItemIcon,
    Divider,
    CircularProgress
} from '@mui/material';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import AssessmentOutlinedIcon from '@mui/icons-material/AssessmentOutlined';
import ArticleOutlinedIcon from '@mui/icons-material/ArticleOutlined';

// Define the structure of a saved report document
interface SavedReport {
  id: string;
  reportName: string;
  description?: string;
  createdAt: {
    toDate: () => Date;
  };
}

const ReportsContent: React.FC = () => {
    const { hasPermission, firmId } = useAuth();
    const navigate = useNavigate();
    const [savedReports, setSavedReports] = useState<SavedReport[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        if (!firmId) return;

        const reportsQuery = query(
            collection(db, "savedReports"),
            where("firmId", "==", firmId),
            orderBy("createdAt", "desc")
        );

        const unsubscribe = onSnapshot(reportsQuery, (snapshot) => {
            const reportsData = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            } as SavedReport));
            setSavedReports(reportsData);
            setIsLoading(false);
        }, (error) => {
            console.error("Error fetching saved reports:", error);
            setIsLoading(false);
        });

        return () => unsubscribe(); // Cleanup listener on unmount
    }, [firmId]);

    if (!hasPermission('reports', 'read')) {
        return (
            <Box sx={{ p: 4, textAlign: 'center' }}>
                <Typography color="error">ليس لديك الصلاحية لعرض التقارير.</Typography>
            </Box>
        );
    }

    return (
        <Box sx={{ p: { xs: 2, sm: 3, md: 4 } }} dir="rtl">
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
                <Box>
                    <Typography variant="h4" fontWeight="bold" color="text.primary">
                        مركز التقارير
                    </Typography>
                    <Typography color="text.secondary">
                        أدِر تقاريرك المخصصة وقم بإنشاء رؤى جديدة لبياناتك.
                    </Typography>
                </Box>
                {hasPermission('reports', 'write') && (
                <Button
                    variant="contained"
                    startIcon={<AddCircleOutlineIcon />}
                    onClick={() => navigate('/dashboard/reports/new')}
                    sx={{ py: 1.5, px: 3 }}
                >
                    إنشاء تقرير مخصص
                </Button>
                )}
            </Box>

            <Paper variant="outlined" sx={{ mt: 3 }}>
                <Typography variant="h6" sx={{ p: 2, fontWeight: 'bold' }}>
                    تقاريري المحفوظة
                </Typography>
                <Divider />
                {isLoading ? (
                    <Box sx={{ display: 'flex', justifyContent: 'center', p: 6 }}>
                        <CircularProgress />
                    </Box>
                ) : savedReports.length === 0 ? (
                    <Box sx={{ p: 6, textAlign: 'center' }}>
                        <AssessmentOutlinedIcon sx={{ fontSize: 60, mb: 2, color: 'text.secondary' }} />
                        <Typography color="text.secondary">
                            لا يوجد تقارير محفوظة. قم بإنشاء تقريرك الأول!
                        </Typography>
                    </Box>
                ) : (
                    <List disablePadding>
                        {savedReports.map((report, index) => (
                            <React.Fragment key={report.id}>
                                {/* --- THIS IS THE CORRECTED STRUCTURE --- */}
                                <ListItem disablePadding>
                                    <ListItemButton
                                        // onClick={() => navigate(`/dashboard/reports/view/${report.id}`)}
                                    >
                                        <ListItemIcon>
                                            <ArticleOutlinedIcon />
                                        </ListItemIcon>
                                        <ListItemText
                                            primary={report.reportName}
                                            secondary={`تاريخ الإنشاء: ${report.createdAt.toDate().toLocaleDateString()}`}
                                        />
                                    </ListItemButton>
                                </ListItem>
                                {index < savedReports.length - 1 && <Divider />}
                            </React.Fragment>
                        ))}
                    </List>
                )}
            </Paper>
        </Box>
    );
};

export default ReportsContent;