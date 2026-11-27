import React from "react";

// Placeholder Sidebar component
const Sidebar: React.FC = () => (
  <div className="w-64 bg-gray-200 p-4">Sidebar</div>
);

interface AppShellProps {
  children: React.ReactNode;
}

// AppShell layout using Tailwind CSS classes
const AppShell: React.FC<AppShellProps> = ({ children }) => {
  return (
    <div className="flex h-screen">
      <Sidebar />
      <main className="flex-1 overflow-auto p-4">{children}</main>
    </div>
  );
};

export default AppShell;
