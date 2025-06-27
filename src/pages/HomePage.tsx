// // src/pages/HomePage.tsx
// import React from 'react';
// import { useAuth } from '../context/AuthContext';

// // This component no longer needs props for navigation
// const HomePage: React.FC = () => {
//     const { logout, user } = useAuth(); // Get logout function and user info from context

//     return (
//         <div className="min-h-screen bg-emerald-light font-sans">
//             <nav className="bg-emerald-dark text-emerald-light p-4 flex items-center justify-between rounded-md">
//                 <div className="font-bold text-xl">Your Business Central</div>
//                 <div className="flex items-center space-x-4">
//                     <input
//                         type="text"
//                         placeholder="Search..."
//                         className="bg-emerald-medium text-emerald-light py-2 px-3 rounded-md focus:outline-none focus:ring focus:ring-emerald-light"
//                         autoComplete="off" /* Added autocomplete */
//                     />
//                     <div className="p-2 bg-emerald-medium rounded-full cursor-pointer hover:bg-emerald-light hover:text-emerald-dark transition-colors duration-200" title={user?.displayName || user?.email || 'User Profile'}>
//                         <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
//                             <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
//                         </svg>
//                     </div>
//                     <button
//                         onClick={logout} // On click, call the logout function from the AuthContext
//                         className="px-4 py-2 rounded-md font-semibold bg-primary-medium text-text-light hover:bg-primary-medium-hover transition duration-300"
//                     >
//                         تسجيل الخروج
//                     </button>
//                 </div>
//             </nav>

//             <div className="flex flex-col md:flex-row flex-1">
//                 <aside className="bg-emerald-medium text-emerald-light w-full md:w-64 p-4 space-y-4 rounded-md md:rounded-tl-none md:rounded-bl-none shadow-md">
//                     <h2 className="font-semibold mb-2 text-lg">Navigation</h2>
//                     <ul className="space-y-2">
//                         <li><a href="#" className="block py-2 px-3 hover:bg-emerald-dark rounded-md transition-colors duration-200">Dashboard</a></li>
//                         <li><a href="#" className="block py-2 px-3 hover:bg-emerald-dark rounded-md transition-colors duration-200">Sales</a></li>
//                         <li><a href="#" className="block py-2 px-3 hover:bg-emerald-dark rounded-md transition-colors duration-200">Finance</a></li>
//                         <li><a href="#" className="block py-2 px-3 hover:bg-emerald-dark rounded-md transition-colors duration-200">Operations</a></li>
//                     </ul>
//                     <h2 className="font-semibold mt-4 mb-2 text-lg">Reports</h2>
//                     <ul className="space-y-2">
//                         <li><a href="#" className="block py-2 px-3 hover:bg-emerald-dark rounded-md transition-colors duration-200">Sales Report</a></li>
//                         <li><a href="#" className="block py-2 px-3 hover:bg-emerald-dark rounded-md transition-colors duration-200">Financial Overview</a></li>
//                     </ul>
//                 </aside>

//                 <main className="flex-1 p-6 bg-emerald-light rounded-md md:rounded-tr-none md:rounded-br-none shadow-md">
//                     <h1 className="text-2xl font-semibold text-emerald-dark mb-4">Welcome, {user?.displayName || 'User'}!</h1>
//                     <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
//                         <div className="bg-white rounded-md shadow-lg p-4 transition-transform transform hover:scale-105 duration-300">
//                             <h3 className="text-lg font-semibold text-emerald-dark mb-2">Total Sales</h3>
//                             <p className="text-emerald-dark text-3xl font-bold">$27,560</p>
//                         </div>
//                         <div className="bg-white rounded-md shadow-lg p-4 transition-transform transform hover:scale-105 duration-300">
//                             <h3 className="text-lg font-semibold text-emerald-dark mb-2">New Customers</h3>
//                             <p className="text-emerald-dark text-3xl font-bold">15</p>
//                         </div>
//                         <div className="bg-white rounded-md shadow-lg p-4 transition-transform transform hover:scale-105 duration-300">
//                             <h3 className="text-lg font-semibold text-emerald-dark mb-2">Open Invoices</h3>
//                             <p className="text-emerald-dark text-3xl font-bold">5</p>
//                         </div>
//                     </div>
//                     {/* ... other content ... */}
//                 </main>
//             </div>
//         </div>
//     );
// };

// export default HomePage;