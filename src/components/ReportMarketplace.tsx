// src/components/ReportMarketplace.tsx
import React, { useState } from 'react';
import { getFunctions, httpsCallable, FunctionsError } from 'firebase/functions';

// --- Material-UI Imports ---
import {
    Box,
    Typography,
    TextField,
    Button,
    Card,
    CardContent,
    CardActions,
    Chip,
    CircularProgress,
    InputAdornment,
    Paper
} from '@mui/material';
// We are no longer importing Grid to avoid the error.
import SearchIcon from '@mui/icons-material/Search';
import LightbulbOutlinedIcon from '@mui/icons-material/LightbulbOutlined';

// Define the structure of a template object we expect from the backend
interface ReportTemplate {
  id: string;
  templateName: string;
  description: string;
  category: string;
  price: number;
  similarity?: number;
}

// Define the structure of the data returned from our Cloud Function
interface SearchResult {
  results: ReportTemplate[];
}

const ReportMarketplace: React.FC = () => {
  const [query, setQuery] = useState<string>('');
  const [results, setResults] = useState<ReportTemplate[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [hasSearched, setHasSearched] = useState<boolean>(false);

  const handleSearch = async () => {
    if (!query.trim()) return;

    setIsLoading(true);
    setError('');
    setHasSearched(true);
    setResults([]);

    try {
      const functions = getFunctions();
      const findSimilarTemplates = httpsCallable<{ query: string }, SearchResult>(functions, 'findSimilarTemplates');
      const result = await findSimilarTemplates({ query });
      setResults(result.data.results);
    } catch (err) {
      const functionsError = err as FunctionsError;
      console.error("Error searching for templates:", functionsError.message);
      setError(`An error occurred: ${functionsError.message}`);
    }
    setIsLoading(false);
  };

  return (
    <Box sx={{ p: { xs: 2, sm: 3, md: 4 }, maxWidth: '1200px', mx: 'auto' }} dir="rtl">
      {/* Header */}
      <Box sx={{ textAlign: 'center', mb: 5 }}>
        <Typography variant="h2" component="h1" fontWeight="bold" color="text.primary">
          متجر قوالب التقارير
        </Typography>
        <Typography variant="h6" color="text.secondary" sx={{ mt: 1.5, maxWidth: '600px', mx: 'auto' }}>
          أطلق العنان لقوة بياناتك. ابحث عن تقارير ذكية جاهزة للاستخدام لتحصل على رؤى فورية وعميقة.
        </Typography>
      </Box>

      {/* Search Bar */}
      <Box sx={{ display: 'flex', gap: 2, maxWidth: '700px', mx: 'auto', mb: 5 }}>
        <TextField
          fullWidth
          variant="outlined"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="مثال: 'تقرير الأداء الشهري للمناديب...'"
          onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
          disabled={isLoading}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon />
              </InputAdornment>
            ),
          }}
        />
        <Button
          variant="contained"
          size="large"
          onClick={handleSearch}
          disabled={isLoading || !query.trim()}
          sx={{ py: '15px', px: 4, whiteSpace: 'nowrap' }}
        >
          {isLoading ? <CircularProgress size={24} color="inherit" /> : 'بحث'}
        </Button>
      </Box>

      {/* Results Section */}
      <Box>
        {isLoading && (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 8 }}>
            <CircularProgress />
          </Box>
        )}
        {error && (
          <Paper sx={{ p: 4, textAlign: 'center', bgcolor: 'error.light', color: 'error.dark' }}>
            <Typography>{error}</Typography>
          </Paper>
        )}
        {!isLoading && hasSearched && results.length === 0 && (
          <Paper variant="outlined" sx={{ p: 6, textAlign: 'center' }}>
            <LightbulbOutlinedIcon sx={{ fontSize: 60, mb: 2, color: 'text.secondary' }} />
            <Typography variant="h5" fontWeight="bold" color="text.primary">
              لم يتم العثور على نتائج
            </Typography>
            <Typography color="text.secondary" sx={{ mt: 1 }}>
              جرّب إعادة صياغة بحثك أو استخدام كلمات رئيسية مختلفة.
            </Typography>
          </Paper>
        )}
        
        {/* --- THIS IS THE UPDATED CODE BLOCK --- */}
        {results.length > 0 && (
          <Box
            sx={{
              display: 'grid',
              gap: 3,
              gridTemplateColumns: {
                xs: 'repeat(1, 1fr)',
                sm: 'repeat(2, 1fr)',
                md: 'repeat(3, 1fr)',
              },
            }}
          >
            {results.map((template) => (
              <Card 
                key={template.id} 
                sx={{ display: 'flex', flexDirection: 'column', height: '100%', transition: '0.3s', '&:hover': { transform: 'translateY(-5px)', boxShadow: 6 } }}
              >
                <CardContent sx={{ flexGrow: 1 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                     <Chip label={template.category} color="secondary" size="small" />
                     <Typography variant="h5" fontWeight="bold" color="primary.main">
                       ${template.price.toFixed(2)}
                     </Typography>
                  </Box>
                  <Typography variant="h6" component="h4" fontWeight="bold" color="text.primary" gutterBottom>
                    {template.templateName}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {template.description}
                  </Typography>
                </CardContent>
                <CardActions>
                  <Button fullWidth variant="contained">
                    شراء القالب
                  </Button>
                </CardActions>
              </Card>
            ))}
          </Box>
        )}
      </Box>
    </Box>
  );
};

export default ReportMarketplace;