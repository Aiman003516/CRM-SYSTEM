// src/components/BulkAddUsersPage.tsx (with improved file input)
import React, { useState, useMemo } from 'react';
import Papa from 'papaparse';
import { useAuth } from '../context/AuthContext';
import { getFunctions, httpsCallable } from 'firebase/functions';

interface ParsedUser {
    [key: string]: string; // Allows for any column header
}

// Define the fields our system knows about
const SYSTEM_FIELDS = [
    { key: 'nameAr', label: 'الاسم (عربي)', required: true },
    { key: 'nameEn', label: 'الاسم (انجليزي)', required: true },
    { key: 'email', label: 'البريد الإلكتروني', required: true },
    { key: 'roleName', label: 'اسم الدور', required: true },
    { key: 'jobTitle', label: 'المسمى الوظيفي', required: false },
    { key: 'phone', label: 'رقم الهاتف', required: false },
    { key: 'startDate', label: 'تاريخ البدء', required: false },
];

const BulkAddUsersPage: React.FC = () => {
    const [rawData, setRawData] = useState<ParsedUser[]>([]);
    const [csvHeaders, setCsvHeaders] = useState<string[]>([]);
    const [mapping, setMapping] = useState<{ [key: string]: string }>({});
    const [fileError, setFileError] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [results, setResults] = useState<any[] | null>(null);
    const [currentStep, setCurrentStep] = useState(1);
    
    // --- NEW STATE FOR THE APPEALING FILE INPUT ---
    const [fileName, setFileName] = useState<string>('');
    const [isDragging, setIsDragging] = useState(false);

    // --- UPDATED FILE HANDLING LOGIC ---
    const processFile = (file: File) => {
        if (file && file.type === 'text/csv') {
            setFileName(file.name);
            setFileError(null);
            setResults(null);
            setRawData([]);
            setCsvHeaders([]);
            setMapping({});

            Papa.parse(file, {
                header: true,
                skipEmptyLines: true,
                complete: (result) => {
                    if (result.errors.length) {
                        setFileError('Failed to parse CSV file. Please check its format.');
                        setFileName('');
                        return;
                    }
                    setRawData(result.data as ParsedUser[]);
                    setCsvHeaders(result.meta.fields || []);
                    setCurrentStep(2);
                },
            });
        } else {
            setFileError('Please upload a valid CSV file.');
            setFileName('');
        }
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            processFile(e.target.files[0]);
        }
    };

    const handleDragEvents = (e: React.DragEvent<HTMLLabelElement>) => {
        e.preventDefault();
        e.stopPropagation();
    };

    const handleDragEnter = (e: React.DragEvent<HTMLLabelElement>) => {
        handleDragEvents(e);
        setIsDragging(true);
    };

    const handleDragLeave = (e: React.DragEvent<HTMLLabelElement>) => {
        handleDragEvents(e);
        setIsDragging(false);
    };

    const handleDrop = (e: React.DragEvent<HTMLLabelElement>) => {
        handleDragEvents(e);
        setIsDragging(false);
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            processFile(e.dataTransfer.files[0]);
        }
    };
    
    const handleMappingChange = (csvHeader: string, systemField: string) => {
        setMapping(prev => ({ ...prev, [csvHeader]: systemField }));
    };

    const isMappingValid = useMemo(() => {
        const mappedSystemFields = Object.values(mapping);
        return SYSTEM_FIELDS.filter(f => f.required).every(f => mappedSystemFields.includes(f.key));
    }, [mapping]);
    
    const processedUsers = useMemo(() => {
        if (!isMappingValid) return [];
        const reverseMap: { [key: string]: string } = {};
        Object.entries(mapping).forEach(([csvHeader, systemFieldKey]) => {
            if(systemFieldKey) reverseMap[systemFieldKey] = csvHeader;
        });
        return rawData.map(row => {
            const newUser: { [key: string]: string } = {};
            SYSTEM_FIELDS.forEach(field => {
                const csvHeaderForField = reverseMap[field.key];
                if (csvHeaderForField) {
                    newUser[field.key] = row[csvHeaderForField] || '';
                }
            });
            return newUser;
        });
    }, [rawData, mapping, isMappingValid]);

    const handleInviteUsers = async () => {
        setIsLoading(true);
        setResults(null);
        const functions = getFunctions();
        const bulkAddUsers = httpsCallable(functions, 'bulkAddUsers');
        try {
            const response: any = await bulkAddUsers({ users: processedUsers });
            setResults(response.data.results);
        } catch (error: any) {
            setFileError(`An error occurred: ${error.message}`);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="bg-white rounded-lg shadow-lg p-8 border border-card-border max-w-4xl mx-auto" dir="rtl">
            <h1 className="text-2xl font-bold text-primary-dark mb-4">إضافة مستخدمين دفعة واحدة</h1>
            <p className="text-gray-600 mb-6">
                قم برفع ملف CSV يحتوي على بيانات الموظفين لإنشاء حساباتهم وتعيين أدوارهم تلقائيًا.
            </p>

            {/* Step 1: Upload - MODIFIED SECTION */}
            <div className={`mb-6 ${currentStep !== 1 ? 'opacity-50 pointer-events-none' : ''}`}>
                <h3 className="text-lg font-semibold text-primary-dark border-b pb-2 mb-3">الخطوة ١: رفع الملف</h3>
                
                {/* --- START: NEW APPEALING FILE INPUT --- */}
                <label 
                    htmlFor="csv-upload" 
                    className={`flex justify-center w-full h-48 px-4 transition bg-white border-2 border-gray-300 border-dashed rounded-md appearance-none cursor-pointer hover:border-primary-medium focus:outline-none ${isDragging ? 'border-primary-medium' : ''}`}
                    onDragEnter={handleDragEnter}
                    onDragLeave={handleDragLeave}
                    onDragOver={handleDragEvents}
                    onDrop={handleDrop}
                >
                    <span className="flex flex-col items-center justify-center text-center space-y-2">
                         <svg xmlns="http://www.w3.org/2000/svg" className="w-12 h-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                        </svg>
                        <span className="font-medium text-gray-600">
                           {fileName ? (
                               <span className="text-green-600">{fileName}</span>
                           ) : (
                               <>
                                   <span className="text-primary-medium underline">اضغط هنا للاختيار</span> أو قم بسحب وإفلات الملف
                               </>
                           )}
                        </span>
                         <span className="text-xs text-gray-500">
                            يجب أن يكون الملف من نوع CSV
                        </span>
                    </span>
                    <input id="csv-upload" type="file" accept=".csv" onChange={handleFileChange} className="hidden" />
                </label>
                 {/* --- END: NEW APPEALING FILE INPUT --- */}
            </div>

            {/* Step 2: Mapping */}
            {currentStep >= 2 && (
                 <div className={`mb-6 ${currentStep !== 2 ? 'opacity-50 pointer-events-none' : ''}`}>
                    <h3 className="text-lg font-semibold text-primary-dark border-b pb-2 mb-3">الخطوة ٢: مطابقة الأعمدة</h3>
                    <p className="text-sm text-gray-600 mb-4">قم بمطابقة الأعمدة من ملفك مع حقول النظام المطلوبة. الحقول التي تحمل علامة (*) إلزامية.</p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {csvHeaders.map(header => (
                            <div key={header} className="flex items-center gap-2">
                                <label className="w-1/2 font-medium text-gray-700 bg-gray-100 p-2 rounded-md text-center">{header}</label>
                                <select 
                                    value={mapping[header] || ''} 
                                    onChange={e => handleMappingChange(header, e.target.value)}
                                    className="w-1/2 p-2 border border-gray-300 rounded-md bg-white"
                                >
                                    <option value="">-- تجاهل هذا العمود --</option>
                                    {SYSTEM_FIELDS.map(field => (
                                        <option key={field.key} value={field.key}>
                                            {field.label} {field.required ? '*' : ''}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        ))}
                    </div>
                     <button onClick={() => setCurrentStep(3)} disabled={!isMappingValid} className="w-full mt-4 bg-primary-dark text-white font-bold py-2 rounded-lg disabled:bg-gray-400">
                        {isMappingValid ? 'الانتقال إلى المعاينة' : 'يجب مطابقة الحقول الإلزامية'}
                    </button>
                 </div>
            )}

            {/* Step 3: Preview & Confirm */}
            {currentStep === 3 && (
                 <div className="mb-6">
                    <h3 className="text-lg font-semibold text-primary-dark border-b pb-2 mb-3">الخطوة ٣: معاينة وتأكيد</h3>
                    <div className="overflow-x-auto max-h-60 border rounded-lg mb-4">
                        <table className="min-w-full bg-white text-sm">
                           <thead className="bg-gray-100"><tr>{SYSTEM_FIELDS.filter(f => Object.values(mapping).includes(f.key)).map(f => <th key={f.key} className="p-2 text-right font-semibold">{f.label}</th>)}</tr></thead>
                           <tbody>{processedUsers.map((user, i) => <tr key={i} className="border-b">{SYSTEM_FIELDS.filter(f => Object.values(mapping).includes(f.key)).map(f => <td key={f.key} className="p-2">{user[f.key]}</td>)}</tr>)}</tbody>
                        </table>
                    </div>
                     <button onClick={handleInviteUsers} className="w-full bg-green-600 text-white font-bold py-3 rounded-lg hover:bg-green-700 disabled:bg-gray-400" disabled={isLoading}>
                        {isLoading ? 'جاري التنفيذ...' : `تأكيد ودعوة ${processedUsers.length} مستخدم`}
                    </button>
                 </div>
            )}

            {fileError && <p className="text-red-500 bg-red-100 p-3 rounded-md my-4">{fileError}</p>}
            
            {results && (
                 <div className="mt-6">
                    <h3 className="font-semibold text-primary-dark mb-2">نتائج العملية</h3>
                    <ul className="space-y-2">
                        {results.map((res, i) => (
                            <li key={i} className={`p-3 rounded-md flex justify-between items-center text-sm ${res.status === 'success' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                                <span>{res.email}</span>
                                <span className="font-semibold">{res.status === 'success' ? 'نجح' : `فشل`}</span>
                                {res.status === 'error' && <span className='text-xs'>السبب: {res.reason}</span>}
                            </li>
                        ))}
                    </ul>
                 </div>
            )}
        </div>
    );
};

export default BulkAddUsersPage;