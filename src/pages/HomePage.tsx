// D:/CRM/src/HomePage.tsx
import React from 'react';

// Define the props interface for HomePage
interface HomePageProps {
    setCurrentView: (view: string) => void;
}

// Update HomePage to accept the setCurrentView prop
const HomePage: React.FC<HomePageProps> = ({ setCurrentView }) => {
  return (
    <div className="min-h-screen bg-emerald-light font-sans">
      {/* Top Navigation Bar */}
      <nav className="bg-emerald-dark text-emerald-light p-4 flex items-center justify-between rounded-md">
        <div className="font-bold text-xl">Your Business Central</div>
        <div className="flex items-center space-x-4">
          <input
            type="text"
            placeholder="Search..."
            className="bg-emerald-medium text-emerald-light py-2 px-3 rounded-md focus:outline-none focus:ring focus:ring-emerald-light"
          />
          {/* User profile icon - this would typically open a user menu or profile page */}
          <div className="p-2 bg-emerald-medium rounded-full cursor-pointer hover:bg-emerald-light hover:text-emerald-dark transition-colors duration-200">
            {/* Using a simple SVG icon for user profile */}
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
          </div>
          {/* Logout Button added to HomePage */}
          <button
            onClick={() => setCurrentView('landing')} // Use setCurrentView to go back to landing
            className="px-4 py-2 rounded-md font-semibold bg-primary-medium text-text-light hover:bg-primary-medium-hover transition duration-300"
          >
            تسجيل الخروج
          </button>
        </div>
      </nav>

      {/* Main Content Area */}
      <div className="flex flex-col md:flex-row flex-1"> {/* Added responsive flex for mobile/desktop */}
        {/* Sidebar */}
        <aside className="bg-emerald-medium text-emerald-light w-full md:w-64 p-4 space-y-4 rounded-md md:rounded-tl-none md:rounded-bl-none shadow-md">
          <h2 className="font-semibold mb-2 text-lg">Navigation</h2>
          <ul className="space-y-2">
            <li><a href="#" className="block py-2 px-3 hover:bg-emerald-dark rounded-md transition-colors duration-200">Dashboard</a></li>
            <li><a href="#" className="block py-2 px-3 hover:bg-emerald-dark rounded-md transition-colors duration-200">Sales</a></li>
            <li><a href="#" className="block py-2 px-3 hover:bg-emerald-dark rounded-md transition-colors duration-200">Finance</a></li>
            <li><a href="#" className="block py-2 px-3 hover:bg-emerald-dark rounded-md transition-colors duration-200">Operations</a></li>
            {/* Add more navigation items */}
          </ul>
          <h2 className="font-semibold mt-4 mb-2 text-lg">Reports</h2>
          <ul className="space-y-2">
            <li><a href="#" className="block py-2 px-3 hover:bg-emerald-dark rounded-md transition-colors duration-200">Sales Report</a></li>
            <li><a href="#" className="block py-2 px-3 hover:bg-emerald-dark rounded-md transition-colors duration-200">Financial Overview</a></li>
            {/* Add more report items */}
          </ul>
        </aside>

        {/* Main Content */}
        <main className="flex-1 p-6 bg-emerald-light rounded-md md:rounded-tr-none md:rounded-br-none shadow-md">
          <h1 className="text-2xl font-semibold text-emerald-dark mb-4">Dashboard Overview</h1>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Example Data Tiles/Cards */}
            <div className="bg-white rounded-md shadow-lg p-4 transition-transform transform hover:scale-105 duration-300">
              <h3 className="text-lg font-semibold text-emerald-dark mb-2">Total Sales</h3>
              <p className="text-emerald-dark text-3xl font-bold">$27,560</p>
            </div>
            <div className="bg-white rounded-md shadow-lg p-4 transition-transform transform hover:scale-105 duration-300">
              <h3 className="text-lg font-semibold text-emerald-dark mb-2">New Customers</h3>
              <p className="text-emerald-dark text-3xl font-bold">15</p>
            </div>
            <div className="bg-white rounded-md shadow-lg p-4 transition-transform transform hover:scale-105 duration-300">
              <h3 className="text-lg font-semibold text-emerald-dark mb-2">Open Invoices</h3>
              <p className="text-emerald-dark text-3xl font-bold">5</p>
            </div>
            {/* Add more data tiles/cards here */}
            <div className="bg-white rounded-md shadow-lg p-4 transition-transform transform hover:scale-105 duration-300">
              <h3 className="text-lg font-semibold text-emerald-dark mb-2">Key Metric 4</h3>
              <p className="text-emerald-dark text-3xl font-bold">Value A</p>
            </div>
            <div className="bg-white rounded-md shadow-lg p-4 transition-transform transform hover:scale-105 duration-300">
              <h3 className="text-lg font-semibold text-emerald-dark mb-2">Key Metric 5</h3>
              <p className="text-emerald-dark text-3xl font-bold">Value B</p>
            </div>
            <div className="bg-white rounded-md shadow-lg p-4 transition-transform transform hover:scale-105 duration-300">
              <h3 className="text-lg font-semibold text-emerald-dark mb-2">Key Metric 6</h3>
              <p className="text-emerald-dark text-3xl font-bold">Value C</p>
            </div>
          </div>

          <div className="mt-6 bg-white rounded-md shadow-lg p-4">
            <h2 className="text-xl font-semibold text-emerald-dark mb-2">Recent Activities</h2>
            <ul className="space-y-2">
              <li className="py-2 border-b border-gray-200 text-emerald-dark">New order placed by Customer A <span className="text-sm text-gray-500 float-right">2 hours ago</span></li>
              <li className="py-2 border-b border-gray-200 text-emerald-dark">Invoice #12345 paid <span className="text-sm text-gray-500 float-right">Yesterday</span></li>
              <li className="py-2 border-b border-gray-200 text-emerald-dark">Follow-up with Lead B scheduled <span className="text-sm text-gray-500 float-right">3 days ago</span></li>
              <li className="py-2 text-emerald-dark">Product inventory updated <span className="text-sm text-gray-500 float-right">Last week</span></li>
              {/* More activities */}
            </ul>
          </div>
        </main>
      </div>
    </div>
  );
};

export default HomePage;
