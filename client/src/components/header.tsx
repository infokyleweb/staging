import { User } from "lucide-react";

export function Header() {
  return (
    <header className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <h1 className="text-xl font-bold text-legal-primary">BD Agents Québec</h1>
            </div>
            <nav className="hidden md:ml-8 md:flex md:space-x-8">
              <a href="#" className="text-legal-primary border-b-2 border-legal-primary px-1 pt-1 pb-4 text-sm font-medium">
                Base de Données
              </a>
              <a href="#" className="text-legal-secondary hover:text-gray-900 px-1 pt-1 pb-4 text-sm font-medium">
                Statistiques
              </a>
              <a href="#" className="text-legal-secondary hover:text-gray-900 px-1 pt-1 pb-4 text-sm font-medium">
                Aide
              </a>
            </nav>
          </div>
          <div className="flex items-center space-x-4">
            <span className="text-sm text-legal-secondary">Me. Jean Tremblay</span>
            <button className="bg-gray-100 hover:bg-gray-200 rounded-full p-2">
              <User className="w-4 h-4 text-legal-secondary" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
