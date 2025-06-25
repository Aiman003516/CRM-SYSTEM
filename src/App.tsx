// D:/CRM/src/App.jsx (or App.tsx)
import React from 'react';
import HomePage from './pages/HomePage'; // Import your new HomePage component

const App = () => {
  return (
    // Render the HomePage component.
    // The HomePage component's outermost div already handles 'min-h-screen'.
    <HomePage />
  );
};

export default App;